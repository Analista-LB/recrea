const icons={
  share:'M8 5 H4 Q3 5 3 7 V20 Q3 21 4 21 H16 Q17 21 17 20 V15 M11 3 H21 V13 M21 3 9 15',
  voice:'M9 7V4a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0V7M5 10a7 7 0 0 0 14 0m-7 7v5m-4 0h8',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3ZM17 9l5 6m0-6-5 6',
  upload:'M12 16V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  plus:'M12 5v14M5 12h14',
  folder:'M3 17V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v2M3 18l2-7h17l-2 8a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2Z',
  save:'M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M7 3v6h9V3 M7 21v-7h10v7',
  help:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0 M9 9a3 3 0 1 1 5 2.2c-1.6 1-2 1.3-2 2.3 M12 17h.01',
  pencil:'m16 4 4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1Z',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 12h8m-8 4h6',
  shield:'m12 2 8 3v6c0 5.2-3.6 8.3-8 11-4.4-2.7-8-5.8-8-11V5Z M8.5 11.5l2.6 2.5 4.8-5',
  clapper:'M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10 2 6l18-4 1 4ZM6.5 5 10 8.5M13 3.6l3.5 3.3',
  building:'M3 21h18M5 21V5l10-3v19 M15 9h4v12M9 8h2 M9 12h2 M9 16h2',
  tag:'M3 4v8l9 9a1 1 0 0 0 1.4 0l7.6-7.6a1 1 0 0 0 0-1.4l-9-9H4q-1 0-1 1Z M9.5 8A1.5 1.5 0 1 1 6.5 8 1.5 1.5 0 0 1 9.5 8Z',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18',
  clock:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0 M12 6v6l4 2',
  wand:'M10 3c-1 6-2 7-8 8 6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8ZM19 2v5m-2.5-2.5h5M19 16v6m-3-3h6',
  alert:'M10.3 4.2a2 2 0 0 1 3.4 0l8 13.8a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z M12 9v5m0 3h.01',
  down:'m6 9 6 6 6-6',
  play:'M6 4.8q0-2.1 1.9-1L20 11q1.8 1 0 2L7.9 20.2Q6 21.3 6 19.2Z',
  pause:'M5 4h5v16H5z M14 4h5v16h-5z',
  lock:'M7 10V7a5 5 0 0 1 10 0v3 M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z',
  sliders:'M3 6h3m4 0h11M3 12h10m4 0h4M3 18h4m4 0h10M10 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  restart:'M3 4v6h6 M3.5 10a8.6 8.6 0 1 1 1.8 8',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  x:'m6 6 12 12M6 18 18 6',
  photo:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 3-3 6 6M16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0'
};
function svg(k){
 const solid=['play','pause'].includes(k);
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(solid?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(solid?'0':'1.8')+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
}
function ico(k){return '<i>'+svg(k)+'</i>'}
document.querySelectorAll('i[data-i]').forEach(i=>i.innerHTML=svg(i.dataset.i));
