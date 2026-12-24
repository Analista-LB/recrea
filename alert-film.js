/* Standalone 16:9 safety bulletin. Time and narration belong to the original movie. */
(() => {
  'use strict';
  const W=1280,H=720,view={x:640,y:106,w:640,h:360};
  const C={red:'#b10931',darkRed:'#98102a',gold:'#ffcc08',line:'#efbe0c',
    ink:'#17283a',muted:'#526274',rule:'#dbe1e5',white:'#ffffff'};
  const font=(px,weight=500)=>weight+' '+px+'px "Segoe UI",system-ui,Arial,sans-serif';
  const clean=x=>String(x??'').trim(), missing='Sin informar';
  const clamp=x=>Math.max(0,Math.min(x,1));
  function surface(){
    const node=document.createElement('canvas');
    node.width=W;node.height=H;
    return node;
  }
  function box(g,x,y,w,h,color){
    g.fillStyle=color;
    g.fillRect(x,y,w,h);
  }
  function print(g,value,x,y,width,px,weight,color=C.ink,anchor='left'){
    g.font=font(px,weight);
    g.textBaseline='middle';g.textAlign=anchor;g.fillStyle=color;
    g.fillText(value,x,y,width);
  }
  function shape(g,svg,color,stroke=0){
    const p=new Path2D(svg);
    if(stroke){
      g.lineWidth=stroke;g.lineJoin=g.lineCap='round';g.strokeStyle=color;g.stroke(p);
    } else { g.fillStyle=color;g.fill(p); }
  }
  const icon={
    area:'M12 22S4 14 4 9a8 8 0 1 1 16 0C20 14 12 22 12 22ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    date:'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5ZM7 2V8M17 2V8M3 11H21M8 15H9M14 15H15',
    time:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM12 6V12L16 15'
  };
  function drawIcon(g,key,x,y,sz){
    g.save();g.translate(x,y);g.scale(sz/24,sz/24);shape(g,icon[key],C.red,2);g.restore();
  }
  // Break at spaces first. A long identifier without spaces continues on the next line.
  function wrap(g,value,width,px,weight=500){
    g.font=font(px,weight);
    const fit=s=>g.measureText(s).width<=width-1;
    const lines=[];
    for(const para of value.split(/[\r\n]+/)){
      let line='';
      for(const word of para.trim().split(/\s+/)){
        if(!word) continue;
        const joined=line?line+' '+word:word;
        if (fit(joined)) {line=joined;continue}
        if(line) lines.push(line);
        line='';
        if(fit(word)){line=word;continue}
        for(const ch of word){
          if(line&&!fit(line+ch)){lines.push(line);line=''}
          line+=ch;
        }
      }
      if(line)lines.push(line);
    }
    return lines;
  }
  function fitLines(g,value,width,height,max,min,weight){
    for(let px=max;px>=min;px--){
      const lines=wrap(g,value,width,px,weight),step=Math.ceil(px*1.2);
      if(lines.length*step<=height||px===min)return {lines,px,step};
    }
  }
  function stacked(g,data,x,y,width,weight,color,anchor){
    data.lines.forEach((line,i)=>print(g,line,x,y+(i+.5)*data.step,width,data.px,weight,color,anchor));
  }
  function masthead(g){
    box(g,0,0,W,64,C.gold);
    shape(g,'M836 0H1280V64H800Z',C.red);
    shape(g,'M819 0H826L790 64H783Z',C.darkRed);
    g.save();g.translate(22,11);
    shape(g,'M19 4Q23 -3 27 4L46 37Q48 42 43 42H3Q-2 42 1 37Z',C.darkRed);
    shape(g,'M20 14Q23 12 26 14L25 29H21ZM26 35A3 3 0 1 1 20 35A3 3 0 1 1 26 35Z',C.gold);
    g.restore();
    print(g,'ALERTA DE SEGURIDAD',84,32,690,35,800,C.darkRed);
    print(g,'¡SEGURIDAD PRIMERO!',1052,32,411,26,800,C.white,'center');
    for(const [x,width] of [[0,223],[226,411],[640,640]])box(g,x,67,width,39,C.gold);
    print(g,'CLASIFICACIÓN',111,86,209,18,750,C.ink,'center');
    print(g,'DESCRIPCIÓN DEL EVENTO',244,86,294,18,750);
    shape(g,'M661 78L675 86L661 94Z',C.darkRed);
    print(g,'SIMULACIÓN',686,86,210,19,750);
    box(g,0,106,4,360,C.line);box(g,223,106,3,360,C.line);box(g,637,106,3,360,C.line);
    box(g,0,466,W,4,C.line);
    box(g,0,470,638,42,C.red);box(g,641,470,639,42,C.red);
    box(g,0,512,4,208,C.red);box(g,638,512,3,208,C.rule);box(g,1276,512,4,208,C.red);
    box(g,0,716,W,4,C.red);
  }
  function metadata(g,r){
    const group=clean(r.classification), label=group||missing;
    const m=fitLines(g,label,191,72,group?30:21,15,750);
    stacked(g,m,113,145-m.step*m.lines.length/2,191,750,group?C.red:C.muted,'center');
    box(g,0,184,223,38,C.gold);
    print(g,'¿DÓNDE Y CUÁNDO?',111,203,203,16,750,C.ink,'center');
    const fields=[['area','ÁREA'],['date','FECHA'],['time','HORA']];
    const rows=fields.map(([key,name])=>{
      const value=clean(r[key]);
      const fitted=fitLines(g,value||missing,191,key==='area'?92:51,21,15,650);
      return {key,name,value,fitted,h:fitted.lines.length*fitted.step+23};
    });
    const gap=(244-rows.reduce((a,v)=>a+v.h,0))/3;
    let y=222;
    for(const row of rows){
      if(y>222)box(g,18,Math.round(y),190,1,C.rule);
      const start=y+gap/2;
      drawIcon(g,row.key,19,start,19);
      print(g,row.name,47,start+10,151,15,750,C.muted);
      stacked(g,row.fitted,19,start+23,191,650,row.value?C.ink:C.muted,'left');
      y+=row.h+gap;
    }
  }
  function storyLayout(g,r){
    const body=clean(r.description),name=clean(r.title);
    const key=s=>s.replace(/[.!?]+$/,'').toLocaleLowerCase('es');
    const title=key(name)===key(body)?'':name;
    const width=373,full=332;
    const head=fitLines(g,title,width,116,26,18,750);
    const plainTitle=(head.lines.length*head.step>116);
    const heading=plainTitle?0:head.lines.length*head.step;
    const text=(plainTitle?title+'\n':'')+(body||missing);
    const room=full-(heading?heading+12:0);
    const fit=fitLines(g,text,width,room,23,19,500);
    const maxLines=Math.max(1,Math.floor(room/fit.step));
    const pages=[];
    for(let i=0;i<fit.lines.length;i+=maxLines){
      pages.push({...fit,lines:fit.lines.slice(i,i+maxLines)});
    }
    return {pages,draw(g,i){
      if(heading)stacked(g,head,244,119,width,750,C.ink,'left');
      const y=119+(heading?heading+12:0);
      stacked(g,pages[i],244,y,width,500,body?C.ink:C.muted,'left');
      count(g,i,pages.length,620,86,C.ink);
    }};
  }
  function count(g,i,n,x,y,color){
    if(n>1) print(g,(i+1)+' / '+n,x,y,86,17,700,color,'right');
  }
  function listLayout(g,value,x,title){
    const body=clean(value);
    const raw=body.split(/[\r\n]+/).map(t=>t.trim()).filter(Boolean);
    const entries=raw.map(s=>s.replace(/^(?:[-•*]\s*|\d+[.)\-]\s+)(?=\S)/,''));
    const gutter=entries.length>99?54:40;
    const width=598-gutter,height=184;
    function layout(px){
      const step=Math.ceil(px*1.19),gap=px>=20?8:6;
      const cap=Math.max(1,Math.floor(height/step));
      const pages=[];
      let page=[],used=0;
      function finish(){
        if(page.length)pages.push({rows:page,px,step,gap,height:used});
        page=[];used=0;
      }
      entries.forEach((s,n)=>{
        const lines=wrap(g,s,width,px,500);
        // Keep an item on one page when possible. Longer entries keep the
        // same item number as they continue, including inside one long word.
        if(page.length&&used+gap+lines.length*step>height)finish();
        for(let offset=0;offset<lines.length;offset+=cap){
          if(offset)finish();
          const part=lines.slice(offset,offset+cap);
          page.push({number:n+1,offset,lines:part,total:lines.length});
          used+=part.length*step+(page.length===1?0:gap);
        }
      });
      finish();return pages;
    }
    let pages;
    for(let px=23;px>=18;px--){
      pages=layout(px);
      if(pages.length<2)break;
    }
    if(pages.length>1){
      for(let px=21;px>18;px--){
        const candidate=layout(px);
        if(candidate.length===pages.length){pages=candidate;break}
      }
    }
    if(!pages.length)pages=[{rows:[]}];
    return {pages,draw(g,i){
      print(g,title,x+20,491,523,20,750,C.white);
      count(g,i,pages.length,x+619,491,C.white);
      if(!entries.length){print(g,missing,x+20,545,580,21,550,C.muted);return}
      const p=pages[i];
      let y=524+Math.min(8,Math.max(0,height-p.height)/4);
      p.rows.forEach(row=>{
        const cy=y+p.step/2,cx=x+19+(gutter-11)/2;
        const radius=Math.min(15,p.px*.68);
        g.fillStyle=C.red;g.beginPath();g.roundRect(cx-(gutter-11)/2,cy-radius,gutter-11,2*radius,radius);g.fill();
        print(g,String(row.number),cx,cy,gutter-15,Math.min(18,p.px),750,C.white,'center');
        stacked(g,{...p,lines:row.lines},x+19+gutter,y,width,500,C.ink,'left');
        y+=row.lines.length*p.step+p.gap;
      });
    }};
  }
  // Use narration cues when present. With a plain movie or silent preview
  // the page durations follow the distribution of text across the section.
  function pageIndex(section,seconds,movie,id){
    const pages=section.pages;
    if(pages.length===1)return 0;
    const scenes=movie.scenes||[];
    const scene=scenes.find(s=>s.id===id);
    const duration=movie.duration||1;
    let start=scene?.start||0;
    let end=scene?.end||duration;
    if(id==='description')end=scenes.find(s=>s.id==='actions'||s.id==='measures')?.start||duration;
    if (seconds<=start)return 0;
    if (seconds>=end)return pages.length-1;
    if(scene?.pages?.length&&pages[0].rows){
      const points=new Map();
      for(const p of scene.pages){
        if(!p.rowStarts)continue;
        p.content.forEach((entry,j)=>{
          if(entry.num&&!points.has(entry.num)&&Number.isFinite(p.rowStarts[j]))
            points.set(entry.num,start+p.start+p.rowStarts[j]);
        });
      }
      if(points.size){
        let active=0,usable=true;
        for(let i=1;i<pages.length;i++){
          const row=pages[i].rows[0];
          if(!points.has(row.number)){usable=false;break}
          const when=points.get(row.number),until=points.get(row.number+1)??end;
          if(seconds>=when+(until-when)*row.offset/row.total)active=i;
        }
        if(usable)return active;
      }
    }
    const weights=pages.map(p=>p.lines?.length||p.height||1);
    let t=clamp((seconds-start)/(end-start))*weights.reduce((a,b)=>a+b,0);
    for(let i=0;i<weights.length;i++){
      t-=weights[i];
      if(t<0)return i;
    }
    return pages.length-1;
  }
  window.createAlertFilm=function createAlertFilm(report,movie){
    const r=report||{};
    const film=surface(),frame=film.getContext('2d',{alpha:false});
    const sheet=surface(),paper=sheet.getContext('2d',{alpha:false});
    const copy=storyLayout(paper,r);
    const actions=listLayout(paper,r.actions,0,'ACCIONES INMEDIATAS');
    const measures=listLayout(paper,r.measures,640,r.suggested?'MEDIDAS PREVENTIVAS SUGERIDAS':'MEDIDAS PREVENTIVAS');
    const sections=[copy,actions,measures],keys=['description','actions','measures'];
    let painted='';
    function render(ctx,seconds){
      const elapsed=Math.max(0,Number(seconds)||0);
      const shown=sections.map((section,i)=>pageIndex(section,elapsed,movie,keys[i]));
      const key=shown.join('-');
      if(key!==painted){
        box(paper,0,0,W,H,C.white);
        masthead(paper);
        metadata(paper,r);
        sections.forEach((entry,j)=>entry.draw(paper,shown[j]));
        painted=key;
      }
      const scene=movie.render(frame,elapsed);
      ctx.save();
      ctx.drawImage(sheet,0,0);
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(film,view.x,view.y,view.w,view.h);
      if(scene?.name){
        const index=movie.scenes?.indexOf(scene)??-1;
        const step=index>=0?String(index+1).padStart(2,'0')+'   /   '+String(movie.scenes.length).padStart(2,'0')+'     ':'';
        print(ctx,step+scene.name,1261,86,353,17,650,C.ink,'right');
      }
      const p=clamp(elapsed/(movie.duration||1));
      if(p)box(ctx,view.x,466,view.w*p,4,C.red);
      ctx.restore();
      return scene;
    }
    return {render};
  };
})();
