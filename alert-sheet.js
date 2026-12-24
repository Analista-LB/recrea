// A report is one self-contained document. It contains the actual movie bytes
// and a separate print frame. User text is always data, never HTML or JS.
(() => {
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const missing='<span class="missing">Sin informar</span>';
const value=s=>s?esc(s):missing;
const list=s=>{
  const lines=s.trim().split(/\n+/).map(x=>x.replace(/^\s*(?:[-–—•]|\d+[.)\-])\s*/,'').trim()).filter(Boolean);
  return lines.length?'<ol>'+lines.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':missing;
};
const style=`
:root{--red:#b30c32;--yellow:#ffd017;--navy:#13243a;--rule:#d9dee4;font:16px/1.47 "Segoe UI",-apple-system,BlinkMacSystemFont,Arial,sans-serif;color:var(--navy);background:#eef1f4;color-scheme:light}
*{box-sizing:border-box}
body{margin:0;padding:3.5vw 3vw 30px}
article{margin:auto;max-width:1380px;overflow:hidden;border:1px solid #d5dbe2;border-radius:14px;background:white;box-shadow:0 14px 60px #13243a12}
header,footer{display:flex;align-items:stretch}
header{font-weight:850;line-height:1.18;letter-spacing:-.03em}
h1,h2,h3,p,dl,dd,ol{margin:0}
h1,header b,h2,.band{display:flex;align-items:center;justify-content:center;text-align:center}
h1{flex:1;gap:.5em;padding:18px 10px;background:var(--yellow);color:#a60b2b;font-size:clamp(24px,2.5vw,35px)}
header b{width:34%;background:var(--red);color:white;font-size:clamp(15px,1.65vw,24px);letter-spacing:0;padding:12px}
h1 svg{width:1.12em;flex:none}
.top,.bottom{display:grid;gap:3px;background:var(--yellow)}
.top{grid-template-columns:minmax(0,22fr) minmax(0,34fr) minmax(0,44fr);border-top:3px solid white}
section{min-width:0;background:white;overflow-wrap:anywhere}
h2,.band{font-size:15px;line-height:1.35;font-weight:750;letter-spacing:.025em;background:var(--yellow);padding:10px 4px;text-transform:uppercase}
h3{font-size:18px;margin-bottom:11px;line-height:1.3}
.info,.copy,.videoBody,.bottom section{padding:20px}
.info,.copy{white-space:pre-wrap}
.category{font-size:1.15em;line-height:1.3;font-weight:750;padding:18px 20px}
.info{display:grid;gap:9px 14px;grid-template-columns:auto minmax(0,1fr)}
dt{font-weight:700}
dd{font-variant-numeric:tabular-nums}
.copy{font-size:1.03em}
.missing{font-size:.93em;font-weight:400;color:#5c6d80}
.videoBody{padding:12px}
video,.printStill{width:100%;height:auto;aspect-ratio:16/9;background:#13243a;border-radius:7px;display:block;object-fit:contain}
.printStill,.forPaper{display:none}
.videoBody p{font-size:.85rem;color:#546375;margin:9px 4px 1px}
.band{background:var(--red);color:white;font-size:16px;padding:11px 10px}
.bottom{background:var(--rule);grid-template-columns:1fr 1fr;gap:1px}
.bottom section{padding:22px 24px 26px}
.bottom h3{display:inline-block;padding-bottom:4px;border-bottom:3px solid var(--yellow)}
ol{padding-left:1.42em}
li{padding-left:.22em}
li+li{margin-top:8px}
li::marker{color:var(--red);font-weight:750}
footer{border-top:1px solid var(--rule);padding:13px 22px;gap:14px;justify-content:space-between;align-items:center;font-size:13px;color:#45556a}
footer strong{font-size:16px;letter-spacing:-.03em;color:var(--navy)}
@media screen and (max-width:980px){
 .top{grid-template-columns:minmax(0,2fr) minmax(0,3fr)}
 .media{grid-column:1/-1}
 .videoBody{max-width:710px;margin:auto}
}
@media screen and (max-width:620px){
 body{padding:0;background:#fff}
 article{border:0;border-radius:0;box-shadow:none}
 header{display:block}
 h1{font-size:clamp(19px,5.8vw,27px);padding:16px 4px}
 header b{width:100%;font-size:12px;padding:7px;letter-spacing:.08em}
 .top,.bottom{display:block}
 h2,.band{font-size:13px;letter-spacing:.035em;padding:9px}
 .category{font-size:17px;text-align:center;padding:12px 18px}
 .copy,.info,.bottom section{padding:16px 18px}
 .videoBody{padding:12px 10px 16px}
 .info{gap:6px 28px}
 .bottom section+section{border-top:1px solid var(--rule)}
 h3{font-size:17px}
 footer{align-items:flex-start;padding:16px;flex-direction:column-reverse;gap:6px}
}
@page{size:A4 landscape;margin:9mm}
@media print{
 :root{font:10.5pt/1.36 Arial,sans-serif;background:white}
 body{padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 article{max-width:none;box-shadow:none;overflow:visible;border-radius:0;border:1pt solid #b1bac2}
 h1{font-size:19pt;padding:4mm 2mm}header b{font-size:14pt}
 h2,.band{font-size:10pt;padding:2mm 1mm}
 .category,.info,.copy,.videoBody,.bottom section{padding:3mm}
 .info{gap:1.5mm 2.5mm}
 .printStill,.forPaper{display:block}
 video,.onScreen{display:none}
 .top{grid-template-columns:minmax(0,22fr) minmax(0,35fr) minmax(0,43fr)}
 .top,.bottom{gap:1mm;background:#fff}
 .top>section+section,.bottom>section+section{border-left:.35mm solid #ccd2d7}
 h3{font-size:11pt;margin-bottom:2mm}
 li+li{margin-top:1.5mm}
 h2,h3,.band{break-after:avoid}
 .videoBody,li{break-inside:avoid}
 footer{font-size:9pt;padding:2mm 3mm}
 .long .top,.long .bottom{display:block}
 .long .info{display:flex;flex-wrap:wrap}
 .long .videoBody{max-width:105mm;margin:auto}
 .long .copy{white-space:pre-line}
}
`;
function frame(movie) {
  const part=movie.scenes.find(s=>s.id==='event')||movie.scenes[0];
  const at=part.start+.43*Math.min(part.duration,6);
  const canvas=filmCanvas();
  movie.render(canvas.getContext('2d'),at);
  const poster=canvas.toDataURL('image/jpeg',.88);
  canvas.width=canvas.height=1;
  return poster;
}
function fileChunk(blob,signal) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    const reset=()=>signal?.removeEventListener('abort',cancel);
    const cancel=()=>reader.abort();
    reader.onload=()=>{reset();resolve(String(reader.result).split(',')[1])};
    reader.onerror=()=>{reset();reject(reader.error)};
    reader.onabort=()=>{reset();reject(new DOMException('Cancelado','AbortError'))};
    signal?.addEventListener('abort',cancel,{once:true});
    reader.readAsDataURL(blob);
  });
}
async function build(r,blob,ext,poster,signal) {
  const type=ext==='mp4'?'video/mp4':'video/webm';
  const warning=r.suggested?'Incluye sugerencias para validar con Seguridad e Higiene antes de difundir.':'';
  const long=r.description.length>980||r.actions.length>900||r.measures.length>900||[r.description,r.actions,r.measures].some(s=>s.split('\n').length>10);
  const first=`<!doctype html>
<html lang="es-AR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Alerta de seguridad · ${esc(r.title)}</title><style>${style}</style></head>
<body><article class="${long?'long':''}">
<header><h1><svg viewBox="0 0 32 30" aria-hidden="true"><path d="M14 3Q16 0 18 3L31 26Q32 29 28 29H4Q0 29 1 26Z" fill="currentColor"/><path d="M16 10v8m0 5v.1" stroke="#ffd017" stroke-width="3.4" stroke-linecap="round"/></svg>ALERTA DE SEGURIDAD</h1><b>¡SEGURIDAD PRIMERO!</b></header>
<div class="top">
<section><h2>Clasificación del evento</h2><p class="category">${value(r.classification)}</p><h2>¿Dónde y cuándo ocurrió?</h2><dl class="info"><dt>Área</dt><dd>${value(r.area)}</dd><dt>Fecha</dt><dd>${value(r.date)}</dd><dt>Hora</dt><dd>${value(r.time)}</dd></dl></section>
<section><h2>Descripción del evento</h2><div class="copy">${r.title&&r.title.toLocaleLowerCase('es')!==r.description.toLocaleLowerCase('es')?'<h3>'+esc(r.title)+'</h3>':''}<p>${value(r.description)}</p></div></section>
<section class="media"><h2>Simulación</h2><div class="videoBody"><img class="printStill" alt="Fotograma de la simulación" src="${poster}"><video playsinline controls preload="metadata" poster="${poster}" aria-label="Reproducir simulación" src="data:${type};base64,`;
  const last=`">Abrí este archivo en un navegador compatible para reproducir la simulación.</video><p class="onScreen">Recreación ilustrativa · ${r.narrated?'Con narración':'Sin narración'} · ${esc(r.duration)}</p><p class="forPaper">La versión digital incluye la simulación en video.</p></div></section>
</div><div class="band">Acciones inmediatas y medidas preventivas</div>
<div class="bottom"><section><h3>Acciones inmediatas</h3>${list(r.actions)}</section><section><h3>Medidas preventivas y correctivas</h3>${list(r.measures)}</section></div>
<footer><strong>Recrea</strong><span>${warning} Esta recreación es ilustrativa y no determina la causa del incidente.</span></footer>
</article></body></html>`;
  // Multiples of 3 preserve alignment between adjacent base64 chunks.
  const pieces=[first],size=3*262144;
  for(let i=0;i<blob.size;i+=size){
    signal?.throwIfAborted();
    pieces.push(new Blob([await fileChunk(blob.slice(i,i+size),signal)]));
  }
  pieces.push(last);
  return new Blob(pieces,{type:'text/html;charset=utf-8'});
}
window.alertSheet={build,frame};
})();
