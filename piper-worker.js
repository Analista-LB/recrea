/*
 * Narración local con Piper (Claude), eSpeak NG y ONNX Runtime Web.
 * Los únicos recursos que se solicitan son los archivos fijos del motor.
 * Los textos y el audio nunca se envían a un servidor ni a Cache Storage.
 */
'use strict';
const ENGINE = new URL('engine/', self.location.href).href;
const MODEL = 'es_MX-claude-high.onnx';
const MODEL_BYTES = 63122309;
const CACHE_NAME = 'recrea-claude-mx-v1';
const LENGTHS = [1.20, 1.10, 1.00, 0.92, 0.85];
const progress = (id, message) => self.postMessage({id, progress: message});
let engine = null;
let pending = Promise.resolve();

async function readModel(id, cache) {
  const url = ENGINE + MODEL;
  if (cache) {
    try {
      const saved = await cache.match(url);
      if (saved) {
        progress(id, 'Cargando la voz guardada en este dispositivo…');
        const bytes = await saved.arrayBuffer();
        if (bytes.byteLength === MODEL_BYTES) return bytes;
        await cache.delete(url);
      }
    } catch (_) { /* La caché puede estar restringida en modo privado. */ }
  }
  progress(id, 'Descargando la voz de Claude…');
  const response = await fetch(url);
  if (!response.ok) throw new Error('model');
  const bytes = new Uint8Array(MODEL_BYTES);
  if (response.body) {
    const reader = response.body.getReader();
    let offset = 0, pct = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes.set(chunk.value, offset);
      offset += chunk.value.length;
      const n = Math.floor(offset / MODEL_BYTES * 100);
      if (n >= pct + 4) {
        pct = n;
        progress(id, 'Descargando la voz de Claude · ' + pct + ' %');
      }
    }
    if (offset !== MODEL_BYTES) throw new Error('model-size');
  } else {
    const buf = await response.arrayBuffer();
    if (buf.byteLength !== MODEL_BYTES) throw new Error('model-size');
    bytes.set(new Uint8Array(buf));
  }
  if (cache) {
    try { await cache.put(url, new Response(bytes)); }
    catch (_) { /* Puede usarse en memoria aun sin espacio en la caché. */ }
  }
  return bytes.buffer;
}

async function loadEngine(id) {
  progress(id, 'Preparando la narración en este dispositivo…');
  if (!self.ort || !self.createPiperPhonemize) {
    importScripts(ENGINE + 'ort.wasm.min.js', ENGINE + 'piper_phonemize.js');
  }
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  ort.env.wasm.wasmPaths = ENGINE;
  ort.env.logLevel = 'error';
  let cache;
  try { cache = await self.caches.open(CACHE_NAME); } catch (_) {}
  async function resource(name) {
    const response = await fetch(ENGINE + name);
    if (!response.ok) throw new Error('engine-file');
    return response;
  }
  const [config, model, data, wasm] = await Promise.all([
    resource(MODEL + '.json').then(r => r.json()),
    readModel(id, cache),
    resource('piper_phonemize.data').then(r => r.arrayBuffer()),
    resource('piper_phonemize.wasm').then(r => r.arrayBuffer())
  ]);
  progress(id, 'Iniciando el motor de voz…');
  let output = [];
  const phonemizer = await createPiperPhonemize({
    wasmBinary: new Uint8Array(wasm),
    getPreloadedPackage: () => data,
    locateFile: name => ENGINE + name,
    print: line => {
      const result = JSON.parse(line);
      if (Array.isArray(result.phoneme_ids)) output.push(...result.phoneme_ids);
    },
    printErr: () => {}
  });
  const session = await ort.InferenceSession.create(new Uint8Array(model), {
    executionProviders: ['wasm'],
    executionMode: 'sequential',
    enableMemPattern: false
  });
  function phonemes(text) {
    output = [];
    const status = phonemizer.callMain([
      '-l', config.espeak.voice, '--input', JSON.stringify([{text}]),
      '--espeak_data', '/espeak-ng-data', '--allow_missing_phonemes'
    ]);
    if (status || !output.length) throw new Error('phoneme');
    const stop = config.phoneme_id_map['$'][0];
    const sentences = [];
    let start = 0;
    for (let i = 0; i < output.length; i++) {
      if (output[i] !== stop) continue;
      if (i > start + 2) sentences.push(output.slice(start, i + 1));
      start = i + 1;
    }
    return sentences;
  }
  return {session, phonemes, hz: config.audio.sample_rate};
}

