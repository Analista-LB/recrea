// Keep only public app assets. Files, projects and voice clips of the user never enter this cache.
const base = self.registration.scope;
const prefix = 'recrea-ui-' + new URL(base).pathname + '-';
const bucket = prefix + '10baa494cfeb88';
const files = ["index.html","ui.css","app.webmanifest","icon-192.png","icon-512.png","ejemplo.json","icons.js","analyze.js","prevention.js","actors.js","backdrops.js","film.js","voice.js","export.js","controller.js","piper-worker.js"];
const url = path => new URL(path,base).href;
const staticFiles = new Set(files.map(url));
const engineFiles = new Set(["engine/es_MX-claude-high.onnx.json","engine/ort-wasm-simd-threaded.mjs","engine/ort-wasm-simd-threaded.wasm","engine/ort.wasm.min.js","engine/piper_phonemize.data","engine/piper_phonemize.js","engine/piper_phonemize.wasm"].map(url));
self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(bucket);
    await cache.addAll(files.map(f=>new Request(url(f),{cache:'reload'})));
  })());
});
self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==bucket)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const href=req.url===base?url('index.html'):req.url;
  if(!staticFiles.has(href)&&!engineFiles.has(href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(bucket);
    const seen=await cache.match(href);
    if(seen)return seen;
    const fresh=await fetch(req);
    if(fresh.ok&&fresh.status===200) {
      try{await cache.put(href,fresh.clone())}catch{}
    }
    return fresh;
  })());
});
