(() => {
'use strict';
const $=id=>document.getElementById(id);
const pocket=matchMedia('(max-width:870px)');
const ctx=$('screen').getContext('2d',{alpha:false});
const names={slip:'Resbalón y caída',trip:'Tropiezo y caída',fall:'Caída al mismo nivel',height:'Caída de altura',impact:'Golpe por un objeto',cut:'Corte',pinch:'Atrapamiento',strain:'Sobreesfuerzo',vehicle:'Incidente con vehículo',burn:'Quemadura',electric:'Contacto eléctrico',exposure:'Exposición a sustancias',other:'Otro · Escena general'};
names.forklift='Choque de autoelevador';
const kinds=Object.keys(names);
const targets={generic:'Obstáculo ilustrativo',rack:'Estantería',post:'Columna o poste',wall:'Pared',truck:'Camión',forklift:'Otro autoelevador',pallet:'Paleta de mercadería',pedestrian:'Peatón'};
const forkLoads={beer:'Paleta de cerveza',boxes:'Paleta de cajas',empty:'Sin carga'};
const directions={no:'Hacia adelante',yes:'Marcha atrás'};
const forkOptions={forkTarget:targets,forkLoad:forkLoads,reverse:directions};
const places={street:'Comercio y reparto',depot:'Depósito',factory:'Planta industrial',office:'Oficina',outdoor:'Exterior'};
const bodies={'':'Sin indicador',hombro:'Hombro',mano:'Mano',brazo:'Brazo',pierna:'Pierna',pie:'Pie',cabeza:'Cabeza',espalda:'Espalda',rodilla:'Rodilla',ojo:'Ojo'};
const loadNames={none:'Sin carga',boxes:'Caja de cartón',crates:'Cajones de plástico'};
const story=['before','event','after'], titles=['Actividad previa','Incidente','Consecuencia'];
const limits={description:4000,area:40,classification:20,date:10,time:5,notes:2000,measures:2000};
const example=new URLSearchParams(location.search).get("ejemplo")==="autoelevador"?{
  "title": "Choque de autoelevador",
  "description": "choque de autoelevador",
  "area": "",
  "classification": "",
  "date": "",
  "time": "",
  "approx": false,
  "notes": "",
  "measures": ""
}:{
  "title": "Tropiezo en el depósito",
  "description": "Un operario recorría el depósito para revisar el inventario. Tropezó con un cable que cruzaba el pasillo y cayó hacia adelante. Se golpeó una rodilla.",
  "area": "Depósito",
  "classification": "Caso ficticio",
  "date": "",
  "time": "",
  "approx": false,
  "notes": "El equipo cerró el paso y avisó al supervisor.",
  "measures": ""
};
const defaultPrevention=()=>({enabled:true,changes:[]});
let proposed={items:[],sources:{}};
const defaultVoice=()=>({enabled:true,name:narrator.names[0]||'',rate:0,volume:100,recordings:{}});
const defaults=()=>({voice:defaultVoice(),title:'',kind:'auto',setting:'auto',body:'auto',load:'auto',truck:'auto',wet:'auto',recover:'auto',cable:'auto',forkTarget:'auto',forkLoad:'auto',reverse:'auto',pace:1,approx:false,script:{},photos:{},...Object.fromEntries(Object.keys(limits).map(x=>[x,'']))});
let track=null, preparing=null;
let project, images={}, movie, current, analysis, isExample=false, dirty=false, busy=false, activeTab='incident', selectedImage='', closeHook=null;
let playing=false, speed=1, start=0, pos=0, raf=0, refreshId=0, toastTimer;
function timecode(value,rounded=false){
  const s=rounded?Math.ceil(value):Math.floor(value);
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function toast(str){
  const el=$('toast');el.hidden=false;el.textContent=str;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.hidden=true,4700);
}
function optionList(opts,selected){
  return Object.entries(opts).map(([id,txt])=>'<option value="'+id+'"'+(selected===id?' selected':'')+'>'+txt+'</option>').join('');
}
function modal(title,body,items,onClose=null){
  if($('modal').open)closeModal();
  $('modal').classList.remove('reportDialog','outputDialog');
  stop();$('toast').hidden=true;$('modalTitle').textContent=title;$('modalBody').innerHTML=body;
  const foot=$('modalFoot');foot.replaceChildren();
  for(const [name,cls,action] of items){
    const item=document.createElement('button');item.type='button';item.className=cls;
    item.textContent=name;item.onclick=action||closeModal;foot.append(item);
  }
  closeHook=onClose;$('modal').showModal();$('modal').scrollTop=0;
}
function closeModal(){
  if(!$('modal').open)return;
  const fn=closeHook;closeHook=null;$('modal').close();if(fn)fn();
}
$('close').onclick=closeModal;
$('modal').oncancel=e=>{e.preventDefault();closeModal()};
$('modal').onclick=e=>{
  if(e.target!==$('modal'))return;
  const r=$('modal').getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
};
function switchTo(tab,focus=false){
  activeTab=tab;
  for(const el of document.querySelectorAll('[data-tab]')){
    const on=el.dataset.tab===tab;
    el.setAttribute('aria-selected',String(on)); el.tabIndex=on?0:-1;
    $(el.dataset.tab).hidden=!on;
    if(on&&focus)el.focus();
  }
  if(tab==='script')writeScript();
}
document.querySelectorAll('[data-tab]').forEach((btn,i)=>{
  btn.onclick=()=>{flush();switchTo(btn.dataset.tab)};
  btn.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();switchTo(['incident','actions','script'][(i+(e.key==='ArrowLeft'?2:1))%3],true);
    }
  };
});
$('editScript').onclick=()=>{
  flush();switchTo('script');
  if(innerWidth<=870)document.querySelector('.panel').scrollIntoView({behavior:'smooth'});
};
function autoTitle(){
  const name=current.props.forklift?names.forklift:current.props.recover&&['trip','slip'].includes(current.kind)?names[current.kind].split(' y ')[0]:names[current.kind];
  return !project.description.trim()?'Nuevo proyecto':(current.kind==='other'?'Incidente':name)+(project.area.trim()?' en '+project.area.trim().toLocaleLowerCase('es'):'');
}
function setTitle(){
  const heading=project.title||autoTitle();$('heading').textContent=heading;
  $('example').hidden=!isExample;$('quickNew').hidden=!isExample;
}
$('rename').onclick=()=>{
  flush();modal('Título del proyecto','<div><label for="projectTitle">Nombre del archivo</label><input id="projectTitle" maxlength="85" placeholder="Usar título automático"></div>',[['Cancelar','outline'],['Aplicar','dark',()=>{
    project.title=$('projectTitle').value.trim();touch();setTitle();closeModal();
  }]]);
  const inp=$('projectTitle');inp.value=$('heading').textContent;inp.select();
  inp.onkeydown=e=>{if(e.key==='Enter')$('modalFoot').lastChild.click()};
};
function touch(){dirty=true;isExample=false;$('example').hidden=true;$('quickNew').hidden=true}
function decisions(){
  return proposed.items.map(item=>{
    const change=project.prevention.changes.find(c=>c.base===item.text);
    return {...item,base:item.text,text:change?.text||item.text,included:change?.included!==false};
  });
}
function selectedIdeas(){
  if(!project.prevention.enabled)return [];
  return decisions().filter(choice=>choice.included).map(s=>s.text);
}
function changeChoice(choice){
  const key=choice.base;
  const prefs=project.prevention;
  prefs.changes=prefs.changes.filter(c=>c.base!==key);
  if(!choice.included||choice.text!==key)prefs.changes.push({base:key,text:choice.text,included:choice.included});
  touch();refresh('measures');
}
function editIdea(choice){
  modal('Editar medida','<div><label for="correction">Texto que aparecerá en el video</label><textarea id="correction" maxlength="500" rows="5"></textarea></div><p class="hint">Explicá qué se propone y qué riesgo ayuda a reducir. Los cambios solo se aplican a esta sugerencia del proyecto.</p>',
    [['Cancelar','outline'],['Guardar medida','dark',()=>{
      const value=$('correction').value.trim().replace(/\s+/g,' ');
      if(!value){$('correction').focus();return}
      closeModal();changeChoice({...choice,text:value,included:true});
    }]]);
  $('correction').value=choice.text;$('correction').focus();
}
function showIdeas(){
  const all=decisions(),enabled=project.prevention.enabled,n=selectedIdeas().length;
  $('ideaCount').hidden=!all.length;$('ideaCount').textContent=all.length;
  $('autoSuggest').checked=enabled;
  $('reviewIdeas').hidden=!all.length;
  $('reviewIdeas').querySelector('span').textContent=n?n+(n===1?' medida sugerida':' medidas sugeridas'):'Ver sugerencias';
  $('reviewIdeas').title='Revisar medidas de prevención en Acciones';
  $('explainIdeas').textContent=!all.length?'Describí el incidente para obtener propuestas de prevención.':!enabled?'El video usará solo las medidas propias.':'Las medidas marcadas se explican al final. Revisalas con Seguridad e Higiene antes de compartir.';
  $('resetIdeas').hidden=!enabled||!all.some(c=>c.base!==c.text||!c.included);
  $('sources').hidden=!all.length;
  const list=$('ideas');list.replaceChildren();list.hidden=!enabled||!all.length;
  if(!enabled)return;
  all.forEach((choice,i)=>{
    const card=document.createElement('div');
    card.className='idea'+(choice.included?' selected':'');
    card.innerHTML='<label><input type="checkbox"><span></span></label><button class="plain square" title="Editar propuesta" aria-label="Editar medida '+(i+1)+'">'+ico('pencil')+'</button>';
    card.querySelector('span').textContent=choice.text;
    const input=card.querySelector('input');input.checked=choice.included;
    input.onchange=()=>{changeChoice({...choice,included:input.checked});$('ideas').querySelectorAll('input')[i]?.focus({preventScroll:true})};
    card.querySelector('button').onclick=()=>editIdea(choice);
    list.append(card);
  });
}
$('sources').onclick=()=>{
  flush();
  modal('Fuentes de prevención','<p>Estas guías sirven de referencia para las sugerencias originales. Las medidas de cada lugar de trabajo requieren una evaluación propia.</p><div id="referenceList"></div><p class="hint">Los enlaces abren sitios oficiales y requieren internet. Recrea genera las sugerencias en tu equipo.</p>',[['Cerrar','dark']]);
  const entries=new Map();
  decisions().forEach((item,i)=>{const rows=entries.get(item.source)||[];rows.push(i+1);entries.set(item.source,rows)});
  for(const [key,indices] of entries){
    const ref=proposed.sources[key];if(!ref)continue;
    const a=document.createElement('a');a.href=ref.url;a.target='_blank';a.rel='noopener noreferrer';
    a.textContent=(indices.length>1?'Medidas ':'Medida ')+indices.join(', ')+' · '+ref.title;
    $('referenceList').append(a);
  }
};
$('reviewIdeas').onclick=()=>{
  flush();stop();switchTo('actions');const scene=movie.scenes.find(s=>s.id==='measures');
  if(scene)display(scene.start);
  if(innerWidth<=870)document.querySelector('.suggestions').scrollIntoView({behavior:'smooth',block:'center'});
};
$('resetIdeas').onclick=()=>{
  modal('Restablecer sugerencias','<p>Se recuperarán las propuestas originales para este incidente. Se conservarán las medidas propias.</p>',[['Cancelar','outline'],['Restablecer','dark',()=>{
    closeModal();project.prevention.changes=project.prevention.changes.filter(c=>!proposed.items.some(s=>s.text===c.base));touch();refresh('measures');
  }]]);
};
$('autoSuggest').onchange=()=>{project.prevention.enabled=$('autoSuggest').checked;touch();refresh('measures')};
function scriptUI(){
  $('edits').innerHTML=story.map((id,i)=>'<div><div class="labelrow"><label for="caption-'+id+'">'+(i+1)+'. '+titles[i]+'</label><button class="plain" id="photo-'+id+'"></button></div><textarea rows="3" maxlength="5000" id="caption-'+id+'"></textarea></div>').join('');
  for(const id of story){
    $('caption-'+id).oninput=()=>{touch();project.script[id]=$('caption-'+id).value;queue(id)};
    $('photo-'+id).onclick=()=>{
      if(images[id]){delete images[id];delete project.photos[id];touch();refresh(id);return}
      selectedImage=id;$('imageFile').click();
    };
  }
}
function writeScript(){
  for(const id of story){
    const field=$('caption-'+id);
    if(field.value!==current[id])field.value=current[id];
    $('photo-'+id).innerHTML=images[id]?ico('x')+'Quitar foto':ico('photo')+'Usar foto';
  }
  $('resetScript').disabled=!Object.keys(project.script).length;
  $('scriptHint').textContent='Para omitir la primera o la última escena del relato, dejala sin texto ni foto. Si cambiás la descripción, se recalcularán los subtítulos.';
}
$('resetScript').onclick=()=>modal('Restablecer guion','<p>Se reemplazarán tus subtítulos por los textos obtenidos del relato. Se conservarán las fotos.</p>',[['Cancelar','outline'],['Restablecer','dark',()=>{project.script={};touch();refresh();closeModal()}]]);
function model(){
  analysis=analyzeIncident(project.description,project.area);
  const kind=project.kind==='auto'?analysis.kind:project.kind==='forklift'?'vehicle':project.kind;
  const setting=project.setting==='auto'?analysis.setting:project.setting;
  const props={...analysis.props};
  props.forklift=kind==='vehicle'&&(project.kind==='forklift'||analysis.props.forklift);
  let narrative=analysis;
  if(props.forklift){
    if(project.reverse!=='auto')props.reverse=project.reverse==='yes';
    for(const key of ['forkTarget','forkLoad'])if(project[key]!=='auto')props[key]=project[key];
    if(analysis.props.forklift&&(project.forkLoad!=='auto'||project.reverse!=='auto'))
      narrative=analyzeIncident(project.description,project.area,project);
  }
  if(project.body!=='auto')props.body=project.body;
  if(project.load!=='auto'){props.crates=project.load==='crates';props.boxes=project.load==='boxes'}
  for(const key of ['truck','wet','recover','cable'])if(project[key]!=='auto')props[key]=project[key]==='yes';
  proposed=project.description.trim()?suggestPrevention(project.description,kind,props,setting):{items:[],sources:{}};
  const automatic=selectedIdeas();
  const allMeasures=[...new Set(automatic.concat(project.measures.split('\n')).map(x=>x.trim()).filter(Boolean))];
  return {kind,setting,props,area:project.area.trim(),classification:project.classification.trim(),date:project.date,time:project.time,approx:project.approx,
    before:narrative.before,event:narrative.event,after:narrative.after,...project.script,
    actions:project.notes.trim(),measures:allMeasures.join('\n'),suggested:automatic.length,pace:project.pace,images};
}
function queue(id){
  stop();clearTimeout(refreshId);refreshId=setTimeout(()=>refresh(id),230);
}
function flush(){if(refreshId)refresh()}
function refresh(show){
  stop();track=null;clearTimeout(refreshId);refreshId=0;
  current=model();movie=makeMovie(current);
  const enabled=!!project.description.trim();
  $('approxTime').checked=project.approx;
  $('approxTime').disabled=!project.time;
  $('counter').textContent=project.description.length+' / 4000';
  const detected=analysis.kind!=='other'&&enabled;
  const kindNames=current.props.recover?{...names,slip:'Resbalón sin caída',trip:'Tropiezo sin caída'}:names;
  const autoLabel=project.kind==='auto'?(detected?kindNames[analysis.props.forklift?'forklift':analysis.kind]:enabled?'Otro · Escena general':'Detectar automáticamente'):'Detectar automáticamente';
  $('kind').innerHTML=optionList({auto:autoLabel,...kindNames},project.kind);
  if(project.kind==='auto'&&enabled)$('kind').options[0].textContent='Automático · '+autoLabel;
  $('detected').hidden=!detected||project.kind!=='auto';
  $('resetExample').hidden=enabled;
  $('empty').hidden=enabled;
  const illustration=current.props.forklift&&current.props.forkTarget==='generic';
  $('notice').hidden=!enabled||(current.kind!=='other'&&!illustration);
  $('notice').textContent=illustration?'El obstáculo es ilustrativo. En «Ajustar escena» podés elegir contra qué chocó el autoelevador, la carga y el sentido de marcha.':'La escena general mantiene el relato sin simular un mecanismo específico. Podés elegir otro tipo o agregar fotos en Guion.';
  $('screen').setAttribute('aria-label',enabled?'Recreación ilustrativa de '+kindNames[current.props.forklift?'forklift':current.kind].toLowerCase():'Sin descripción');
  for(const id of ['export','makeReport','play','restart','speed','seek','screenPlay','full','editScript'])$(id).disabled=!enabled;
  $('length').textContent=enabled?timecode(movie.duration,true):'00:00';
  $('seek').max=movie.duration;
  voiceStatus();
  setTitle();writeScript();showIdeas();
  makeThumbnails(enabled);
  const scene=movie.scenes.find(s=>s.id===show);
  display(scene?scene.start:0);
  if(!enabled){ctx.fillStyle='#17344e';ctx.fillRect(0,0,1280,720)}
}
function makeThumbnails(enabled){
  const tl=$('timeline');tl.replaceChildren();
  $('count').textContent=enabled?movie.scenes.length:'0';
  if(!enabled)return;
  tl.style.setProperty('--n',movie.scenes.length);
  for(const scene of movie.scenes){
    const n=scene.order+1, btn=document.createElement('button');btn.className='scene';
    btn.title='Ver '+scene.long.toLowerCase();
    const secs=Math.round(scene.duration*10)/10;
    btn.innerHTML='<span class="thumb"><canvas width="384" height="216" aria-hidden="true"></canvas><b>'+String(secs).replace('.',',')+' s</b></span><span class="sceneName"><em>'+String(n).padStart(2,'0')+'</em>'+scene.name+'</span>';
    const c=btn.querySelector('canvas').getContext('2d');c.scale(.3,.3);
    const position=scene.id==='event'?Math.min(scene.duration,6)*.38:scene.duration*.53;
    movie.render(c,scene.start+position,true);
    btn.onclick=()=>{stop();display(scene.start)};
    tl.append(btn);
  }
}
function display(seconds){
  pos=Math.max(0,Math.min(movie.duration,seconds));
  const scene=movie.render(ctx,pos);
  $('seek').value=pos;$('seek').style.setProperty('--progress',pos/movie.duration*100+'%');
  $('elapsed').textContent=timecode(pos,pos===movie.duration);
  $('seek').setAttribute('aria-valuetext',timecode(pos)+' de '+timecode(movie.duration,true));
  const items=$('timeline').children;
  if(items.length&&!items[scene.order].classList.contains('active')){
    [...items].forEach((el,i)=>{
      el.classList.toggle('active',scene.order===i);
      if(scene.order===i)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
    });
    const box=$('timeline'), currentBtn=items[scene.order];
    const delta=currentBtn.getBoundingClientRect().right-box.getBoundingClientRect().right;
    if(delta>0)box.scrollLeft+=delta+8;
    if(currentBtn.getBoundingClientRect().left<box.getBoundingClientRect().left)box.scrollLeft=currentBtn.offsetLeft-items[0].offsetLeft;
  }
}
function playIcon(){
  const word=playing?'Pausar':'Reproducir';
  $('play').setAttribute('aria-label',word);$('play').title=word+' (espacio)';$('play').innerHTML=ico(playing?'pause':'play');
}
function voiceName(name){
  return (name||'Voz local').replace(/^Microsoft\s+/,'').replace(/\s+Desktop$/,'').replace(/^Raul$/,'Raúl');
}
function voiceStatus(){
  $('voiceProgress').hidden=!preparing;
  if(!preparing){$('downloadStatus').textContent='';$('voiceMeter').value=0}
  const v=project.voice,enabled=v.enabled;
  const label=preparing?'Preparando…':enabled?'Narración':'Sin narración';
  $('generate').classList.toggle('preparing',!!preparing);
  $('generate').querySelector('span').textContent=preparing?'Preparando voz…':pocket.matches?'Ver simulación':'Generar video';
  $('generate').title=preparing?'Cancelar preparación':'Ver simulación';
  $('generate').setAttribute('aria-busy',String(!!preparing));
  $('voiceBtn').querySelector('span').textContent=label;
  $('voiceBtn').classList.toggle('withVoice',enabled);
  $('voiceBtn').title=enabled?'Narración en español · '+voiceName(v.name):'Configurar narración';
  $('mute').hidden=!enabled;
  $('mute').disabled=!project.description.trim();
  $('mute').innerHTML=ico(narrator.muted?'mute':'sound');
  $('mute').title=narrator.muted?'Escuchar vista previa':'Silenciar vista previa';
  $('mute').setAttribute('aria-label',$('mute').title);
  $('mute').setAttribute('aria-pressed',String(narrator.muted));
}
async function prepareTrack(){
  if(!project.voice.enabled)return true;
  if(track){await narrator.warm().catch(()=>{});return true}
  const job=movie, old=job.locate(pos), fraction=(pos-old.start)/old.duration;
  const owner=new AbortController();preparing=owner;voiceStatus();
  try{
    await narrator.warm();
    const prepared=await narrator.assemble(job,project.voice,owner.signal,(k,n,detail)=>{
      if(owner.signal.aborted)return;
      $('downloadStatus').textContent=detail||'La narración se genera en tu dispositivo.';
      $('voiceMeter').value=(k-.5)/n;
      $('fragmentStatus').textContent='Preparando voz · '+k+' de '+n;
      $('generate').querySelector('span').textContent='Preparando voz · '+k+' de '+n;
      $('voiceBtn').querySelector('span').textContent='Voz · '+k+'/'+n;
    });
    if(owner.signal.aborted||movie!==job)return false;
    track=prepared;
    $('length').textContent=timecode(movie.duration,true);$('seek').max=movie.duration;
    makeThumbnails(true);display(old.start+fraction*old.duration);
    $('toast').hidden=true;
    return true;
  }catch(e){
    if(owner.signal.aborted)return false;
    const msg=e?.message||'Revisá la voz y el texto de las escenas.';
    job.retime();track=null;
    modal('No se pudo preparar la voz','<p id="voiceError"></p>',[['Cerrar','outline'],['Revisar narración','dark',voiceDialog]]);
    $('voiceError').textContent=msg;
    return false;
  }finally{if(preparing===owner)preparing=null;voiceStatus()}
}
function voiceDialog(){
  flush();
  const v=project.voice;
  const offline=narrator.local;
  const options=narrator.names.map((n,i)=>'<option value="'+i+'"></option>').join('');
  const setting='<label class="check"><input type="checkbox" id="readAloud" '+(v.enabled?'checked':'')+'>Incluir narración en el video</label>';
  modal('Narración en español',setting+'<div id="voiceOptions">'+
    (offline&&options?'<div class="cols"><div><label for="reader">Voz en español</label><div class="inputicon selectbox"><select id="reader">'+options+'</select>'+ico('down')+'</div></div>'+
      tuneField('rate','Ritmo',{'-2':'Muy pausado','-1':'Pausado','0':'Normal','1':'Ágil','2':'Rápido'},String(v.rate))+'</div>':'')+
    '<div class="volLine"><label for="volume">Volumen</label><input id="volume" min="10" max="100" step="1" type="range" value="'+v.volume+'"><output id="volValue">'+v.volume+' %</output></div>'+
    '<p class="hint">Piper narra el relato en español de México y explica al final las medidas que elegís. La primera vez que narrás un texto nuevo, el navegador descarga el motor de voz (hasta 94 MB). Tu texto se procesa en este dispositivo.</p>'+ 
    '<details id="replaceAudio"><summary>Grabaciones por escena</summary><p class="hint">Podés reemplazar la voz automática por un audio propio de hasta 12 MB en cada escena.</p><div id="clipRows"></div></details></div>',
    [['Cancelar','outline'],['Aplicar','dark',()=>applyVoice(false)],['Escuchar','orange',()=>applyVoice(true)]],
    ()=>{$('voiceFile').onchange=null});
  const recordings={...v.recordings};
  if($('reader')){
    narrator.names.forEach((n,i)=>$('reader').options[i].textContent=voiceName(n));
    $('reader').value=String(Math.max(0,narrator.names.indexOf(v.name)));
  }
  $('modalFoot').lastChild.disabled=!project.description.trim();
  $('volume').oninput=()=>$('volValue').textContent=$('volume').value+' %';
  const update=()=>{
    $('voiceOptions').hidden=!$('readAloud').checked;
    $('modalFoot').lastChild.hidden=!$('readAloud').checked;
  };
  $('readAloud').onchange=update;update();
  let chosen;
  function rows(){
    $('clipRows').replaceChildren();
    for(const s of movie.scenes){
      const r=document.createElement('div'),clip=recordings[s.id];
      const stale=clip&&clip.text!==narrator.getText(s);
      r.className='cliprow';
      r.innerHTML='<span>'+s.long+(stale?' · Revisar':'')+'</span><button class="plain small">'+ico(clip?'x':'upload')+(clip?'Quitar':'Importar')+'</button>';
      r.querySelector('button').onclick=()=>{
        if(clip){delete recordings[s.id];rows();return}
        chosen=s;$('voiceFile').click();
      };
      $('clipRows').append(r);
      if(stale)$('replaceAudio').open=true;
    }
    $('replaceAudio').hidden=!project.description.trim();
  }
  rows();
  $('voiceFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file||!chosen)return;
    const section=$('clipRows'),scene=chosen;
    const buttons=[...$('modalFoot').querySelectorAll('button')].slice(1);
    buttons.forEach(b=>b.disabled=true);
    try{
      const url=await narrator.pack(file);await narrator.manual(url);
      if(section!==$('clipRows'))return;
      recordings[scene.id]={url,text:narrator.getText(scene)};rows();
    }catch(error){
      if(section===$('clipRows'))section.prepend(document.createTextNode(file.size>12000000?'El archivo supera los 12 MB.':'No se pudo leer el audio. Probá con MP3 o WAV.'));
    }finally{buttons.forEach(b=>b.disabled=false)}
  };
  function applyVoice(listen){
    const next={enabled:$('readAloud').checked,name:$('reader')?narrator.names[Number($('reader').value)]:v.name,
      rate:Number($('opt-rate')?.value||0),volume:Number($('volume').value),recordings};
    const changed=next.enabled!==v.enabled||next.name!==v.name||next.rate!==v.rate||next.volume!==v.volume||
       [...story,'actions','measures'].some(id=>v.recordings[id]!==recordings[id]);
    const focus=movie.locate(pos).id;
    closeModal();
    if(changed){project.voice=next;touch();narrator.muted=false;refresh(focus)}
    if(listen){narrator.muted=false;voiceStatus();display(movie.scenes.find(s=>s.id===focus)?.start||0);resume()}
  }
}
$('voiceBtn').onclick=voiceDialog;
function tick(){
  if(!playing)return;display((performance.now()-start)*speed/1000);
  if(pos>=movie.duration)stop();else raf=requestAnimationFrame(tick);
}
function stop(){
  narrator.stop();
  if(preparing){preparing.abort();preparing=null;$('toast').hidden=true;voiceStatus()}
  if(!playing)return;playing=false;cancelAnimationFrame(raf);playIcon()
}
async function resume(){
  if(!project.description.trim()||busy||preparing)return;
  if(!await prepareTrack())return;
  if(pos>=movie.duration)display(0);
  start=performance.now()-pos*1000/speed;playing=true;narrator.play(track,pos,speed);playIcon();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
function toggle(){flush();playing||preparing?stop():resume()}
$('stopReading').onclick=()=>{stop();toast('Preparación cancelada.')};
$('screenPlay').onclick=toggle;$('play').onclick=toggle;
$('restart').onclick=()=>{stop();display(0)};
function sync(){if(playing){start=performance.now()-pos*1000/speed;narrator.play(track,pos,speed)}}
$('seek').oninput=()=>{display(Number($('seek').value));sync()};
$('speed').onclick=()=>{speed=({1:1.25,1.25:1.5,1.5:2,2:.75,.75:1})[speed];$('speed').textContent=String(speed).replace('.',',')+'×';sync()};
$('mute').onclick=()=>{narrator.muted=!narrator.muted;voiceStatus();sync()};
$('full').onclick=async()=>{
  const player=$('player');
  if(document.fullscreenElement){await document.exitFullscreen();return}
  if(player.classList.contains('pseudo')){player.classList.remove('pseudo');return}
  try{await player.requestFullscreen()}catch{player.classList.add('pseudo')}
};
document.addEventListener('keydown',e=>{
  if($('modal').open||busy)return;
  if(e.key==='Escape')$('player').classList.remove('pseudo');
  if(/^(INPUT|BUTTON|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  if(e.code==='Space'){e.preventDefault();toggle()}
});
$('generate').onclick=()=>{
  if(preparing){stop();toast('Preparación cancelada.');return}
  if(!project.description.trim()){
    switchTo('incident');$('description').focus();toast('Escribí una descripción para generar el video.');return;
  }
  flush();stop();display(0);
  if(innerWidth<=870)document.querySelector('.studio').scrollIntoView({behavior:'smooth'});
  resume();
};
function fillInputs(){for(const id of Object.keys(limits))$(id).value=project[id]}
function setProject(data={},photos={},exampleMode=false){
  stop();narrator.clear();narrator.muted=false;project={...defaults(),prevention:defaultPrevention(),...data};images=photos;dirty=false;isExample=exampleMode;
  fillInputs();refresh();switchTo('incident');
  speed=1;$('speed').textContent='1×';
}
function replaceExample(value){
  const words=v=>new Set(v.toLowerCase().split(/[^a-záéíóúñ]+/).filter(w=>w.length>3));
  const initial=words(example.description), now=words(value);
  return [...initial].filter(w=>now.has(w)).length<initial.size*.55;
}
let sampleFields=false;
for(const id of Object.keys(limits)){
  $(id).oninput=()=>{
    const value=$(id).value;
    if(id==='description'){
      if(sampleFields&&replaceExample(value)){
        sampleFields=false;
        for(const key of ['area','classification','time','date','notes','measures']){
          if(project[key]===example[key])project[key]=$(key).value='';
        }
        if(project.title===example.title)project.title='';
        project.approx=false;project.kind='auto';
        toast('Se quitaron los datos y las acciones del ejemplo.');
      }
      project.script={};
      $('counter').textContent=value.length+' / 4000';
    }
    if(id==='time')project.approx=false;
    touch();project[id]=value;
    queue(id==='notes'?'actions':id==='measures'?'measures':'before');
  };
}
$('kind').onchange=()=>{
  if(project.title===example.title&&sampleFields)project.title='';
  touch();project.kind=$('kind').value;refresh()
};
for(const key of ['date','time']){
  $(key).addEventListener('click',e=>{if(e.offsetX<35){try{$(key).showPicker()}catch{}}});
}
function replaceWith(fn){
  if(!dirty){fn();return}
  modal('Cambiar de proyecto','<p>Hay cambios sin guardar. Podés descargar el proyecto antes de continuar.</p>',[['Cancelar','outline'],['Continuar sin guardar','dark',()=>{closeModal();fn()}]]);
}
$('quickNew').onclick=$('newBtn').onclick=()=>replaceWith(()=>{sampleFields=false;setProject();$('description').focus()});
$('setNow').onclick=()=>{
  const now=new Date(), pad=n=>String(n).padStart(2,'0');
  project.date=$('date').value=[now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('-');
  project.time=$('time').value=pad(now.getHours())+':'+pad(now.getMinutes());
  project.approx=false;touch();refresh();
};
$('approxTime').onchange=()=>{project.approx=$('approxTime').checked;touch();refresh()};
pocket.addEventListener?.('change',()=>{if(!preparing)voiceStatus()});
function startExample(){sampleFields=true;setProject(example,{},true)}
$('resetExample').onclick=$('loadExample').onclick=()=>replaceWith(startExample);
function tuneField(id,label,dict,value){
  return '<div><label for="opt-'+id+'">'+label+'</label><div class="selectbox inputicon"><select id="opt-'+id+'">'+optionList(dict,value)+'</select>'+ico('down')+'</div></div>';
}
$('tune').onclick=()=>{
  flush();
  const suggested=(obj,detected)=>({auto:'Automático · '+obj[detected],...obj});
  const data=analysis.props;
  const yesNo={yes:'Mostrar',no:'Ocultar'};
  const balance={yes:'Sin caída',no:'Con caída'};
  const obstacle={yes:'Cable o manguera',no:'Objeto en el piso'};
  const load=data.crates?'crates':data.boxes?'boxes':'none';
  const allowsLoad=['slip','fall','trip','other','impact'].includes(current.kind);
  const field=(id,label,dict)=>tuneField(id,label,dict,String(project[id]));
  const forklift=current.props.forklift;
  modal('Ajustar escena',
    '<p class="hint">La animación es ilustrativa. Revisá si los objetos, la postura y el movimiento coinciden con el relato.</p>'+
    field('setting','Lugar',suggested(places,analysis.setting))+
    (forklift?field('forkTarget','¿Contra qué chocó?',suggested(targets,data.forkTarget))+
      field('forkLoad','Carga del autoelevador',suggested(forkLoads,data.forkLoad))+
      field('reverse','Sentido de marcha',suggested(directions,data.reverse?'yes':'no'))+
      '<p class="hint">Estos ajustes cambian la ilustración. Revisá el texto del relato en Guion para que coincida con la escena.</p>':'')+
    (allowsLoad?field('load','Carga',suggested(loadNames,load)):'')+
    (['slip','trip'].includes(current.kind)?field('recover','Desenlace',suggested(balance,data.recover?'yes':'no')):'')+
    (current.kind==='trip'?field('cable','Obstáculo',suggested(obstacle,data.cable?'yes':'no')):'')+
    (forklift?'':field('body','Zona del cuerpo señalada',suggested(bodies,data.body))+
    '<div class="cols">'+field('truck','Camión',suggested(yesNo,data.truck?'yes':'no'))+
    (current.kind!=='fall'?field('wet','Piso mojado',suggested(yesNo,data.wet?'yes':'no')):'')+'</div>')+
    field('pace','Duración de las escenas',{'0.8':'Breve','1':'Normal','1.25':'Extendida','1.5':'Pausada'})+
    '<label class="check"><input type="checkbox" id="opt-approx" '+(project.approx?'checked':'')+'>Marcar la hora como aproximada</label>',
    [['Cancelar','outline'],['Aplicar cambios','dark',()=>{
      for(const k of ['setting','load','body','truck','wet','recover','cable','pace',...Object.keys(forkOptions)])if($('opt-'+k))project[k]=k==='pace'?Number($('opt-'+k).value):$('opt-'+k).value;
      project.approx=$('opt-approx').checked;touch();closeModal();refresh();
    }]]);
};
$('helpBtn').onclick=()=>modal('Cómo usar Recrea',
  '<p><strong>1. Empezá con Nuevo.</strong> Describí la actividad, el hecho y la consecuencia. Los otros datos son opcionales. Evitá incluir nombres y datos sensibles.</p>'+
  '<p><strong>2. Revisá la recreación.</strong> La app usa palabras del relato para elegir una de 14 animaciones ilustrativas. Podés ajustar el lugar, la carga o la zona señalada. Para un choque de autoelevador, indicá contra qué chocó y si circulaba marcha atrás. Para otros casos, elegí la escena general o usá fotos propias en Guion.</p>'+
  '<p><strong>3. Revisá las medidas.</strong> En Acciones, editá o desmarcá las sugerencias y agregá las medidas de tu organización. Ver fuentes muestra las guías que se usaron. Validá las propuestas con Seguridad e Higiene.</p>'+
  '<p><strong>4. Elegí la narración.</strong> La voz neuronal de Piper lee el relato y explica las medidas al final. Podés ajustar el ritmo, el volumen y usar tus propias grabaciones. El altavoz solo silencia la vista previa.</p>'+
  '<p><strong>5. Creá el reporte.</strong> Elegí Planilla en video para compartir la alerta con la simulación, Planilla interactiva para leerla e imprimirla desde el navegador o Solo simulación. Las dos planillas incluyen el relato tal como lo escribiste.</p>'+
  '<p><strong>6. Guardá tu trabajo.</strong> Guardar proyecto conserva textos, fotos, ajustes y grabaciones. Volvé a cargarlo con Abrir.</p>'+
  '<p class="hint">El relato, las grabaciones y las fotos se procesan en tu dispositivo. No hay guardado automático. Usá un navegador actualizado y mantené esta pestaña visible al crear el reporte. La recreación no determina la causa del accidente.</p>'+
  '<p class="hint">Voz Claude · Piper · Español de México.'+(narrator.local?' <a class="creditLink" href="./licenses/index.html" target="_blank" rel="noopener noreferrer">Créditos, licencias y código fuente</a>':'')+'</p>',
  [['Entendido','dark']]);
function filename(){
  return $('heading').textContent.replace(/[^\p{L}\p{N} _-]/gu,' ').trim().replace(/\s+/g,'-').slice(0,85)||'Recrea';
}
function download(blob,name){
  const href=URL.createObjectURL(blob),a=document.createElement('a');a.download=name;a.href=href;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),60000);
}
$('saveBtn').onclick=()=>{
  flush();download(new Blob([JSON.stringify({format:'Recrea/1',project},null,2)],{type:'application/json'}),filename()+'.recrea.json');
  dirty=false;toast('Proyecto preparado. Para editarlo de nuevo, usá Abrir.');
};
function readImage(url){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{if(img.width*img.height>50000000)reject(Error());else resolve(img)};
    img.onerror=()=>reject(Error());img.src=url;
  });
}
$('imageFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>20000000){toast('Elegí un archivo JPG, PNG o WebP de hasta 20 MB.');return}
  const url=URL.createObjectURL(f),key=selectedImage,owner=project;
  try{
    const img=await readImage(url),z=Math.min(1,1600/img.width,1000/img.height);
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*z));c.height=Math.max(1,Math.round(img.height*z));
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
    const data=c.toDataURL('image/jpeg',.9),ready=await readImage(data);
    if(owner!==project)return;
    images[key]=ready;project.photos[key]=data;touch();refresh(key);
  }catch{toast('No se pudo abrir la imagen. Probá con un JPG, PNG o WebP de menor tamaño.')}
  finally{URL.revokeObjectURL(url)}
};
function validate(o){
  const data=defaults();
  if(o?.format!=='Recrea/1'||typeof o.project!=='object')throw Error();
  const raw=o.project;
  function string(v,n){if(typeof v!=='string'||v.length>n)throw Error();return v}
  if(raw.voice){
    const {enabled,name,rate,volume,recordings}=raw.voice;
    if(typeof enabled!=='boolean'||![-2,-1,0,1,2].includes(rate)||!Number.isInteger(volume)||volume<10||volume>100)throw Error();
    data.voice={enabled,name:narrator.names.includes(name)?name:(narrator.names[0]||''),rate:narrator.local?rate:0,volume,recordings:{}};
    for(const id of [...story,'actions','measures']){
      if(!recordings?.[id])continue;
      const clip=recordings[id],url=string(clip.url,16500000);
      if(!/^data:audio\/(?:mpeg|wav|mp4|ogg|webm);base64,[a-zA-Z0-9+/=]+$/.test(url))throw Error();
      data.voice.recordings[id]={url,text:string(clip.text,12000)};
    }
  }
  for(const key of Object.keys(limits))data[key]=string(raw[key],limits[key]);
  data.prevention=defaultPrevention();
  if(raw.prevention){
    const {enabled,changes}=raw.prevention;
    if(typeof enabled!=='boolean'||!Array.isArray(changes)||changes.length>250)throw Error();
    data.prevention={enabled,changes:changes.map(c=>({base:string(c.base,500),text:string(c.text,500),included:c.included!==false}))};
  }else data.prevention.enabled=false;
  data.title=string(raw.title,85);data.approx=raw.approx===true;
  if(data.date&&!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||data.time&&!/^\d{2}:\d{2}$/.test(data.time))throw Error();
  for(const [key,allowed] of Object.entries({kind:kinds,setting:Object.keys(places),body:Object.keys(bodies),load:Object.keys(loadNames),wet:['yes','no'],truck:['yes','no'],recover:['yes','no'],cable:['yes','no']})){
    if(!['auto',...allowed].includes(raw[key]))throw Error();data[key]=raw[key];
  }
  if(![.8,1,1.25,1.5].includes(raw.pace))throw Error();data.pace=raw.pace;
  for(const [key,dict] of Object.entries(forkOptions)){
    if(raw[key]===undefined)continue;
    if(!['auto',...Object.keys(dict)].includes(raw[key]))throw Error();
    data[key]=raw[key];
  }
  for(const id of story){
    if(raw.script?.[id]!==undefined)data.script[id]=string(raw.script[id],5000);
    if(raw.photos?.[id]){
      const url=string(raw.photos[id],5500000);
      if(!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(url))throw Error();data.photos[id]=url;
    }
  }
  return data;
}
$('openBtn').onclick=()=>$('openFile').click();
$('openFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    if(f.size>103000000)throw Error();
    const data=validate(JSON.parse(await f.text())),photos={};
    for(const key of Object.keys(data.photos))photos[key]=await readImage(data.photos[key]);
    replaceWith(()=>{sampleFields=false;setProject(data,photos);toast('Proyecto abierto.')});
  }catch{toast('No se pudo abrir. Elegí un proyecto .recrea.json guardado desde Recrea.')}
};
window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
let outputMode='card';
const mobile=()=>pocket.matches||navigator.maxTouchPoints>1&&matchMedia('(pointer:coarse)').matches;
function makeReportData(){
  return {
    title:$('heading').textContent,
    description:project.description.trim(),classification:current.classification,area:current.area,
    date:current.date?current.date.split('-').reverse().join('/'):'',
    time:current.time?current.time+(current.approx?' aprox.':''):'',
    actions:current.actions,measures:current.measures,suggested:!!current.suggested,
    narrated:project.voice.enabled,duration:timecode(movie.duration)
  };
}
function reviewOutput(){
  flush();
  if(!project.description.trim()||busy||preparing)return;
  stop();
  const r=makeReportData(),job=movie;
  const preview=createAlertFilm(r,job);
  const scene=job.scenes.find(s=>s.id==='event')||job.scenes[0];
  const t=scene.start+Math.min(scene.duration,6)*.43;
  modal('Crear reporte',
    '<div class="formatBlock"><label for="reportMode">Formato de descarga</label><div class="selectbox inputicon">'+
     '<select id="reportMode"><option value="card">Planilla en video</option><option value="sheet">Planilla interactiva (HTML)</option><option value="clip">Solo simulación</option></select>'+ico('down')+'</div><p class="hint" id="modeHelp" aria-live="polite"></p></div>'+
    '<canvas id="reportPreview" class="exportPoster" width="1280" height="720" aria-label="Vista previa de la descarga"></canvas>'+
    '<div class="fileInfo"><span id="filmInfo"></span><span>'+ (r.narrated?'Con narración':'Sin narración')+'</span></div>'+
    '<details id="reviewText"><summary>Revisar datos de la planilla</summary><dl></dl></details>'+
    '<p class="hint" id="privacyHint"></p>',
    [['Editar','outline',closeModal],[mobile()?'Generar archivo':'Crear y descargar','orange',beginExport]]);
  $('modal').classList.add('reportDialog');
  const info=$('reviewText').querySelector('dl');
  for(const [label,text] of [['Clasificación',r.classification],['Área',r.area],['Fecha',r.date],['Hora',r.time],['Descripción del evento',r.description],['Acciones inmediatas',r.actions],['Medidas preventivas',r.measures]]){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=text||'Sin informar';info.append(dt,dd);
  }
  const select=$('reportMode');
  select.value=outputMode;
  const update=()=>{
    outputMode=select.value;
    $('reviewText').hidden=outputMode==='clip';
    $('filmInfo').textContent=job.scenes.length+' escenas · HD 1280 × 720';
    $('modeHelp').textContent={
      card:'Un video para compartir desde el teléfono. La simulación se reproduce dentro de la alerta. Girá el teléfono para verla mejor.',
      sheet:'Un archivo para abrir en el navegador. Incluye el texto completo y el video con controles. Al imprimir se verá una imagen del video.',
      clip:'Video de la simulación con subtítulos y las medidas seleccionadas. Se descarga en MP4 o WebM según el navegador.'
    }[outputMode];
    $('privacyHint').textContent=(outputMode!=='clip'?'Se incluye la descripción original. ':'')+'Revisá los datos personales antes de compartir.'+(r.suggested?' Validá las sugerencias con Seguridad e Higiene.':'');
    (outputMode==='clip'?job:preview).render($('reportPreview').getContext('2d'),t);
  };
  select.onchange=update;update();
}
function presentOutput({video,deliver,ext,report,mode,name,poster}){
  const sheet=mode==='sheet',clip=mode==='clip';
  const type=sheet?'html':ext;
  const outName=(clip?'':'Alerta-')+name+'.'+type;
  const screenURL=URL.createObjectURL(video),fileURL=sheet?URL.createObjectURL(deliver):screenURL;
  const fileLabel=type.toUpperCase();
  modal(clip?'Video listo':'Reporte listo',
   '<video id="result" class="exportPoster" controls playsinline preload="metadata"></video>'+
   '<p id="report"></p><p class="hint" id="fileHelp"></p><p role="status" id="shareProblem" class="hint" hidden></p>',
   [],()=>{
     const media=$('result');
     if(media){media.pause();media.removeAttribute('src');media.load()}
     setTimeout(()=>{URL.revokeObjectURL(screenURL);if(sheet)URL.revokeObjectURL(fileURL)},60000);
   });
  $('modal').classList.add('outputDialog');
  if(poster)$('result').poster=poster;
  $('result').src=screenURL;
  $('report').textContent=fileLabel+' · '+report.duration+' · '+(report.narrated?'Con voz':'Sin voz')+' · '+(deliver.size/1e6).toLocaleString('es-AR',{maximumFractionDigits:1})+' MB';
  $('fileHelp').textContent=sheet?'Esta es la simulación incluida en la planilla. Abrí el HTML descargado en el navegador para leer la alerta completa.':mobile()?'Guardá el video en tu teléfono. Para leerlo en pantalla completa, girá el teléfono.':'Si la descarga no empezó, usá el botón de abajo.';
  const foot=$('modalFoot');
  const link=document.createElement('a');
  link.id='downloadFile';link.className='orange download';link.href=fileURL;link.download=outName;
  link.innerHTML=ico('download')+'Descargar '+fileLabel;
  foot.append(link);
  if(sheet){
    const raw=document.createElement('a');raw.href=screenURL;raw.download=name+'.'+ext;
    raw.className='link extractMovie';raw.textContent='Descargar solo la simulación ('+ext.toUpperCase()+')';
    $('modalBody').append(raw);
  }
  let file=null;
  try{
    const f=new File([deliver],outName,{type:sheet?'text/html':'video/'+ext});
    if(navigator.share&&navigator.canShare?.({files:[f]}))file=f;
  }catch{}
  if(file){
    const button=document.createElement('button');
    button.id='shareFile';button.className='dark';button.innerHTML=ico('share')+'Compartir';
    button.onclick=async()=>{
      try{
        $('result').pause();$('shareProblem').hidden=true;
        await navigator.share({files:[file]});
      }catch(e){
        if(e.name==='AbortError'||!$('shareProblem'))return;
        $('shareProblem').hidden=false;
        $('shareProblem').textContent='Este navegador no pudo compartir el archivo. Descargalo y adjuntalo desde tu teléfono.';
      }
    };
    foot.prepend(button);
  }
  if(!mobile())link.click();
}
async function beginExport(){
  const mode=outputMode;
  closeModal();
  if(!project.description.trim()||preparing||busy)return;
  stop();
  const job=movie;
  if(!await prepareTrack()||movie!==job)return;
  const report=makeReportData();
  const name=filename(),out=filmCanvas(),g=out.getContext('2d',{alpha:false});
  const controller=new AbortController(),signal=controller.signal;
  const pocketMode=mobile();
  let lock=null;
  busy=true;
  modal('Generando archivo','<canvas class="exportPoster" width="384" height="216" id="poster"></canvas><div class="labelrow"><strong id="percent" aria-live="polite">Preparando…</strong><span>1280 × 720</span></div><progress id="progress" max="1" value="0"></progress><p class="hint">Mantené esta pantalla abierta y visible hasta que termine.</p>',[['Cancelar','outline']],()=>{controller.abort();busy=false});
  const poster=$('poster').getContext('2d');let last=-1;
  try{
    if(pocketMode&&navigator.wakeLock){
      try{lock=await navigator.wakeLock.request('screen')}catch{}
    }
    if(signal.aborted)return;
    const renderJob=mode==='card'?createAlertFilm(report,job):job;
    const {blob,ext}=await exportVideo({canvas:out,duration:job.duration,fps:pocketMode?24:30,signal,narration:track,context:narrator.activeContext,
      draw:sec=>renderJob.render(g,sec),
      onProgress:v=>{
        if(signal.aborted)return;
        const value=Math.round(v*100);if(last===value)return;last=value;
        $('progress').value=v;$('percent').textContent='Procesando '+value+' %';poster.drawImage(out,0,0,384,216);
      }});
    if(signal.aborted)return;
    let deliver=blob,printFrame='';
    if(mode!=='sheet'){
      const scene=job.scenes.find(s=>s.id==='event')||job.scenes[0];
      renderJob.render(g,scene.start+Math.min(6,scene.duration)*.43);
      printFrame=out.toDataURL('image/jpeg',.9);
    }
    if(mode==='sheet'){
      $('percent').textContent='Integrando el video…';
      printFrame=alertSheet.frame(job);
      deliver=await alertSheet.build(report,blob,ext,printFrame,signal);
    }
    if(signal.aborted)return;
    busy=false;
    presentOutput({video:blob,deliver,ext,report,mode,name,poster:printFrame});
  }catch(err){
    if(signal.aborted)return;
    console.error(err);busy=false;
    modal('No se pudo generar el archivo','<p>Mantené la pantalla encendida y probá de nuevo en Chrome o Safari actualizado. Guardá el proyecto para abrirlo en otro equipo si el problema continúa.</p>',[['Cerrar','outline'],['Reintentar','dark',beginExport]]);
  }finally{
    if(lock)lock.release().catch(()=>{});
    out.width=out.height=1;
  }
}
$('makeReport').onclick=$('export').onclick=reviewOutput;
scriptUI();
const initial=new URLSearchParams(location.search);
if(initial.get('nuevo')==='1'||(pocket.matches&&!initial.has('ejemplo')))setProject();else startExample();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
})();