// Mantener acotada la memoria al narrar una descripción sin puntuación.
function parts(text) {
  const chunks = [];
  let rest = text.trim().replace(/\s+/g, ' ');
  while (rest.length > 190) {
    const s = rest.slice(0, 190);
    let end = Math.max(s.lastIndexOf('. '), s.lastIndexOf('? '), s.lastIndexOf('! ')) + 1;
    if (end < 65) end = Math.max(s.lastIndexOf(', '), s.lastIndexOf('; '), s.lastIndexOf(': ')) + 1;
    if (end < 65) end = s.lastIndexOf(' ');
    if (end < 1) end = s.length;
    chunks.push(rest.slice(0, end));
    rest = rest.slice(end).trimStart();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

async function infer(session, ids, rate) {
  const n = ids.length;
  const feeds = {
    input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, n]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(n)), [1]),
    scales: new ort.Tensor('float32', Float32Array.of(0.50, LENGTHS[rate + 2], 0.45), [3])
  };
  const result = await session.run(feeds);
  const tensor = result[session.outputNames[0]];
  try {
    const audio = tensor.data;
    let peak = 0.01;
    for (let i = 0; i < audio.length; i++) peak = Math.max(peak, Math.abs(audio[i]));
    if (!audio.length || !Number.isFinite(peak)) throw new Error('audio');
    const samples = new Int16Array(audio.length);
    const gain = 32767 / peak;
    for (let i = 0; i < audio.length; i++) samples[i] = audio[i] * gain;
    return samples;
  } finally {
    tensor.dispose();
    for (const input of Object.values(feeds)) input.dispose();
  }
}

function encodeWav(clips, hz) {
  const pause = Math.round(hz * 0.16);
  const count = clips.reduce((sum, samples) => sum + samples.length + pause, 0);
  const buffer = new ArrayBuffer(44 + count * 2);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  function label(pos, str) {
    for (let i = 0; i < str.length; i++) bytes[pos+i] = str.charCodeAt(i);
  }
  label(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true);
  label(8, 'WAVEfmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, hz, true); view.setUint32(28, hz * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  label(36, 'data'); view.setUint32(40, count * 2, true);
  let offset = 44;
  for (const clip of clips) {
    for (let j = 0; j < clip.length; j++, offset += 2) view.setInt16(offset, clip[j], true);
    offset += pause * 2;
  }
  return buffer;
}

async function narrate({id, text, rate}) {
  if (typeof text !== 'string' || !text.trim()) {
    self.postMessage({id, error: 'Escribí el texto que querés narrar.'});
    return;
  }
  rate = Math.min(2, Math.max(-2, Math.round(Number(rate) || 0)));
  try {
    if (!engine) engine = await loadEngine(id);
    const {session, phonemes, hz} = engine;
    const units = parts(text).flatMap(phonemes);
    if (!units.length) throw new Error('empty');
    const clips = [];
    for (let i = 0; i < units.length; i++) {
      progress(id, units.length > 1 ?
        'Generando la voz · ' + (i + 1) + ' de ' + units.length :
        'Generando la voz…');
      clips.push(await infer(session, units[i], rate));
    }
    const wav = encodeWav(clips, hz);
    self.postMessage({id, wav}, [wav]);
  } catch (err) {
    self.postMessage({id, error: engine ?
      'No se pudo narrar esta escena. Revisá el texto o probá con una frase más corta.' :
      'No se pudo cargar la voz de Claude. Revisá la conexión y volvé a intentarlo en un navegador actualizado.'});
  }
}

self.onmessage = event => {
  pending = pending.then(() => narrate(event.data));
};
