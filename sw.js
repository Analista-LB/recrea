// Keep only public app assets. Files, projects and voice clips of the user never enter this cache.
const base = self.registration.scope;
const prefix = 'recrea-ui-' + new URL(base).pathname + '-';
const bucket = prefix + '9d634acad6bfed';
const files = ["index.html","ui.css?v=6b1d2a0b34","app.webmanifest","icon-192.png","icon-512.png","ejemplo.json","ejemplo-clark.json","icons.js?v=8bae2b7d6d","analyze.js?v=1ffd2d02b2","prevention.js?v=43bfe14431","actors.js?v=31aa993e0e","backdrops.js?v=9451a34554","film.js?v=ad684e0ea4","voice.js?v=0a3cbbe632","export.js?v=561c4ce624","alert-film.js?v=211ff58b02","alert-sheet.js?v=fb746976fe","controller.js?v=4be7ce36e4","piper-worker.js"];
const url = path => new URL(path,base).href;
const staticFiles = new Set(files.map(url));
const engineFiles = new Set(["engine/es_MX-claude-high.onnx.json","engine/ort-wasm-simd-threaded.mjs","engine/ort-wasm-simd-threaded.wasm","engine/ort.wasm.min.js","engine/piper_phonemize.data","engine/piper_phonemize.js","engine/piper_phonemize.wasm"].map(url));
self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(bucket);
    await cache.addAll(files.map(f=>new Request(url(f),{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(!key.startsWith(prefix)||key===bucket)continue;
      const previous=await caches.open(key),updated=await caches.open(bucket);
      for(const href of engineFiles){
        const old=await previous.match(href);
        if(old)try{await updated.put(href,old)}catch{}
      }
      await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const href=[base,base+'?ejemplo=autoelevador',base+'?ejemplo=deposito',base+'?nuevo=1'].includes(req.url)?url('index.html'):req.url;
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
