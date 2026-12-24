(() => {
'use strict';
const hz=48000;
const pause=.18;
let ctx=null,player=null,muted=false;
const clips=new Map();
// Piper runs in a dedicated worker. No project text enters a URL or request.
const local=true, names=['Piper · Claude'];
const cache=new Map();
let engine=null, sequence=0, demo=null, forkDemo=null;
const readFork=()=>forkDemo??=fetch('./ejemplo-clark.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
const readDemo=()=>demo??=fetch('./ejemplo.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
function readWorker(text,rate,signal,report){
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted();
    if(!('Worker' in window&&'WebAssembly' in window)) throw Error('Para activar la voz, abrí Recrea en una versión actual de Chrome o Edge.');
    const worker=engine??=new Worker('./piper-worker.js');
    const id=++sequence;
    let timeout;
    const cleanup=()=>{
      clearTimeout(timeout);
      signal.removeEventListener('abort',cancel);
      worker.removeEventListener('message',receive);
      worker.removeEventListener('error',crash);
    };
    function fail(error){
      cleanup();
      worker.terminate();
      if(engine===worker)engine=null;
      reject(error);
    }
    function cancel(){fail(signal.reason||new DOMException('Cancelado','AbortError'))}
    function crash(){fail(Error('No se pudo iniciar Piper. Verificá la conexión y probá en Chrome o Edge actualizado.'))}
    function watch(){
      clearTimeout(timeout);
      timeout=setTimeout(()=>fail(Error('La preparación de voz tardó demasiado. Revisá tu conexión y volvé a intentarlo.')),180000);
    }
    function receive({data}){
      if(data?.id!==id)return;
      if(data.error){fail(Error(data.error));return}
      if(data.wav){cleanup();resolve(data.wav);return}
      if(data.progress){watch();report(String(data.progress))}
    }
    signal.addEventListener('abort',cancel,{once:true});
    worker.addEventListener('message',receive);
    worker.addEventListener('error',crash);
    watch();
    worker.postMessage({id,text,rate});
  });
}


const demoTexts=new Set(["Un operario recorría el depósito para revisar el inventario.","Tropezó con un cable que cruzaba el pasillo y cayó hacia adelante.","Se golpeó una rodilla.","El equipo cerró el paso y avisó al supervisor.","¿Cómo podemos reducir el riesgo de que vuelva a pasar? Pedí que los cables queden fuera de las zonas de paso para que nadie se enganche al caminar.","Revisá la iluminación de los lugares de paso para poder distinguir obstáculos y cambios de nivel."]);
const forkTexts=new Set(["En esta recreación, un autoelevador traslada una paleta de cerveza.","Durante la maniobra se produce un choque. El punto de impacto es ilustrativo.","El relato no detalla las consecuencias del choque.","¿Cómo podemos reducir el riesgo de que vuelva a pasar? Comprobá que la carga de bebidas esté estable y sujeta para evitar desplazamientos durante la maniobra.","En los cruces con poca visibilidad, bajá la velocidad y tocá la bocina para avisar que te acercás.","Adaptá la velocidad del autoelevador al espacio disponible para poder frenar a tiempo ante un obstáculo."]);
function context(){
  if(!ctx||ctx.state==='closed')ctx=new AudioContext({sampleRate:hz});
  return ctx;
}
function warm(){const c=context();if(c.state==='suspended')return c.resume();return Promise.resolve()}
function stop(){
  if(player){try{player.stop()}catch{}player.disconnect();player=null}
}
function play(buffer,pos,speed){
  stop();if(!buffer||pos>=buffer.duration||muted)return;
  const c=context();
  if(c.state==='suspended')c.resume();
  const node=c.createBufferSource();node.buffer=buffer;node.playbackRate.value=speed;
  node.connect(c.destination);player=node;
  node.onended=()=>{if(player===node){node.disconnect();player=null}};
  node.start(0,Math.max(0,pos));
}
function getText(scene){
  return scene.pages.map(p=>scene.story?p.content.join(' '):p.content.map(r=>r.lines.join(' ')).join('\n')).join(scene.story?' ':'\n').trim();
}
function plan(movie){
  const list=[];
  for(const scene of movie.scenes){
    for(const p of scene.pages){
      const rows=scene.story?[p.content.join(' ')]:p.content.map(r=>r.lines.join(' '));
      rows.forEach((text,i)=>{
        if(!text.trim())return;
        const previous=list[list.length-1];
        const unit=scene.story?0:p.content[i].num;
        const page={page:p.index,row:i,weight:text.length};
        if(previous&&previous.id===scene.id&&previous.unit===unit&&
          previous.text.length+text.length<380&&!/[.!?…]$/.test(previous.text)){
          previous.text+=' '+text;previous.slots.push(page);return;
        }
        list.push({id:scene.id,page:p.index,row:i,text,
          unit,slots:[page],title:scene.id==='measures'&&i===0&&p.index===0?scene.long:'',
          first:p.index===0&&i===0,last:p.index===scene.pages.length-1&&i===rows.length-1});
      });
    }
  }
  return list;
}
async function decode(bytes){
  const c=context();const b=await c.decodeAudioData(bytes);
  if(!b.length||!b.duration||b.duration>900)throw Error('Duración de audio no válida.');
  const mono=new Float32Array(b.length);
  for(let i=0;i<b.numberOfChannels;i++){
    const channel=b.getChannelData(i);
    for(let j=0;j<mono.length;j++)mono[j]+=channel[j]/b.numberOfChannels;
  }
  let peak=0;
  for(let j=0;j<mono.length;j++)peak=Math.max(peak,Math.abs(mono[j]));
  if(!(peak>.0003))throw Error('La pista no tiene sonido detectable.');
  return mono;
}
function dataBytes(url){
  const s=atob(url.slice(url.indexOf(',')+1));
  const a=new Uint8Array(s.length);
  for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);
  return a.buffer;
}
function pack(file){
  if(file.size>12000000)throw Error('Para cada escena, usá un audio de hasta 12 MB.');
  const type=['audio/mpeg','audio/wav','audio/mp4','audio/ogg','audio/webm'].includes(file.type)?file.type:'audio/wav';
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(Error('No se pudo leer el audio.'));
    reader.onload=()=>resolve('data:'+type+';base64,'+String(reader.result).split(',')[1]);
    reader.readAsDataURL(file);
  });
}
async function manual(url){
  if(!clips.has(url))clips.set(url,await decode(dataBytes(url)));
  return clips.get(url);
}
function clear(){clips.clear();cache.clear();stop()}
function spoken(item){
  let phrase=item.text.trim().replace(/\bRR\.?\s*HH\.?/gi,'Recursos Humanos')
    .replace(/\bclark(?:e)?(s?)\b/gi,(_,s)=>s?'autoelevadores':'autoelevador')
    .replace(/\bE\.?P\.?P\b\.?/g,'equipo de protección personal')
    .replace(/\bA\.?R\.?T\b/g,'aseguradora de riesgos del trabajo')
    .replace(/\bhs\b\.?/gi,'horas').replace(/\.{2,}|…/g,',').replace(/\s+\/\s+/g,' o ')
    .replace(/^\s*[-–—•]+\s*/,'').replace(/[,.;:\s]+$/,'');
  if(!phrase)return '';
  if(item.title)phrase=(item.title==='Medidas sugeridas'?'¿Cómo podemos reducir el riesgo de que vuelva a pasar? ':'Para prevenir otros incidentes, tengamos en cuenta lo siguiente. ')+phrase;
  return phrase+(/[!?]$/.test(phrase)?'':'.');
}
function trimSpeech(samples){
  let a=0,b=samples.length,peak=0;
  for(let i=0;i<b;i++)peak=Math.max(peak,Math.abs(samples[i]));
  while(a<b&&Math.abs(samples[a])<.0015)a++;
  while(b>a&&Math.abs(samples[b-1])<.0015)b--;
  const out=samples.slice(Math.max(0,a-1200),Math.min(samples.length,b+2500));
  const gain=Math.min(3,.9/peak);
  for(let i=0;i<out.length;i++)out[i]*=gain;
  return out;
}
async function say(text,voice,rate,signal,report){
  const cacheId=JSON.stringify([text,voice,rate]);
  if(cache.has(cacheId))return cache.get(cacheId);
  const take=rate!==0?null:forkTexts.has(text)?(await readFork())[text]:demoTexts.has(text)?(await readDemo())[text]:null;
  signal.throwIfAborted();
  const bytes=take?dataBytes(take):await readWorker(text,rate,signal,report);
  const result=trimSpeech(await decode(bytes));
  if(!signal.aborted){
    if(cache.size>=64)cache.delete(cache.keys().next().value);
    cache.set(cacheId,result);
  }
  return result;
}
async function assemble(movie,settings,signal,progress){
  if(!settings.enabled)return null;
  const overrides={},list=plan(movie),parts=[];
  const voice=Math.max(0,names.indexOf(settings.name));
  for(const scene of movie.scenes){
    const entry=settings.recordings[scene.id];
    if(!entry)continue;
    if(entry.text!==getText(scene))throw Error('Cambió el texto de «'+scene.name+'». Abrí Narración para quitar o actualizar su grabación.');
    overrides[scene.id]=await manual(entry.url);
  }
  const steps=list.filter(item=>!overrides[item.id]);
  if(steps.length&&!names.length)throw Error('No se encontró una voz local en español. Podés importar una grabación para cada escena desde Narración.');
  for(let i=0;i<steps.length;i++){
    signal.throwIfAborted();
    const item=steps[i],text=spoken(item);
    if(!text)continue;
    progress(i+1,steps.length);
    const pcm=await say(text,voice,settings.rate,signal,detail=>progress(i+1,steps.length,detail));
    parts.push({...item,pcm,slots:item.slots});
  }
  signal.throwIfAborted();
  if(engine&&(matchMedia("(pointer:coarse)").matches||navigator.deviceMemory<=4)){
  engine.terminate();engine=null;
}
const result=compose(movie,parts,overrides,settings.volume/100);
  if(!result)throw Error('Agregá texto en Guion o en Acciones para narrar el video.');
  return result;
}
function compose(movie,parts,overrides={},volume=1){
  const cues={},segments=[];
  for(const scene of movie.scenes){
    const pages=cues[scene.id]=[];
    const full=overrides[scene.id];
    if(full){
      const secs=full.length/hz+.56;
      const weights=scene.pages.map(page=>page.originalDuration);
      const total=weights.reduce((a,b)=>a+b,0);
      const span=Math.max(secs,total*.78);
      for(const p of scene.pages)pages.push({duration:span*weights[p.index]/total});
      segments.push({scene,page:scene.pages[0],at:pause,pcm:full});
      continue;
    }
    for(const p of scene.pages){
      pages.push({duration:0,rows:[]});
    }
    // The speaker finishes a thought continuously, including across caption pages.
    // Place visual cues along the original utterance without slicing its samples.
    const takes=parts.filter(part=>part.id===scene.id);
    if(!takes.length){cues[scene.id]=[];continue}
    let clock=scene.order===0?.22:.12;
    const pageStarts=[0];
    for(const part of takes){
      const mono=part.pcm;
      if(!mono?.length)throw Error('Falta un fragmento de la narración.');
      const duration=mono.length/hz;
      segments.push({scene,page:scene.pages[0],at:clock,pcm:mono});
      const weights=part.slots.map((v,i)=>v.weight+(i===0&&part.title?50:0));
      const total=weights.reduce((n,m)=>n+m,0);
      let progress=0;
      for(let i=0;i<part.slots.length;i++){
        const slot=part.slots[i],t=clock+duration*progress/total;
        if(pageStarts[slot.page]===undefined)pageStarts[slot.page]=Math.max(0,t-.045);
        pages[slot.page].rows[slot.row]=slot.row===0?0:Math.max(0,t-pageStarts[slot.page]-.065);
        progress+=weights[i];
      }
      clock+=duration+(scene.story?.105:.19);
    }
    clock+=scene.order===movie.scenes.length-1?.32:.035;
    let previousFrame=0;
    for(let j=0;j<pages.length;j++){
      const nextFrame=Math.max(previousFrame+1,Math.ceil((pageStarts[j+1]??clock)*30));
      pages[j].duration=(nextFrame-previousFrame)/30;
      previousFrame=nextFrame;
    }
  }
  if(!segments.length){movie.retime();return null}
  movie.retime(cues);
  if(movie.duration>1800)throw Error('Para narraciones de más de treinta minutos, dividí el relato en varios proyectos.');
  const track=new AudioBuffer({numberOfChannels:1,sampleRate:hz,length:Math.round(movie.duration*hz)});
  const dst=track.getChannelData(0);
  for(const {scene,page,at,pcm} of segments){
    const start=Math.round((scene.start+page.start+at)*hz);
    if(start+pcm.length>dst.length+1)throw Error('El audio supera la duración del video.');
    for(let i=0;i<pcm.length;i++){
      const fade=Math.min(1,i/160,(pcm.length-1-i)/160);
      dst[start+i]=Math.max(-1,Math.min(1,pcm[i]*fade*volume));
    }
  }
  return track;
}
window.narrator={warm,stop,play,clear,pack,manual,plan,compose,getText,decode,assemble,local,names,
  get activeContext(){return ctx?.state==='running'?ctx:null},
  get muted(){return muted},set muted(b){muted=!!b;if(muted)stop()}};
})();

