(() => {
  'use strict';

  // Los codificadores y el contenedor se ejecutan localmente.
  class CodecError extends Error {}
  const sampleRate = 48000, aacSize = 1024, audioBitrate = 96000;
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  function constrainedDevice() {
    const n=globalThis.navigator;
    return !!(n?.userAgentData?.mobile || (n?.maxTouchPoints && globalThis.matchMedia?.('(pointer:coarse)').matches)
      || (n?.deviceMemory && n.deviceMemory <= 4));
  }
  function check(signal) {
    if (signal?.aborted) throw new DOMException('Se canceló la exportación.', 'AbortError');
  }

  function bounded(promise, signal, timeout = 20000) {
    return new Promise((resolve, reject) => {
      const abort = () => finish(reject, new DOMException('Se canceló la exportación.', 'AbortError'));
      const timer = setTimeout(() => finish(reject, new CodecError('El codificador dejó de responder.')), timeout);
      function finish(fn, value) {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        fn(value);
      }
      signal?.addEventListener('abort', abort, {once: true});
      promise.then(v => finish(resolve, v), e => finish(reject, e));
      if (signal?.aborted) abort();
    });
  }

  // Escritura de enteros en orden de red y estructuras ISO Base Media File Format.
  const zero = n => new Uint8Array(n);
  const u16 = n => Uint8Array.of(n >>> 8, n);
  const ascii = s => Uint8Array.from(s, c => c.charCodeAt(0));
  function words(values) {
    const bytes = zero(values.length * 4), view = new DataView(bytes.buffer);
    values.forEach((n, i) => view.setUint32(i * 4, n));
    return bytes;
  }
  const u32 = (...values) => words(values);
  function join(...parts) {
    const result = zero(parts.reduce((n, p) => n + p.length, 0));
    let offset = 0;
    for (const p of parts) {
      result.set(p, offset);
      offset += p.length;
    }
    return result;
  }
  function box(name, ...parts) {
    return join(u32(8 + parts.reduce((n, p) => n + p.length, 0)), ascii(name), ...parts);
  }
  const full = (name, flags, ...parts) => box(name, u32(flags), ...parts);
  const matrix = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);

  // AAC-LC mono. El origen es el AudioBuffer ya sincronizado con el guion.
  async function encodeVoice({narration, frames, fps, signal, compact}) {
    if (typeof AudioEncoder !== 'function' || typeof AudioData !== 'function')
      throw new CodecError('El navegador no dispone de un codificador AAC.');
    const config = {codec: 'mp4a.40.2', sampleRate, numberOfChannels: 1,
      bitrate: audioBitrate, aac: {format: 'aac'}};
    const total = Math.round(frames * sampleRate / fps);
    const samples = narration.getChannelData(0);
    const packets = [];
    let encoder, failed, description, delay = 0;
    try {
      const support = await bounded(AudioEncoder.isConfigSupported(config), signal, 6000);
      if (!support.supported) throw new CodecError('No se admite AAC-LC.');
      encoder = new AudioEncoder({
        output(chunk, metadata) {
          if (signal?.aborted || failed) return;
          try {
            if (!packets.length) delay = Math.max(0, -Math.round(chunk.timestamp * sampleRate / 1e6));
            const desc = metadata?.decoderConfig?.description;
            if (desc) description = ArrayBuffer.isView(desc)
              ? new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength).slice() : new Uint8Array(desc).slice();
            const bytes = zero(chunk.byteLength);
            chunk.copyTo(bytes);
            if (!bytes.length) throw new CodecError('El codificador AAC devolvió un paquete vacío.');
            // Algunos codificadores devuelven AAC con encabezado ADTS. MP4 guarda los datos crudos.
            if (bytes.length>=7 && bytes[0]===255 && (bytes[1]&0xf6)===0xf0) {
              const size=((bytes[3]&3)<<11)|(bytes[4]<<3)|(bytes[5]>>5);
              const channels=((bytes[2]&1)<<2)|(bytes[3]>>6);
              const skip=(bytes[1]&1)?7:9;
              if (size!==bytes.length || size<=skip || (bytes[2]>>6)!==1 ||
                  ((bytes[2]>>2)&15)!==3 || channels!==1 || (bytes[6]&3)!==0)
                throw new CodecError('El audio AAC no tiene el formato esperado.');
              packets.push(bytes.subarray(skip));
            } else packets.push(bytes);
          } catch (e) { failed = e; }
        },
        error(e) { failed = e; }
      });
      encoder.configure(config);
      // Los cuadros parciales se completan con silencio. El corte final se define en el MP4.
      for (let i = 0; i < total; i += aacSize) {
        check(signal);
        if (failed) throw failed;
        let block = samples.subarray(i, Math.min(i + aacSize, total));
        if (block.length<aacSize) {
          const padded = new Float32Array(aacSize);
          padded.set(block);
          block=padded;
        }
        const data = new AudioData({format:'f32-planar', sampleRate, numberOfChannels:1,
          numberOfFrames:aacSize, timestamp: Math.round(i * 1e6 / sampleRate), data:block});
        try { encoder.encode(data); }
        finally { data.close(); }
        const start = performance.now();
        while (encoder.encodeQueueSize >= (compact?16:48)) {
          if (failed) throw failed;
          check(signal);
          if (performance.now() - start > 15000) throw new CodecError('Se interrumpió la codificación AAC.');
          await pause(3);
        }
      }
      await bounded(encoder.flush(), signal);
      check(signal);
      if (failed) throw failed;
      if (!packets.length || packets.length * aacSize < total + delay)
        throw new CodecError('Faltan cuadros de audio.');
      if (!description?.length) description = Uint8Array.of(0x11, 0x88);
      if (description.length > 64 || description[0] !== 0x11 || (description[1] & 0xf8) !== 0x88)
        throw new CodecError('El formato de audio recibido no coincide con la narración.');
      return {packets, description, delay};
    } catch (e) {
      check(signal);
      throw new CodecError(e.message);
    } finally {
      if (encoder && encoder.state !== 'closed') encoder.close();
    }
  }

  function chunkTables(blocks, base) {
    const entries = [], offsets = [];
    blocks.forEach(({count, offset}, i) => {
      if (!i || count !== blocks[i-1].count) entries.push(i+1, count, 1);
      offsets.push(base + offset);
    });
    return join(full('stsc', 0, u32(entries.length/3), words(entries)),
      full('stco', 0, u32(offsets.length), words(offsets)));
  }

  function soundTrack({packets, description, delay}, duration, dinf, blocks, base) {
    const n = packets.length;
    const tkhd = full('tkhd', 7, u32(0,0,2,0,duration), zero(12), u16(256), u16(0), matrix, zero(8));
    const edit = box('edts', full('elst', 0, u32(1,duration,delay,65536)));
    const mdhd = full('mdhd', 0, u32(0,0,sampleRate,n*aacSize), u16(0x4e01), u16(0));
    const hdlr = full('hdlr', 0, u32(0), ascii('soun'), zero(12), ascii('SoundHandler\0'));
    const descriptor = (tag, ...parts) => {
      const bytes = join(...parts);
      return join(Uint8Array.of(tag, bytes.length), bytes);
    };
    const decoder = descriptor(4, Uint8Array.of(0x40,0x15,0,8,0), u32(audioBitrate,audioBitrate),
      descriptor(5,description));
    const esds = full('esds', 0, descriptor(3, u16(2), zero(1), decoder, descriptor(6, Uint8Array.of(2))));
    const entry = box('mp4a', zero(6), u16(1), zero(8), u16(1), u16(16), zero(4), u32(sampleRate*65536), esds);
    const stsd = full('stsd', 0, u32(1), entry);
    const stts = full('stts', 0, u32(1,n,aacSize));
    const stsz = full('stsz', 0, u32(0,n), words(packets.map(p => p.length)));
    const stbl = box('stbl', stsd, stts, stsz, chunkTables(blocks,base));
    const mdia = box('mdia', mdhd, hdlr, box('minf', full('smhd', 0, zero(4)), dinf, stbl));
    return box('trak', tkhd, edit, mdia);
  }

  function mp4Track(width, height, fps, audio) {
    const sizes = [], sync = [], presentation = [], data = [];
    let avcC, parts = [];
    function add(chunk, metadata) {
      const desc = metadata?.decoderConfig?.description;
      if (desc) {
        const bytes = ArrayBuffer.isView(desc)
          ? new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength) : new Uint8Array(desc);
        if (avcC && (avcC.length !== bytes.length || bytes.some((v,i) => v !== avcC[i])))
          throw new CodecError('El formato de video cambió durante la exportación.');
        avcC = bytes.slice();
      }
      const sample = zero(chunk.byteLength);
      chunk.copyTo(sample);
      if (chunk.type === 'key') sync.push(sizes.length + 1);
      sizes.push(sample.length);
      presentation.push(Math.round(chunk.timestamp * fps / 1e6));
      parts.push(sample);
      if (parts.length >= fps) {
        data.push(new Blob(parts));
        parts = [];
      }
    }
    function finish(frameCount) {
      const n = sizes.length;
      if (!avcC || avcC[0] !== 1 || sync[0] !== 1 || n !== frameCount ||
          presentation.some(i => i < 0 || i >= n) || new Set(presentation).size !== n)
        throw new CodecError('El codificador no entregó una secuencia completa.');
      if (parts.length) data.push(new Blob(parts));
      // Intercalar por segundo para que el reproductor lea ambas pistas en una sola pasada.
      const pictures = [], sounds = [], media = [];
      let offset = 0, audioIndex = 0;
      data.forEach((block, i) => {
        pictures.push({count:Math.min(fps, n - i*fps), offset});
        media.push(block);
        offset += block.size;
        if (!audio) return;
        const stop = i === data.length-1 ? audio.packets.length :
          Math.min(audio.packets.length, Math.ceil(((i+1) * sampleRate + audio.delay)/aacSize));
        if (stop <= audioIndex) return;
        sounds.push({count:stop-audioIndex, offset});
        const segment=new Blob(audio.packets.slice(audioIndex,stop));
        media.push(segment);
        offset+=segment.size;
        audioIndex=stop;
      });
      if (offset + 8 > 0xffffffff) throw new Error('Dividí la secuencia en videos más cortos.');
      const tick = 1000, scale = fps * tick, duration = n * tick;
      const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'));
      const mvhd = full('mvhd', 0, u32(0,0,scale,duration,65536), u16(256), zero(10), matrix, zero(24), u32(audio ? 3 : 2));
      const tkhd = full('tkhd', 7, u32(0,0,1,0,duration), zero(16), matrix, u32(width*65536, height*65536));
      const mdhd = full('mdhd', 0, u32(0,0,scale,duration), u16(0x55c4), u16(0));
      const hdlr = full('hdlr', 0, u32(0), ascii('vide'), zero(12), ascii('VideoHandler\0'));
      const vmhd = full('vmhd', 1, zero(8));
      const dinf = box('dinf', full('dref', 0, u32(1), full('url ', 1)));
      const entry = box('avc1', zero(6), u16(1), zero(16), u16(width), u16(height),
        u32(72*65536,72*65536,0), u16(1), zero(32), u16(24), u16(65535),
        box('avcC', avcC), box('pasp', u32(1,1)));
      const stsd = full('stsd', 0, u32(1), entry);
      const stts = full('stts', 0, u32(1,n,tick));
      const stss = full('stss', 0, u32(sync.length), words(sync));
      const stsz = full('stsz', 0, u32(0,n), words(sizes));
      // En equipos con reordenación de cuadros, conservar el orden de decodificación.
      const delay = presentation.reduce((d, pts, i) => Math.max(d, i - pts), 0);
      let ctts = zero(0), edit = zero(0);
      if (delay) {
        const runs = [];
        presentation.forEach((pts, i) => {
          const offset = (pts - i + delay) * tick;
          if (runs.length && runs[runs.length - 1] === offset) runs[runs.length - 2]++;
          else runs.push(1, offset);
        });
        ctts = full('ctts', 0, u32(runs.length / 2), words(runs));
        edit = box('edts', full('elst', 0, u32(1,duration,delay*tick,65536)));
      }
      function movie(base) {
        const stbl = box('stbl', stsd, stts, ctts, stss, stsz, chunkTables(pictures,base));
        const mdia = box('mdia', mdhd, hdlr, box('minf', vmhd, dinf, stbl));
        const sound = audio ? soundTrack(audio, duration, dinf, sounds, base) : zero(0);
        return box('moov', mvhd, box('trak', tkhd, edit, mdia), sound);
      }
      const moov = movie(ftyp.length + movie(0).length + 8);
      return new Blob([ftyp, moov, u32(offset+8), ascii('mdat'), ...media], {type: 'video/mp4'});
    }
    return {add, finish};
  }

  async function encodeFrames(job, config) {
    const {canvas, draw, fps, frames, onProgress, signal, compact} = job;
    const track = mp4Track(canvas.width, canvas.height, fps, job.audio);
    let encoder, failed, produced = 0, lastUpdate = performance.now();
    const stamp = i => Math.round(i * 1e6 / fps);
    function codec(fn) {
      try { return fn(); }
      catch (e) { throw new CodecError(e.message); }
    }
    async function flush() {
      try { await bounded(encoder.flush(),signal); }
      catch (e) { check(signal); throw new CodecError(e.message); }
    }
    try {
      encoder = codec(() => new VideoEncoder({
        output(chunk, metadata) {
          if (failed || signal?.aborted) return;
          try {
            track.add(chunk, metadata);
            produced++;
          } catch (e) { failed = new CodecError(e.message); }
        },
        error(e) { failed = new CodecError(e.message); }
      }));
      codec(() => encoder.configure(config));
      for (let i = 0; i < frames; i++) {
        check(signal);
        if (failed) throw failed;
        draw(i / fps);
        const frame = codec(() => new VideoFrame(canvas, {
          timestamp: stamp(i), duration: stamp(i+1) - stamp(i), alpha: 'discard'
        }));
        try { codec(() => encoder.encode(frame, {keyFrame: i % (2*fps) === 0})); }
        finally { frame.close(); }
        const start = performance.now();
        while (encoder.encodeQueueSize >= (compact ? 3 : 7)) {
          if (failed) throw failed;
          check(signal);
          if (performance.now() - start > 20000) throw new CodecError('El codificador dejó de responder.');
          await pause(4);
        }
        // Algunos aceleradores quitan cuadros de la cola antes de liberar sus superficies.
        if (compact && i+1-produced>=16 && i+1<frames) await flush();
        if (performance.now() - lastUpdate >= (compact ? 32 : 50)) {
          onProgress(Math.min(0.99, produced / frames));
          await pause(0);
          lastUpdate = performance.now();
        }
      }
      if (failed) throw failed;
      await flush();
      check(signal);
      if (failed) throw failed;
      return {blob: track.finish(frames), ext: 'mp4'};
    } finally {
      if (encoder && encoder.state !== 'closed') encoder.close();
    }
  }

  // La extensión se obtiene de los bytes de la grabación, incluso si el móvil omite el MIME.
  // Inspeccionar tablas MP4 y fragmentos evita copiar al montón de JS un video completo.
  async function recordingFormat(blob, job) {
    const bad=()=>{throw new CodecError('La grabación no contiene el video y las pistas esperadas.')};
    const {signal,narration,frames}=job;
    if (blob.size<16) bad();
    let base=0, view=new DataView(await blob.slice(0,65536).arrayBuffer());
    if (view.getUint32(0)===0x1a45dfa3) {
      const header=new TextDecoder('iso-8859-1').decode(view);
      if (!/V_(VP8|VP9|AV1|MPEG4\/ISO\/AVC)/.test(header) ||
          (narration && !/A_(OPUS|VORBIS)/.test(header))) bad();
      return 'webm';
    }
    if (view.getUint32(4)!==0x66747970) bad(); // ftyp
    const tracks=new Map();
    let payload=false;
    const read=async pos=>{
      if (pos<base || pos+4>base+view.byteLength) {
        check(signal);
        base=pos;
        view=new DataView(await blob.slice(base,base+16384).arrayBuffer());
      }
      if (pos+4>base+view.byteLength) bad();
      return view.getUint32(pos-base);
    };
    // Solo se recorre la jerarquía estándar, sin entrar en mdat ni en los datos de muestras.
    async function visit(start,end,track,level) {
      if (level>7) bad();
      for (let pos=start;pos+8<=end;) {
        check(signal);
        let size=await read(pos);
        const type=await read(pos+4);
        let body=pos+8;
        if (!size) size=end-pos;
        if (size===1) {
          if (await read(body)) bad();
          size=await read(body+4);
          body+=8;
        }
        const next=pos+size;
        if (body>next || next>end) bad();
        switch(type) {
          case 0x6d646174: payload ||= next>body;break; // mdat
          case 0x6d6f6f76: case 0x6d6f6f66: // moov, moof
          case 0x6d646961: case 0x6d696e66: case 0x7374626c: // mdia, minf, stbl
            await visit(body,next,track,level+1); break;
          case 0x7472616b: case 0x74726166: { // trak, traf
            const t={count:0};
            await visit(body,next,t,level+1);
            const old=tracks.get(t.id);
            if (t.id) tracks.set(t.id,{...old,...t,count:(old?.count||0)+t.count});
            break;
          }
          case 0x746b6864: // tkhd
            track.id=await read(body+((await read(body))>>>24 ? 20 : 12)); break;
          case 0x74666864: track.id=await read(body+4);break; // tfhd
          case 0x68646c72: track.handler=await read(body+8);break; // hdlr
          case 0x73747364: track.codec=await read(body+12);break; // stsd
          case 0x7374737a: case 0x73747a32: track.count+=await read(body+8);break; // stsz, stz2
          case 0x7472756e: track.count+=await read(body+4);break; // trun
        }
        pos=next;
      }
    }
    await visit(0,blob.size,{},0);
    const list=Array.from(tracks.values());
    const video=list.some(t=>t.handler===0x76696465 && t.codec && t.count>=Math.min(2,frames));
    const voice=list.some(t=>t.handler===0x736f756e && t.codec && t.count>0);
    if (!payload || !video || (narration && !voice)) bad();
    return 'mp4';
  }

  async function record(job, mimeType, bitrate) {
    const {canvas, draw, signal, fps, frames, onProgress, narration} = job;
    let recorder, stream, failed, audioContext, source, voiceTrack;
    const chunks = [];
    try {
      draw(0);
      try {
        stream = canvas.captureStream(fps);
        if (!stream.getVideoTracks()[0]) throw new CodecError('No hay pista de video.');
        const options = {mimeType, videoBitsPerSecond: bitrate};
        if (narration) {
          // Reuse the context resumed by the tap that started narration.
          // A second, delayed resume can be blocked on mobile browsers.
          if(job.context?.state==='running')audioContext=job.context;
          else {
            const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
            try {audioContext=new AC({sampleRate});}
            catch {audioContext=new AC();}
          }
          if (audioContext.state !== 'running') await bounded(audioContext.resume(), signal, 4000);
          check(signal);
          const destination = audioContext.createMediaStreamDestination();
          try {destination.channelCount=1;} catch { /* WebKit puede fijar dos canales. */ }
          source = audioContext.createBufferSource();
          source.buffer = narration;
          source.connect(destination);
          voiceTrack = destination.stream.getAudioTracks()[0];
          stream.addTrack(voiceTrack);
          options.audioBitsPerSecond = audioBitrate;
        }
        try {recorder=new MediaRecorder(stream,options);}
        catch {recorder=new MediaRecorder(stream,{mimeType});}
      } catch (e) { check(signal); throw new CodecError(e.message); }
      const stopped = new Promise(resolve => { recorder.onstop = resolve; });
      recorder.ondataavailable = e => { if (e.data?.size && !signal?.aborted) chunks.push(e.data); };
      recorder.onerror = () => { failed = new CodecError('No se pudo grabar este formato.'); };
      const clock = audioContext ? () => audioContext.currentTime*1000 : () => performance.now();
      const step = 1000 / fps;
      let start;
      try {
        recorder.start(2000);
        start=clock();
        if (source) source.start(start/1000);
      }
      catch (e) { throw new CodecError(e.message); }
      const track = stream.getVideoTracks()[0];
      let last = -1, touched = performance.now();
      while (true) {
        check(signal);
        if (failed) throw failed;
        if (globalThis.document?.hidden) throw new Error('Mantené el video en primer plano y volvé a exportarlo.');
        if (track.readyState==='ended'||track.enabled===false||recorder.state==='inactive')
          throw new CodecError('Se interrumpió la grabación del video.');
        if (audioContext && (audioContext.state !== 'running' || voiceTrack.readyState !== 'live' ||
            !voiceTrack.enabled || voiceTrack.muted || performance.now() - touched > 5000))
          throw new CodecError('Se interrumpió la grabación de la narración.');
        const now = clock() - start;
        const frame = Math.min(frames-1, Math.floor(now / step));
        if (frame !== last) {
          draw(frame / fps);
          try {track.requestFrame?.();} catch { /* captureStream ya solicita los cuadros a la frecuencia indicada. */ }
          onProgress(frame / frames);
          last = frame;
          touched = performance.now();
        }
        if (now >= frames * step) break;
        await pause(Math.max(1, (frame + 1) * step - (clock() - start)));
      }
      if (recorder.state !== 'inactive') recorder.stop();
      await bounded(stopped, signal);
      if (failed || !chunks.length) throw new CodecError('La grabación quedó vacía.');
      const recording=new Blob(chunks);
      const ext=await recordingFormat(recording,job);
      return {blob: recording.slice(0,recording.size,'video/'+ext), ext};
    } finally {
      if (recorder && recorder.state !== 'inactive') try {recorder.stop();} catch {}
      if (source) try {source.stop();} catch {}
      if (source) try {source.disconnect();} catch {}
      source?.disconnect();
      stream?.getTracks().forEach(track => track.stop());
      if (audioContext && audioContext!==job.context && audioContext.state !== 'closed') try {await audioContext.close();} catch {}
    }
  }

  window.exportVideo = async function exportVideo({canvas, draw, duration, fps = 30, onProgress = () => {}, signal, narration, context}) {
    check(signal);
    if (!canvas?.width || !canvas.height || typeof draw !== 'function' ||
        !Number.isFinite(duration) || duration <= 0 || !Number.isInteger(fps) || fps <= 0)
      throw new Error('Revisá la duración y el formato del video.');
    const {width, height} = canvas, compact=constrainedDevice();
    const frames = Math.max(1, Math.round(duration * fps));
    const bitrate = Math.round(Math.min(14000000, Math.max(1800000, width * height * fps * (compact ? 0.125 : 0.19))));
    if (narration != null && (narration.numberOfChannels !== 1 || narration.sampleRate !== sampleRate ||
        !narration.length || typeof narration.getChannelData !== 'function'))
      throw new Error('La narración debe ser mono a 48 kHz.');
    if (narration && narration.length > Math.ceil((frames+1)*sampleRate/fps))
      throw new Error('La narración excede la duración del video.');
    const job = {canvas, draw, frames, fps, signal, onProgress, narration, compact, context};
    async function attempt(run) {
      check(signal);
      onProgress(0);
      try {
        const file = await run();
        check(signal);
        onProgress(1);
        return file;
      } catch (e) {
        check(signal);
        if (!(e instanceof CodecError)) throw e;
        return null;
      }
    }
    if (typeof VideoEncoder === 'function' && typeof VideoFrame === 'function') {
      const blocks = Math.ceil(width/16) * Math.ceil(height/16);
      const level = blocks <= 3600 && blocks*fps <= 108000 ? '1F' :
        blocks <= 8192 && blocks*fps <= 245760 ? '28' : '2A';
      const choices=[['42E0','no-preference'],['42E0','prefer-software']];
      if (compact) choices.splice(1,0,['4200','no-preference']);
      for (const [profile,preference] of choices) {
        const config = {
          codec: 'avc1.'+profile+level, width, height, bitrate, framerate: fps,
          latencyMode: 'quality', hardwareAcceleration: preference, avc: {format: 'avc'}
        };
        check(signal);
        let support;
        try { support = await bounded(VideoEncoder.isConfigSupported(config), signal, 6000); }
        catch { check(signal); continue; }
        if (!support.supported) continue;
        if (narration && !job.audio) {
          try { job.audio = await encodeVoice(job); }
          catch (e) {
            check(signal);
            if (!(e instanceof CodecError)) throw e;
            break;
          }
        }
        const file = await attempt(() => encodeFrames(job, config));
        if (file) return file;
      }
    }
    job.audio=null;
    if (typeof MediaRecorder === 'function' && canvas.captureStream) {
      // El tipo básico permite que Safari elija su perfil H.264 y su codificador AAC.
      const choices = narration
        ? ['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']
        : ['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
      for (const mime of choices) {
        check(signal);
        if (typeof MediaRecorder.isTypeSupported==='function') {
          try { if (!MediaRecorder.isTypeSupported(mime)) continue; }
          catch {continue;}
        } else if (mime.includes(';')) continue;
        const file = await attempt(() => record(job, mime, bitrate));
        if (file) return file;
      }
    }
    if (narration) throw new Error('No se pudo exportar el video con narración. Volvé a intentarlo con Safari, Chrome o Edge actualizado.');
    throw new Error('No se pudo codificar el video. Volvé a intentarlo con Safari, Chrome o Edge actualizado.');
  };
})();
