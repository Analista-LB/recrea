(() => {
'use strict';
const W=1280, H=720, navy='#10243b';
const face = (size, weight=600) => weight+' '+size+'px "Segoe UI", system-ui, Arial, sans-serif';
window.filmCanvas = () => { const c=document.createElement('canvas'); c.width=W;c.height=H;return c };
const measure=filmCanvas().getContext('2d');
const font=face(32,600);
const clamp = n => Math.max(0,Math.min(1,n));
function wrap(text,maxWidth,f=font) {
  measure.font=f;
  const lines=[];let line='';
  function add(word) {
    if(!word)return;
    const tmp=(line?line+' ':'')+word;
    if(measure.measureText(tmp).width<=maxWidth){line=tmp;return}
    if(line)lines.push(line);
    line='';
    for(const ch of word){
      if(measure.measureText(line+ch).width>maxWidth){lines.push(line);line=''}
      line+=ch;
    }
  }
  text.trim().split(/\s+/).forEach(add);
  if(line)lines.push(line);
  return lines;
}
function paginate(txt,width,rows,f=font){
  const pages=[], lines=wrap(txt,width,f);
  for(let i=0;i<lines.length;i+=rows){
    const page=lines.slice(i,i+rows);
    if(rows===2 && page.length===2){
      const words=page[0].split(' ');
      let score=Infinity;
      const last=page[1];
      while(words.length){
        const a=words.join(' '), b=lines[i].slice(a.length).trimStart();
        const second=b?b+' '+last:last;
        const l=measure.measureText(a).width, r=measure.measureText(second).width;
        if(r>width)break;
        const cost=Math.abs(l-r)+(/\b(de|la|los|las|al|del|el|desde|un|una|para|con|por|su|y|a|en)$/i.test(a)?230:0);
        if(cost<score){page[0]=a;page[1]=second;score=cost}
        words.pop();
      }
    }
    pages.push(page);
  }
  return pages.length?pages:[[]];
}
function splitNotes(txt) {
  const list=txt.trim().split(/\n+/).map(l=>l.replace(/^\s*(?:[-•*]|\d+[.)\-])\s*/,'').trim()).filter(Boolean);
  const result=[];let group=[],used=0;
  list.forEach((li,i)=>{
    const sets=paginate(li,605,6,face(31));
    for(const lines of sets){
      const rows=lines.length;
      if(group.length && (rows+used>7 || group.length>=4)){
        result.push(group);group=[];used=0;
      }
      group.push({num:i+1,lines});used+=rows;
    }
  });
  if(group.length)result.push(group);
  return result;
}
function timePages(pages,minimum,pace){
  let d=0;
  return pages.map((content,i)=>{
    const words=(typeof content[0]==='object'? content.map(row=>row.lines.join(' ')):content).join(' ').trim();
    const start=d,n=words?words.split(/\s+/).length:0;
    const duration=Math.ceil(2*Math.max(minimum,1+Math.max(n/2.9,words.length/17))*pace)/2;
    d+=duration;
    return {start,end:d,duration,content,index:i};
  });
}
function panel(c,x,y,w,h,rad,col){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,rad);c.fill()}
function oval(c,x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function shape(c,path,fill,stroke,width=4) {
  const p=new Path2D(path);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
}
function text(c,str,x,y,f,col,maxWidth=1280,align='left') {
  c.font=f;c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(str,x,y,maxWidth);
}
function alertLabel(c,meta) {
  c.save();
  const w=313;
  panel(c,36,32,w,54,13,'#112338ee');
  c.translate(54,45);
  shape(c,'M12 2 Q15 -3 18 2 L30 24 Q32 28 27 28 L3 28 Q-2 28 0 24 Z','#ffc342');
  panel(c,13,7,4,11,2,navy);oval(c,15,22,2.1,2.1,navy);
  text(c,'ALERTA DE SEGURIDAD',43,15,face(20,700),'white',238);
  c.restore();
  if(meta){
    c.font=face(21,600);
    const mw=Math.min(808,c.measureText(meta).width+44);
    panel(c,1244-mw,32,mw,54,13,'#fdfefdf2');
    text(c,meta,1244-mw*.5,59,face(21),navy,mw-40,'center');
  }
}
function subtitle(c,lines) {
  if(!lines.length)return;
  const fade=c.createLinearGradient(0,515,0,H);
  fade.addColorStop(0,'#06152500');fade.addColorStop(.37,'#0615259c');fade.addColorStop(1,'#051123f7');
  c.fillStyle=fade;c.fillRect(0,515,W,205);
  c.shadowBlur=5;c.shadowColor='#0008';c.shadowOffsetY=1;
  lines.forEach((s,i)=>text(c,s,W/2,647+(i-(lines.length-1)/2)*43,font,'#fff',1160,'center'));
  c.shadowBlur=0;c.shadowColor='transparent';c.shadowOffsetY=0;
}
function medkit(c,move){
  c.save();
  c.rotate(-.125);
  panel(c,-134,-193,258,359,27,'#12304a');
  panel(c,-134,-202,258,355,25,'#325779');
  panel(c,-113,-180,216,309,11,'#c1d6de');
  panel(c,-113,-187,216,309,11,'#fffef9');
  panel(c,-70,-217,127,51,12,'#82a2b5');
  oval(c,-6,-211,28,27,'#89aabd');oval(c,-6,-216,12,11,'#274660');
  panel(c,-57,-190,102,9,5,'#537388');
  for(let i=0;i<3;i++){
    c.save();c.translate(-91,-125+i*70);
    panel(c,0,0,37,37,8,'#d5ece9');
    if(move>i*.12)shape(c,'M7 16 L15 25 L33 5',null,'#0c987f',7);
    panel(c,52,3,111,10,5,'#7597ae');panel(c,52,22,80,8,4,'#c1d2da');
    c.restore();
  }
  c.restore();
  c.save();c.translate(76,99-12*move);c.rotate(.065);
  panel(c,-51,-103,102,54,18,'#213c53');panel(c,-36,-89,72,40,10,'#ffdab4');
  panel(c,-111,-66,222,158,26,'#a23727');panel(c,-111,-70,197,155,24,'#e1472d');
  panel(c,-111,-70,193,144,23,'#fe6138');
  panel(c,-106,-56,182,5,2,'#ff9464');
  panel(c,-32,-36,34,80,4,'white');panel(c,-56,-13,82,34,4,'white');c.restore();
}
function shield(c,move){
  c.save();c.translate(17,-39);c.rotate(.08);
  shape(c,'M0 -195 Q80 -138 174 -135 L174 -40 Q172 115 0 201 Q-171 115 -174 -40 L-174 -135 Q-80 -138 0 -195','#0f4f54');
  shape(c,'M0 -201 Q80 -144 174 -141 L174 -46 Q172 109 0 195 Q-171 109 -174 -46 L-174 -141 Q-80 -144 0 -201','#fff');
  shape(c,'M0 -179 Q76 -129 155 -124 L155 -42 Q152 95 0 171 Q-149 95 -155 -42 L-155 -124 Q-76 -129 0 -179','#099b82');
  shape(c,'M0 -179 Q76 -129 155 -124 L155 -42 Q152 95 0 171 Z','#007763');
  c.save();c.scale(.94+.06*move,.94+.06*move);
  shape(c,'M-76 -21 L-19 35 L86 -71',null,'#fff',31);
  c.restore();c.restore();
  c.save();c.translate(-90,118);c.rotate(-.08);
  shape(c,'M-111 30 Q-108 -88 -9 -90 Q86 -85 89 28Z','#ee8924');
  shape(c,'M-111 27 Q-104 -84 -19 -87 Q46 -71 54 26Z','#ffb425');
  shape(c,'M-44 3 Q-35 -89 -9 -89 L13 -83 Q-5 -68 -10 4Z','#f39222');
  shape(c,'M-50 -5 Q-46 -95 -18 -95 L6 -93 Q-21 -83 -24 -4Z','#ffdb69');
  panel(c,-114,14,211,23,7,'#ffd358');panel(c,-145,31,249,17,7,'#ed8c1e');panel(c,-148,24,247,15,6,'#ffc332');
  c.restore();
}
function notes(c,scene,page,elapsed,thumbnail){
  const green=scene.id==='measures', a=green?'#007361':'#c44a1d',paper=green?'#edfaf5':'#fff7ed',wash=green?'#bbebde':'#ffdab4';
  c.save();c.lineJoin=c.lineCap='round';
  c.fillStyle=paper;c.fillRect(0,0,W,H);
  const cx=thumbnail?640:268, cy=thumbnail?376:385;
  c.save();c.translate(cx,cy);
  if(thumbnail)c.scale(1.32,1.32);
  const u=clamp(elapsed/.7);
  oval(c,0,0,257,257,wash);
  c.strokeStyle=green?'#bee8dd':'#ffe0c6';c.lineWidth=2;c.beginPath();c.arc(0,0,277,0,2*Math.PI);c.stroke();
  const move=thumbnail?1:1-(1-u)**3;
  oval(c,3,190,173,18,green?'#174f561f':'#8e46241f');
  for(let j=0;j<5;j++){
    const angle=j*1.52+.22+.05*elapsed;
    const x=Math.cos(angle)*239, y=Math.sin(angle)*239;
    if(j%2)oval(c,x,y,8,8,'#fff');
    else {panel(c,x-3,y-13,6,26,3,'#fff');panel(c,x-13,y-3,26,6,3,'#fff')}
  }
  c.translate(0,Math.sin(elapsed*1.7)*5+22*(1-move));c.scale(.94+.06*move,.94+.06*move);
  if(green)shield(c,move);else medkit(c,move);
  c.restore();
  if(!thumbnail){
    alertLabel(c,'');
    const count=scene.pages.length;
    if(count>1)text(c,(page.index+1)+' / '+count,1227,60,face(23),a,100,'right');
    const rows=page.content, total=rows.reduce((n,row)=>n+row.lines.length*40+34,0);
    let y=(770-total-101)/2;
    panel(c,568,y-10,66,8,4,a);
    text(c,scene.long,565,y+41,face(46,700),navy,680);
    y+=103;
    const lengths=rows.map(r=>Math.max(21,r.lines.join(' ').length));
    const at=elapsed/page.duration*lengths.reduce((x,y)=>x+y,0);
    let passed=0;
    rows.forEach((row,i)=>{
      const b=clamp((elapsed-i*.1)/.28);
      c.save();c.translate(14*(1-b),0);c.globalAlpha=.67+.33*b;
      const highlight = page.rowStarts ? elapsed>=page.rowStarts[i] && elapsed<(page.rowStarts[i+1]??Infinity) : at>=passed && at<passed+lengths[i];
      if(rows.length>1 && highlight){
        panel(c,550,y-21,711,row.lines.length*40+25,15,'#ffffffcd');
        panel(c,550,y-13,5,row.lines.length*40+9,3,a);
      }
      passed+=lengths[i];
      oval(c,590,y+14,21,21,a);text(c,String(row.num),590,y+14,face(22,700),'#fff',35,'center');
      row.lines.forEach((line,k)=>text(c,line,630,y+14+40*k,face(31),navy,606));
      c.restore();y+=row.lines.length*40+34;
    });
  }
  c.restore();
}
window.makeMovie = function(model) {
  const world=filmCanvas(),ctx=world.getContext('2d',{alpha:false});
  illustrate(ctx,model.setting,model.props,model.kind);
  const scenes=[];
  let duration=0;
  const date=model.date?model.date.split('-').reverse().join('/'):'';
  const meta=[model.area,model.classification,date,model.time?model.time+(model.approx?' aprox.':''):''].filter(Boolean).join('   ·   ');
  const pace=Number(model.pace)||1;
  for(const [id,name,long] of [['before','Actividad previa','Actividad previa'],['event','Incidente','Incidente'],['after','Consecuencia','Consecuencia'],['actions','Acciones','Acciones inmediatas'],['measures','Prevención','Medidas preventivas']]){
    const story=['before','event','after'].includes(id);
    if(id!=='event'&&!model[id].trim()&&!model.images?.[id])continue;
    const captions=story?paginate(model[id],1120,2):splitNotes(model[id]);
    if(!captions.length)continue;
    const pages=timePages(captions,story?4:4.5,pace);
    for(const page of pages)page.originalDuration=page.duration;
    const d=pages[pages.length-1].end;
    scenes.push({id,name,long:id==='measures'&&model.suggested?'Medidas sugeridas':long,story,pages,duration:d,start:duration,end:duration+d,order:scenes.length});
    duration+=d;
  }
  const locate=sec=>scenes.find(s=>sec<s.end)||scenes[scenes.length-1];
  function render(c,seconds,thumb=false){
    const scene=locate(seconds), d=scene.duration,local=Math.max(0,Math.min(d,seconds-scene.start)),t=local/d;
    const page=scene.pages.find(p=>local<p.end)||scene.pages[scene.pages.length-1];
    c.save();
    const photo=model.images?.[scene.id];
    if(photo){
      c.fillStyle=navy;c.fillRect(0,0,W,H);
      const z=Math.min(W/photo.width,H/photo.height);
      c.drawImage(photo,(W-photo.width*z)/2,(H-photo.height*z)/2,photo.width*z,photo.height*z);
    }else if(scene.story){
      c.save();
      let z=scene.id==='before'?1+.031*t:scene.id==='event'?1.031+.038*t:1.069-.035*t;
      if(thumb)z=scene.id==='before'?1.06:scene.id==='after'?1.36:1.19;
      if(model.kind==='vehicle'&&model.props.forklift){
        const u=clamp((t-.32)/.65),v=u*u*(3-2*u);
        const close=scene.id==='before'?0:scene.id==='after'?1-.52*t:v;
        z=1+close*.17;
        c.translate(868*(1-z),375*(1-z));
      }else c.translate(595*(1-z),(thumb?416:478)*(1-z));
      c.scale(z,z);
      c.drawImage(world,0,0);
      const motion=scene.id==='event'&&d>6 ? Math.min(1,local/6):t;
      drawActors(c,{kind:model.kind,stage:scene.id,t:motion,seconds:local,props:model.props});
      c.restore();
    }else notes(c,scene,page,local-page.start,thumb);
    if((photo||scene.story)&&!thumb){
      alertLabel(c,scene.order===0&&meta?meta:'Recreación ilustrativa');
      subtitle(c,page.content);
    }
    c.restore();
    return scene;
  }
  function retime(cues){
    duration=0;
    for(const scene of scenes){
      scene.start=duration;
      let sceneClock=0;
      for(const page of scene.pages){
        const cue=cues?.[scene.id]?.[page.index];
        page.start=sceneClock;
        const proposed=cue?.duration||0;
        page.duration=proposed>0 ? Math.ceil(30*proposed-1e-6)/30 : page.originalDuration;
        page.rowStarts=cue?.rows||null;
        sceneClock+=page.duration;
        page.end=sceneClock;
      }
      scene.duration=sceneClock;
      duration+=sceneClock;
      scene.end=duration;
    }
    duration=Math.round(duration*30)/30;
  }
  return {get duration(){return duration},scenes,render,locate,retime};
};
})();
