/* Ilustraciones articuladas. Cada cuadro se calcula desde el tiempo absoluto,
   para que el desplazamiento sobre la línea de tiempo coincida con el video. */
(() => {
  'use strict';
  const P = Math.PI, {sin, cos, atan2, hypot, abs, min, max, sqrt} = Math;
  const floor = 562, navy = '#132D49', dark = '#10243A', steel = '#54738B',
    pale = '#CAE0E9', silver = '#E6F1ED', orange = '#F8821B', amber = '#FFBF18';
  const clamp = a => min(1,max(0,a)), norm=(t,a,b)=>clamp((t-a)/(b-a)), lerp=(a,b,t)=>a+(b-a)*t;
  function ease(t,a=0,b=1){const z=norm(t,a,b);return z*z*(3-2*z)}
  function frame(t,keys) {
    for(let i=1;i<keys.length;i++) {
      const k=keys[i-1], j=keys[i];
      if(t<=j[0]) {
        const z=norm(t,k[0],j[0]);
        return k.slice(1).map((a,n)=>lerp(a,j[n+1],z));
      }
    }
    return keys[keys.length-1].slice(1);
  }
  function point(x,y,a,u,v) { return [x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)] }
  function blend(a,b,t) { return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)] }
  function joint(a,b,u,v,side=1) {
    const dx=b[0]-a[0],dy=b[1]-a[1],d=max(.01,hypot(dx,dy));
    const h=max(0,min(d,(u*u-v*v+d*d)/(2*d))), q=side*sqrt(max(0,u*u-h*h));
    return [a[0]+(dx*h-dy*q)/d,a[1]+(dy*h+dx*q)/d];
  }
  const paths = new Map();
  let c;
  function group(x,y,r,draw,sx=1,sy=sx){
    c.save();c.translate(x,y);if(r)c.rotate(r);if(sx!==1||sy!==1)c.scale(sx,sy);draw();c.restore();
  }
  function fade(opacity,draw){if(opacity<=0)return;c.save();c.globalAlpha*=min(1,opacity);draw();c.restore()}
  function paint(fill,stroke,w=1,p){
    if(fill){c.fillStyle=fill;p?c.fill(p):c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;p?c.stroke(p):c.stroke()}
  }
  function path(d,f,s,w){
    let p=paths.get(d);if(!p){p=new Path2D(d);paths.set(d,p)}
    paint(f,s,w,p);
  }
  function line(s,w,...a){c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);paint(null,s,w)}
  function poly(f,...a){c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();paint(f)}
  function rect(x,y,w,h,f,r=0,s,u=1){c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);paint(f,s,u)}
  function oval(x,y,a,b,f,s,w){c.beginPath();c.ellipse(x,y,a,b,0,0,2*P);paint(f,s,w)}
  function grad(x,y,u,v,a,b){const g=c.createLinearGradient(x,y,u,v);g.addColorStop(0,a);g.addColorStop(1,b);return g}
  function shadow(x,y,w,h,alpha=.2){
    group(x,y,0,()=>{
      const g=c.createRadialGradient(0,0,0,0,0,1); g.addColorStop(0,'rgba(15,38,64,'+alpha+')');g.addColorStop(.65,'rgba(15,38,64,'+alpha*.58+')');g.addColorStop(1,'rgba(15,38,64,0)');
      oval(0,0,1,1,g);
    },w,h)
  }
  function limb(a,b,draw){
    group(a[0],a[1],atan2(a[0]-b[0],b[1]-a[1]),draw,1,hypot(b[1]-a[1],b[0]-a[0])/80)
  }

  // Perfil, casco de obra y visera
  function head(x,y,angle,blink,react) {
    group(x,y,angle,()=>{
      path('M-27 -12 Q-28 -36 2 -36 Q28 -35 28 -7 L27 2 L33 12 Q34 15 28 15 L26 27 Q25 34 18 34 L6 33 Q-10 31 -20 16 Z',grad(0,-8,12,34,'#DE8855','#F6B37D'),'#94472E',1.3);
      path('M-23 3 L-8 3 Q-3 27 13 30 L24 30 Q24 36 9 33 L-14 22Z','#D97D50');
      path('M-26 12 Q-36 -14 -21 -26 Q-5 -36 19 -22 L26 -13 L17 -8 Q6 -9 2 -1 L0 9 L-6 9 L-13 12 L-16 23 L-25 20Z','#243247',dark,1.5);
      path('M-26 4 Q-25 17 -13 19 L-16 24 L-25 21Z','#14243A');
      path('M-4 6 C-8 -4 -19 -1 -14 10 Q-10 18 -5 15 L-3 13','#EFA374','#A4573C',1.2);
      path('M-11 7 Q-11 3 -8 6 L-7 10',null,'#BA6647',1.5);
      path('M27 14 L23 14 Q24 18 28 16Z','#C06A45');
      line('#923E34',1.55,19,23-react*2,25,22+react);
      if(react>.5)oval(23,23,3,2.2,'#6E3934');
      line('#333247',3,13,-1+react*2,22,-2-react);
      if(blink)line('#26364C',1.8,16,6,22,5);else oval(20,5,1.9,2.7,'#1D273B');
      path('M-26 -7 L-26 -12 L32 -16 L28 -7 L11 -3 L3 0Z','rgba(84,44,18,.23)');
      path('M-35 -12 Q-35 -45 -7 -48 L6 -48 Q30 -46 31 -16 L29 -11 L-35 -6Z',grad(-12,-49,-1,-6,'#FFE467','#F9AC00'),'#B76C0A',1.8);
      path('M-34 -11 Q-34 -39 -12 -45 Q-24 -34 -22 -15 L-7 -14 L-7 -8Z','#F69C0D');
      path('M-8 -43 Q14 -52 24 -28 Q8 -39 -8 -32Z','#FFE66E');
      path('M-23 -22 Q-22 -43 -6 -49 Q-3 -51 3 -50 L6 -47 Q-10 -47 -15 -24Z','#FFCD28','#DC8B00',1.4);
      path('M-18 -29 Q-13 -44 -3 -47',null,'#FFE97F',2.3);
      rect(-31,-22,13,9,'#D88306',2);
      rect(-28,-21,10,5,'#FFCA21',1);
      path('M-37 -13 L32 -18 L48 -12 Q50 -9 42 -8 L-34 -5 Q-39 -6 -37 -13Z','#FFCB1C','#BB7308',1.6);
      line('#FFF084',1.7,-19,-13,30,-16,41,-12);
      line('#955509',1.8,-34,-5,42,-8);
    })
  }
  function trunk(x,y,a,lean,blink,react,lookBack=false){
    group(x,y,a,()=>{
      path('M-32 -7 Q-33 -52 -39 -87 Q-39 -109 -20 -118 L3 -124 L21 -114 L32 -99 L33 -37 L30 -7Z',navy,dark,2);
      path('M-11 -142 L16 -136 L14 -117 L24 -110 L0 -94 L-20 -113 L-12 -120Z','#E79563','#985438',1);
      path('M-10 -133 L17 -117 L8 -108 L-13 -121Z','#B85E42');
      if(lookBack)group(1,-143,0,()=>head(0,0,lean,blink,react),-1,1);
      else head(7,-143,lean,blink,react);
      path('M-23 -112 L-16 -124 L14 -113 L15 -104 L24 -110 L28 -93 L0 -87Z','#243F5A',dark,1.5);
      path('M-25 -114 L-12 -117 L13 -106 L25 -96 L24 -110 Q34 -102 36 -71 L31 -40 L35 -9 L32 -4 L-35 -4 L-39 -12 L-36 -40 L-43 -90 Q-43 -105 -25 -114Z',grad(35,-83,-35,-49,'#FF9824','#F36117'),'#A34724',1.8);
      path('M-36 -96 Q-41 -58 -17 -54 L-4 -55 L-18 -16 L-38 -13 L-35 -43Z','#D94813');
      path('M-34 -57 L-19 -112 L-8 -116 L-21 -56Z','#EBEFDE');
      path('M-7 -116 L7 -109 Q24 -85 16 -57 L3 -56 Q10 -83 -7 -116Z','#F4F6E5');
      path('M25 -100 Q28 -83 25 -65 L29 -20',null,'#B54219',3);
      path('M27 -97 L32 -87 L34 -68 L31 -58 L29 -66Z','#FFE886');
      path('M-38 -53 Q-4 -48 33 -54 L33 -42 Q7 -37 -37 -41Z',silver);
      path('M-38 -36 Q-1 -31 32 -36 L34 -25 Q1 -19 -38 -24Z','#F4F6E5');
      path('M-38 -53 L-22 -52 L-21 -40 L-38 -41Z M-38 -36 L-21 -34 L-23 -23 L-38 -24Z','#B7C9C3');
      path('M-39 -13 Q0 -8 34 -14 L34 -5 L-35 -3Z','#BE4518');
      path('M-34 -7 L33 -9 L32 4 L-33 5Z',dark);
      rect(11,-9,15,12,'#829BA6',2,dark,1.8);
      rect(15,-6,9,6,navy,1.3);
      rect(-27,-8,7,14,'#345573',1);
      rect(-12,-8,7,14,'#345573',1);
    })
  }
  function boot(p,r,far){
    group(p[0],p[1],r,()=>{
      path('M-15 -16 L12 -17 L19 -4 L35 2 Q40 4 39 12 L34 16 L-16 17 L-19 9Z',far?'#16293F':'#26394C',dark,2);
      path('M-14 -12 L7 -14 L10 -2 L1 3 L-13 4Z',far?'#2B4050':'#526476');
      path('M19 -3 L35 2 Q40 4 38 10 L24 10Z','#364554');
      line('#0B1C31',6,-16,14,0,14,3,12,12,12,16,14,35,14,38,12);
      line('#BA854A',2,-15,9,33,9);
      line('#CCAD7C',1.8,7,-10,15,-12);line('#CCAD7C',1.8,10,-6,17,-8);line('#CCAD7C',1.8,13,-2,21,-4);
    });
  }
  function leg(hip,ankle,angle,far,side=-1){
    const k=joint(hip,ankle,81,81,side);
    const deep=far?'#102740':'#1E3D5D',mid=far?'#1F3D58':'#345878',light=far?'#25455F':'#416988';
    boot(ankle,angle,far);
    limb(k,ankle,()=>{
      path('M-17 -5 Q-23 13 -16 31 L-15 58 L-18 64 L-13 70 L14 70 L17 62 L14 50 L18 9 L16 -5Z',deep,dark,1.7);
      path('M-3 4 L17 5 L12 23 L11 47 L17 63 L3 62 L3 29 L-7 20 L7 21Z',mid);
      path('M-16 47 L14 47 L15 54 L-15 55Z',far?'#91ACB7':'#C8DADC');
      path('M-9 64 L6 61 L14 66Z',navy);
    });
    limb(hip,k,()=>{
      path('M-22 -6 L19 -10 Q27 6 22 32 L18 58 Q25 72 17 89 L-13 91 L-21 76 L-20 55 Q-32 19 -22 -6Z',deep,dark,1.7);
      path('M-9 -6 L20 -8 L21 24 L16 58 L21 72 L15 83 L6 77 L-5 75 L7 65 L1 60Z',mid);
      path('M1 60 L18 58 L13 64Z M-8 83 L16 80 L10 86Z',light);
      if(!far){
        path('M-21 22 L6 23 L5 51 L-4 56 L-22 51Z','#274866',dark,1.6);
        path('M-22 21 L7 21 L7 29 L-6 34 L-22 30Z',light,navy,1.4);
        oval(-6,29,1.7,1.7,'#7491A3');
        line('#557892',1,-18,34,-18,48,-9,51);
      }
    });
    return k;
  }
  function glove(hand,r,far){
    group(hand[0],hand[1],r,()=>{
      const base=far?'#B87C3B':'#ECA64C',light=far?'#DC9645':'#FFC968';
      path('M-18 -9 L-5 -10 L3 -16 Q10 -19 9 -13 L6 -9 L15 -9 Q22 -7 19 -3 L17 5 Q14 11 8 11 L-9 10 L-18 8Z',base,'#6A482F',1.6);
      path('M-9 -7 L2 -15 L6 -16 L3 -10 L-1 -6 L12 -7 L17 -4 L13 1 L-6 2Z',light);
      line('#9E662F',1.2,9,-3,18,-3);line('#9E662F',1.2,8,2,18,2);line('#9E662F',1.2,7,6,15,6);
      rect(-19,-10,8,20,far?'#80512B':'#BD7632',2);
      line('#ECBE71',2,-14,-7,-14,7);
    });
  }
  function arm(shoulder,hand,far,side=1,orientation){
    const k=joint(shoulder,hand,63,69,side);
    const n=far?'#15314B':'#254B6D',b=far?'#284362':'#3D678D';
    limb(shoulder,k,()=>{
      path('M-22 13 Q-24 -18 -5 -23 Q14 -27 21 -8 L20 24 L16 48 L19 74 Q6 97 -12 89 L-20 73 L-17 61Z',n,dark,1.6);
      path('M-17 -1 C-14 -21 8 -25 17 -9 L18 19 L4 42 L-9 34 L-16 25Z',b);
      path('M-17 -1 Q-9 -22 9 -16',null,far?'#335879':'#6187A7',2.6);
      path('M-20 30 Q-1 40 19 30 L18 42 Q0 51 -19 42Z',far?'#B35722':'#F07B27');
      path('M-20 33 Q0 43 19 33 L19 39 Q0 48 -19 39Z',far?'#9DB8C7':'#E0EBE7');
      path('M-11 49 L11 53 L-4 57 L12 62 L-8 63Z',navy);
    });
    limb(k,hand,()=>{
      path('M-17 -2 Q-14 -15 2 -16 Q17 -11 17 3 L14 44 L12 65 L-12 65 L-14 49 L-18 40Z',n,dark,1.4);
      path('M-7 7 Q-3 -11 10 -7 L16 0 L12 38 L4 48 L5 30Z',b);
      path('M-13 44 L3 39 L-5 48 L11 46 L-14 52Z',navy);
      rect(-14,53,28,12,far?'#132437':'#182F48',2);
    });
    glove(hand,orientation==null?atan2(hand[1]-k[1],hand[0]-k[0]):orientation,far);
    return k;
  }

  // Carga y elementos que intervienen en las distintas escenas.
  function crate() {
    path('M-57 -22 L-34 -31 L57 -31 L57 18 L35 30 L-55 30Z','#0B3B79','#0A376D',2);
    path('M-55 -21 L34 -21 L34 29 L-55 29Z',grad(-1,-21,1,29,'#3489DD','#1759AA'));
    path('M35 -22 L57 -30 L57 17 L35 30Z','#174E98');
    path('M-57 -22 L-34 -31 L57 -31 L35 -22Z','#77C7FF');
    path('M-44 -24 L-32 -29 L45 -29 L34 -24Z','#103F79');
    rect(-26,-12,31,7,'#092F67',3.4,'#6DAAF2',1.2);
    for(let x=-50;x<=25;x+=10) {
      rect(x,3,6.5,18,'#103C7D',1.3);
      line('#458ED7',1,x+1,20,x+6,20);
    }
    for(let x=39;x<=52;x+=6)rect(x,-11-(x-39)/2,3,30,'#103467',1);
    rect(-58,-23,93,8,'#308CEB',1.4,'#0B3F80',1.1);
    line('#8DCEFF',2,-56,-22,34,-22,56,-30);
    path('M35 -20 L58 -30 L58 -23 L35 -15Z','#185FAC');
    line('#175098',3.5,-54,-1,33,-1,55,-12);
    line('#3B8BDD',2,-54,1,33,1,55,-10);
    line('#5EACF0',2,-52,-14,-52,-3,-35,-3,-35,-14);
    line('#5EACF0',2,14,-14,14,-3,30,-3,30,-14);
    line('#083A7C',4.5,-54,27,34,27,55,17);
    line('#5FAEED',1.6,-55,23,33,23,55,13);
  }
  function box() {
    path('M-57 -20 L-32 -31 L57 -31 L57 18 L33 30 L-57 30Z','#A95D2F','#874521',2);
    path('M-57 -20 L-32 -31 L57 -31 L33 -20Z','#FAD692');
    rect(-57,-20,90,50,grad(0,-17,0,30,'#EFB066','#D48B44'));
    rect(-20,-20,15,50,'#F8C780');
    path('M-20 -20 L5 -31 L20 -31 L-5 -20Z','#FFE2A8');
    rect(6,5,21,16,'#F9EACC',2);
    for(let x=9;x<=23;x+=3)rect(x,9,1.7,8,'#8A6A4A');
    line('#A36332',1.2,-56,28,32,28,54,18);
  }
  function cargo(x,y,r,plastic,s=1){group(x,y,r,plastic?crate:box,s)}
  function wetGround(u) {
    group(646,559,0,()=>{
      path('M-100 0 C-92 -8 -53 -6 -38 -12 C-17 -21 21 -13 58 -13 C84 -13 114 -6 96 -2 C71 2 120 13 54 13 C32 13 6 18 -17 13 C-44 8 -104 14 -100 0Z','#6BC2DEF2','#4BACC6',1.6);
      path('M-66 0 Q-45 -6 -6 -6 Q-30 -3 -42 0Z M32 8 Q78 1 78 6 L63 8Z M58 -9 L89 -7 L85 -4 L47 -7Z','#DAF9FF');
      oval(118,1,9,3,'#71BFD9');oval(-78,14,12,2,'#8AD0E7');
      const z=norm(u,.07,.35);
      if(z>0&&z<1)for(let i=1;i<=8;i++){
        const side=i%2?1:-1;
        oval(side*(6+(45+i*7)*z),-(28+i*6)*4*z*(1-z),4,6,'#7BC9ED','#48A9D6',1.1);
      }
    })
  }
  function stripe(x,y,w,h) {
    rect(x,y,w,h,amber,1);
    for(let i=0;i<=w-18;i+=22)poly(dark,x+i,y+h,x+i+7,y,x+i+18,y,x+i+11,y+h);
  }
  function floorCable(u) {
    const lift=sin(P*norm(u,.07,.37));
    group(680,551-4*lift,0,()=>{
      const linePath='M50 -41 C42 -16 19 -27 8 -12 C-14 18 41 31 96 15 C145 1 157 -25 124 -26 C88 -27 69 1 126 2 Q156 3 189 -14';
      group(0,6,0,()=>path(linePath,null,'#19304B47',13));
      path(linePath,null,'#132E47',12);
      path(linePath,null,'#F16A20',6);
      group(194,-16,-.44,()=>{
        rect(-9,-6,15,12,navy,2);
        rect(2,-10,23,20,dark,4);
        rect(9,-10,13,20,steel,2);
        rect(24,-11,7,22,navy,1);
        for(const h of [-6,5])rect(31,h-2,13,4,'#E6EBED',1,navy,1.5);
      });
      group(53,-48,.3,()=>{
        rect(-7,-6,14,18,dark,3);
        rect(-12,-15,24,19,navy,4);
        rect(-11,-12,22,8,steel,1);
      })
    })
  }
  function ladder(){
    shadow(634,560,117,10);
    group(550,560,0,()=>{
      for(let i of [0,126]){
        line(navy,16,i,0,i+100,-448);line('#7D9DB2',12,i,-2,i+100,-446);line('#D5E8F2',4,i-4,-2,i+96,-446);
        rect(i-13,-20,27,20,navy,4);rect(i+88,-456,24,19,orange,4,navy,1.5);
      }
      for(let h=42;h<=425;h+=42){
        const x=h*.223;
        line(navy,13,x,-h,x+126,-h);
        line('#7895A7',9,x,-h,x+126,-h);line('#E2F1EF',3,x,-h-3,x+126,-h-3);
        oval(x,-h,3,3,navy);oval(x+126,-h,3,3,navy);
      }
    })
  }
  function wheel(x,y,r){
    oval(x,y,r,r,'#172738',dark,2);
    oval(x,y,r*.78,r*.78,'#253F51','#476074',2);
    oval(x,y,r*.59,r*.59,'#B4C9D2',dark,2);
    oval(x,y,r*.39,r*.39,'#7894A5','#E2EFF3',2);
    oval(x,y,r*.16,r*.16,'#1A354A');
    for(let i=0;i<5;i++)oval(x+cos(i*2*P/5)*r*.28,y+sin(i*2*P/5)*r*.28,2.2,2.2,navy);
  }
  function liftTruck(x){
    group(x,560,0,()=>{
      shadow(88,0,260,20,.34);
      path('M48 -136 L69 -286 L83 -297 L227 -297 L238 -289 L244 -125Z','rgba(136,202,229,.35)',navy,11);
      path('M72 -291 L91 -291 L74 -140 L55 -140Z M189 -290 L228 -290 L223 -276 L89 -153Z','#F5FDFF55');
      rect(66,-307,176,19,navy,6);
      rect(201,-327,25,19,'#FF7930',5,navy,3);
      rect(206,-322,8,12,'#FFD677',2);
      rect(147,-165,81,18,navy,8);
      rect(202,-224,25,69,navy,9);
      rect(156,-147,56,29,steel);
      line(navy,8,74,-132,106,-190);line(navy,9,83,-202,126,-176);
      path('M-21 -153 L67 -153 L86 -124 L213 -124 L225 -153 L261 -153 Q290 -152 290 -127 L290 -67 L256 -27 L-15 -28Z',grad(236,-148,251,-25,'#FFCF34','#E99712'),navy,4);
      path('M-11 -88 L36 -84 L78 -50 L277 -51 L261 -23 L-16 -23Z','#A46120');
      rect(109,-111,72,41,'#DF8B16',7);
      for(let i=0;i<3;i++)rect(118,-102+10*i,54,4,'#804815',2);
      rect(267,-128,24,12,'#E95339',3);
      stripe(215,-97,67,17);
      rect(-22,-312,31,277,navy,2);rect(-13,-305,8,256,'#7191A3');
      rect(21,-284,17,185,steel,3,navy,3);
      rect(-38,-184,24,156,'#233F5B',2,navy,2);
      stripe(-38,-178,21,132);
      path('M-141 -30 L-112 -40 L-23 -40 L-23 -26 L-143 -26Z',steel,navy,3);
      wheel(48,-54,54);wheel(239,-42,42);
    })
  }
  function bench(kind,u,v) {
    shadow(806,559,190,12,.24);
    for(let i of [690,916]) {
      rect(i,385,22,172,steel,2,navy,2);
      rect(i+3,390,5,162,'#91ABB6');rect(i-5,551,34,10,navy,2);
    }
    rect(707,515,209,16,steel,1,navy,1.7);
    rect(659,372,313,22,'#48697E',4,navy,2);
    rect(661,374,308,6,'#BBD6E4',2);
    if(kind==='pinch'){
      rect(794,189,95,183,steel,3,navy,2);
      rect(803,208,15,147,'#ADC6D5');
      rect(692,179,202,65,'#1B4967',7,navy,3);
      rect(715,240,37,105,'#89A6B4',1,navy,2);
      rect(722,241,9,102,'#E5F4FF');
      rect(683,349,130,22,navy,2);
      const h=259+59*(ease(u,.07,.33)-ease(u,.41,.67));
      rect(685,h,105,25,steel,3,navy,3);stripe(687,h+4,100,17);
      rect(684,197,71,30,'#FFB423',3);
      rect(831,201,46,17,'#153552',3);oval(843,210,5,5,'#5DD7A1');oval(863,210,5,5,'#ED5842');
    }else if(kind==='cut'){
      cargo(725,340,0,false,1.04);
      rect(794,354,97,17,'#CEA06B',2,'#976A44',1.5);
      rect(801,339,90,14,'#E7BA83',2,'#976A44',1.5);
    }else if(kind==='electric'){
      rect(724,210,160,159,'#6E8694',7,navy,3);
      rect(728,214,133,151,'#C3D2D9',5,steel,2);
      rect(737,263,27,57,navy,4);
      for(let i=0;i<3;i++)oval(750,274+17*i,5,5,['#F65E39','#FECA55','#70CD90'][i]);
      poly(navy,815,239,778,303,852,303);
      poly(amber,815,247,785,299,845,299);
      poly(navy,817,258,802,279,814,279,811,293,829,271,817,271,823,258);
      for(let i=0;i<3;i++)rect(790,323+i*9,50,4,steel,2);
      path('M870 269 C955 381 831 417 898 447 Q938 465 946 390',null,navy,7);
    }else if(kind==='burn'){
      rect(685,349,157,22,'#293F50',4,navy,2);rect(693,343,140,5,'#FF6D1E',2);
      rect(706,289,111,52,'#7A929F',7,navy,2);
      rect(713,296,14,39,'#C3DAE0',2);
      rect(679,296,31,13,navy,4);rect(813,296,31,13,navy,4);
      oval(761,289,56,9,'#CBDDE5',navy,2);oval(761,289,49,5,'#F29822');
      for(let i=0;i<7;i++){
        const z=(v*.48+i/7)%1;
        fade(sin(z*P)*.65,()=>oval(760+sin(i*5+z*2)*29,284-84*z,7+8*z,9+11*z,'#F1F7FA'));
      }
    }else{
      rect(730,260,94,110,'#167E94',14,navy,2);rect(731,293,93,44,'#EAF0F1');
      rect(738,249,32,16,'#20586B',3,navy,2);
      poly('#D14432',776,298,794,315,776,332,758,315);
      poly('#fff',776,302,790,315,776,328,762,315);
      line(navy,3,776,309,776,316);oval(776,321,1.5,1.5,navy);
      for(let i=0;i<10;i++){
        const z=(v*.28+i/10)%1;
        fade(sin(P*z)*(.25+u*.5),()=>oval(754-z*125,245-23*z+19*sin(i*9+z*3),10+24*z,11+13*z,'#DFEFAE'));
      }
    }
  }

  function rays(x,y,z,color='#FC5D28') {
    if(z<=0||z>=1)return;
    fade(min(1,3*(1-z)),()=>{
      for(let i=0;i<8;i++){
        const a=i*P/4+.18,h=21+42*z;
        const p=point(x,y,a,h,0),q=point(x,y,a,h+(1-z)*24,0);
        line('#fff',8,...p,...q);line(color,4.5,...p,...q);
      }
    })
  }
  function marker(p,z,pulse){
    if(!Array.isArray(p)||!z)return;
    group(p[0],p[1],0,()=>fade(z,()=>{
      const k=1+.11*cos(pulse*5);
      oval(0,0,30*k,30*k,'#F4473136','#FFFFFFEE',4.8);
      oval(0,0,32*k,32*k,null,'#F34829',3);
      oval(0,0,13*k,13*k,'#F34829','#FFFFFF',3.5);
    }))
  }
  function stride(v,near){
    const z=(v*1.5+(near?.5:0)+.002)%1;
    const s=norm(z,.5,1);
    const dx=z<.5?50-200*z:lerp(-50,50,ease(s));
    const lift=sin(P*s);
    const r=clamp(-dx/50)*.26+lift*.22-clamp(dx/50)*.13;
    return [dx,544-20*lift-32*max(0,sin(r)),r];
  }
  function airborne(z,from,toY,lift,spin,w=1) {
    const t=min(1,z/.77), rest=norm(z,.77,1);
    const a=spin*(.95*t+.05*ease(rest)),y=lerp(from,toY,t)-4*lift*t*(1-t)-sin(rest*P)*22;
    return [min(y,floor-(58*abs(sin(a))+31*abs(cos(a)))*w),a];
  }
  // Clark de perfil. El punto (0,0) está debajo del contrapeso.
  // Las ruedas giran según el recorrido del eje. Las uñas y la carga
  // comparten una transformación para que el pallet apoye siempre en ellas.
  function machineText(str,x,y,size,fill,flip=false) {
    group(x,y,0,()=>{
      c.font='800 '+size+'px "Segoe UI",sans-serif';
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=fill;c.fillText(str,0,0);
    },flip?-1:1,1);
  }
  function warehouseWheel(x,r,d) {
    group(x,-r,d/r,()=>{
      wheel(0,0,r);
      for(let i=0;i<22;i++)group(0,0,P*i/11,()=>{
        line('#334a5b',3,-2,-r+3,1,-r+7);
      });
      oval(0,0,r*.49,r*.49,'#93acb8',navy,1.5);
      for(let j=0;j<6;j++){
        const a=j*P/3;
        oval(r*.345*cos(a),r*.345*sin(a),3.8,3.8,navy,'#c6d5db',1);
      }
      oval(0,0,r*.2,r*.2,navy,'#bfd4dc',3);
    });
  }
  function dockPallet(load,flip) {
    // Cajones retornables con botellas de vidrio y listones de madera.
    rect(0,-31,200,30,'#744422',2,dark,2);
    for(const y of [-30,-7])rect(0,y,200,7,'#e4a762',1,'#865126',1.5);
    for(const x of [0,88,176]){
      rect(x,-23,24,16,'#c68a51',1);
      oval(x+5,-17,1.5,1.5,'#744422');
      oval(x+19,-17,1.5,1.5,'#744422');
    }
    for(let tier=0;tier<2;tier++)for(let side=0;side<2;side++){
      group(1+side*100,-32-tier*83,0,()=>{
        if(load==='boxes'){
          rect(0,-82,98,82,grad(0,-80,0,0,'#f0bf79','#bd7d44'),3,'#865026',2);
          rect(40,-82,18,82,'#ffe6ac93');rect(7,-33,25,22,'#fff3ca',2);
          for(let i=0;i<5;i++)rect(10+i*4,-28,2,12,navy);
          return;
        }
        rect(0,-57,98,52,'#072946',3,navy,2);
        for(let i=0;i<5;i++)group(11+i*19,0,0,()=>{
          path('M-4 -78 L4 -78 L5 -63 Q9 -59 9 -54 L9 -9 L-9 -9 L-9 -54 Q-9 -60 -4 -64 Z',
               grad(-9,0,9,0,'#9c521a','#3e1b0c'),'#361c10',1.6);
          rect(-5,-82,10,5,'#ffca4f',1.5,'#773917',1);
          line('#efb36d',2,-2,-74,-2,-64,-5,-56);
          rect(-8,-50,16,29,'#ffe196',2);
          oval(0,-35,6,7,'#b72e19');
        });
        rect(0,-56,98,9,'#1686b7',1.5,navy,2);
        rect(0,-16,98,15,'#0b6596',2,navy,2);
        for(let i=0;i<6;i++)rect(i===5?93:i*19,-49,5,37,'#1179ac',1,'#0c456e',1);
        rect(1,-7,96,3,'#168ebb');
        rect(9,-42,80,21,'#0d4566',3,'#78c4de',1);
        machineText('CERVEZA',49,-32,13,'#fff3c5',flip);
      });
    }
  }
  function clark(distance,lift,load,back,shock,clock,parked=false) {
    const lean=(back?-.035:.045)+(back?-1:1)*shock*.15;
    const flipped=back&&!parked;
    const yellow=parked?'#45a79e':'#ffbb14', shade=parked?'#16776e':'#e8840c';
    const rear=parked?'#0d565e':'#ac5016';
    // Techo, bastidor, asiento y cabina.
    path('M75 -125 L85 -337 Q87 -354 104 -354 H279 L330 -143 Z','#bed9e3','#193448',10);
    path('M83 -136 L92 -327 Q95 -344 110 -344 H274 L319 -145 Z',grad(160,-342,239,-138,'#d9eef7','#9bbbc8'));
    poly('#f2fdff88',101,-336,145,-336,92,-218);
    poly('#f2fdff55',208,-337,246,-337,131,-158,103,-158);
    rect(160,-194,54,68,steel,7,navy,4);
    rect(120,-183,102,20,dark,10);
    path('M111 -183 L96 -254 Q92 -273 112 -274 Q123 -274 128 -255 L143 -185Z','#29435a',dark,4);
    line('#668294',4,104,-255,118,-197);
    rect(113,-185,116,14,'#2f475a',7,dark,3);
    path('M262 -85 L289 -184 L323 -203 L352 -86Z','#345169',navy,3);
    line(navy,10,309,-170,273,-230);line(steel,4,305,-173,270,-230);
    line(navy,11,241,-218,301,-244);line('#537083',3,243,-220,299,-246);
    for(let i=0;i<2;i++) {
      line(navy,5,314+i*12,-168,310+i*10,-222);
      oval(310+i*10,-223,6,6,i?orange:dark,navy,1);
    }
    if(!parked){
      group(172,-191,0,()=>{
        const shoulder=point(0,0,lean,-11,-96);
        leg([12,-2],[137,87],.14,true);
        arm(point(0,0,lean,20,-96),[139,-61],true,1,.05);
        trunk(0,0,lean,back?-.12:.02,clock%2.53<.085,shock,back);
        leg([-4,0],[106,106],.04,false);
        line('#172938',10,-50,-14,18,9);rect(-11,-5,17,13,'#ccdadc',3,navy,1.5);
        rect(-8,-3,10,7,'#ed5420',1);
        arm(shoulder,[95,-39],false,1,-.38);
      },.82);
    }
    line(navy,13,73,-143,78,-358);line('#4a6373',4,78,-145,83,-348);
    if(!parked){
      line(navy,9,255,-229,275,-238);
      line('#43647b',2.7,255,-232,275,-241);
    }
    line(navy,12,279,-354,335,-135);line('#456174',4,284,-349,338,-146);
    rect(62,-367,234,21,navy,6,dark,2);rect(67,-364,225,6,'#698697',3);
    rect(266,-351,28,15,'#fff1ac',4,navy,3);
    rect(83,-377,44,11,navy,3);rect(90,-399,31,24,'#ff7d11',6,navy,2);
    rect(96,-395,10,16,'#ffe559',4);
    if(!parked)fade(.13+.25*(1+sin(11*clock)),()=>oval(105,-389,25,24,'#ffab1a88'));
    // Chasis y contrapeso trasero.
    path('M0 -123 Q0 -167 33 -170 L122 -170 Q138 -168 146 -153 L178 -114 L258 -114 L288 -153 H355 L375 -66 L346 -29 H46 Q0 -33 0 -81Z',grad(10,-159,10,-43,yellow,shade),navy,4);
    path('M1 -108 Q39 -99 111 -111 L168 -80 L280 -80 L366 -97 L362 -55 L329 -24 L48 -24 Q0 -32 1 -108Z',rear,navy,3);
    path('M13 -154 L119 -154 Q136 -154 140 -143 L158 -118 L147 -119 L125 -140 L11 -140Z','#fff4aa87');
    rect(7,-143,18,24,'#bb3826',4,dark,2);rect(10,-141,13,7,'#ffad71',2);
    rect(42,-141,63,27,navy,6);
    for(let j=0;j<4;j++)line('#527084',2.6,49,-136+5.5*j,96,-136+5.5*j);
    rect(135,-74,118,44,navy,4);rect(144,-65,101,19,'#456476',3);
    line('#b8ced8',3,148,-51,240,-51);
    rect(153,-112,107,29,yellow,6,navy,2);
    stripe(166,-106,83,16);
    rect(276,-143,76,14,'#ffd982',5,navy,2);
    warehouseWheel(73,48,distance);warehouseWheel(316,60,distance);
    // Mástil doble, mangueras, carro y horquillas.
    path('M341 -117 L348 -255 Q352 -318 368 -323 L386 -323 L389 -103',null,navy,7);
    rect(351,-288,14,178,steel,3,navy,2);
    rect(354,-344,7,75,'#c9e0e9',2,navy,1);
    rect(369,-398,32,358,'#20394e',2,dark,3);
    rect(377,-393,7,343,'#91aab5',2);rect(389,-391,7,345,'#435b6b');
    rect(357,-373,56,18,navy,4);
    oval(383,-365,11,11,steel,navy,3);oval(383,-365,5,5,pale);
    line('#142d41',5,404,-364,404,-118-lift);
    group(0,-lift,0,()=>{
      rect(396,-229,19,209,steel,3,navy,3);
      rect(405,-183,17,173,'#183449',3,dark,2);
      stripe(397,-145,20,90);
      for(const y of [-176,-41])oval(395,y,7,7,'#96b2c0',navy,2);
      if(load!=='empty')group(426,0,0,()=>dockPallet(load,flipped));
      path('M410 -24 L590 -24 L626 -17 L626 -11 L411 -11Z','#587282',navy,2);
      line('#b9d0d9',2,427,-20,585,-20);
    });
  }

  function obstacle(target,x,hit,clock) {
    if(target==='truck')return; // El camión se pinta en el fondo del playón.
    group(x,560,0,()=>{
      if(target==='forklift'){
        shadow(164,1,240,21,.4);
        clark(0,43,'empty',false,0,0,true);
      }else if(target==='pedestrian'){
        const z=hit, h=57+19*z;
        shadow(66,1,89,16,.35);
        group(h,-1,.02,()=>{
          const x=-2-15*z,y=-177, a=.03-.16*z;
          const p=(dx,dy)=>point(x,y,a,dx,dy);
          arm(p(17,-96),[53+15*z,-176-57*z],true);
          leg(p(7,4),[33,-18],0,true);
          leg(p(-9,4),[-36-10*z,-18],0,false);
          trunk(x,y,a,.07,clock%2.55<.095,z);
          arm(p(-11,-96),[23+43*z,-156-65*z],false);
        },-.92,.92);
      }else if(target==='pallet'){
        shadow(97,0,143,15,.38);
        dockPallet('boxes');
      }else if(target==='rack'){
        shadow(122,0,214,16,.4);
        rect(0,-435,329,430,'#243e5696',3);
        for(let i=0;i<3;i++){
          const y=-24-143*i;
          for(let k=0;k<3;k++){
            const x=34+k*102;
            rect(x,y-120,99,119,grad(x,y-120,x,y,'#edc28c','#be804e'),2,'#94592f',2);
            rect(x+43,y-120,16,119,'#ffe2b087');
            rect(x+13,y-97,43,26,'#fdf3d5',2);
            for(let b=0;b<7;b++)rect(x+18+b*5,y-91,1+b%3,13,navy);
          }
          rect(0,y,350,21,'#da5a1e',2,navy,1.7);rect(0,y+2,350,5,'#ffab42');
        }
        for(const q of [0,250]){
          rect(q,-468,30,467,'#18517c',3,dark,2);
          rect(q+3,-466,7,459,'#4986ae');
          for(let j=0;j<19;j++)rect(q+15,-451+j*24,6,13,dark,3);
          rect(q,-114,38,113,'#f7ad24',4,navy,2);
          for(const y of [-97,-63,-29])poly(navy,q,y,q+38,y-13,q+38,y+4,q,y+17);
        }
      }else if(target==='wall'){
        shadow(135,0,196,17,.4);
        rect(0,-560,380,560,'#b2bdc1',0,steel,3);
        for(let j=0;j<11;j++){
          const y=-j*55;
          line('#dce3e6',4,0,y,380,y);
          for(let i=0;i<3;i++)line('#dce3e6',3,48+j%2*75+i*150,y,48+j%2*75+i*150,y-55);
        }
        rect(0,-560,14,560,'#617787');rect(0,-68,360,68,'#475d70');
        rect(0,-80,360,12,'#ffbc38');
      }else if(target==='post'){
        shadow(47,0,98,15,.4);
        rect(0,-565,91,564,'#3e586d',0,navy,3);
        rect(9,-561,51,558,'#708da1');rect(11,-561,5,558,'#b7cdd6');
        rect(0,-200,91,201,grad(0,0,91,0,'#ffcf45','#f4930e'),4,dark,3);
        for(let i=0;i<3;i++){const y=-33-i*58;poly(dark,1,y,90,y-36,90,y-9,1,y+27)}
        rect(0,-14,100,16,'#3c5564',3,navy,2);
      }else{
        // Elemento de referencia, sin atribuir un objeto al informe.
        shadow(86,0,125,17,.36);
        rect(0,-171,168,172,grad(0,-171,0,-8,'#f3f6ed','#9fb1bd'),9,navy,3);
        rect(11,-157,146,140,'#698196',5);
        rect(16,-152,136,130,'#dfe5e4',4);
        rect(0,-121,168,60,navy,1);
        for(let j=0;j<4;j++){
          const x=2+40*j;poly('#ffb522',x,-65,x+17,-117,x+38,-117,x+21,-65);
        }
        line('#ffffff',6,83,-176,83,-277);
        oval(83,-176,7,7,navy,'white',3);
        rect(-53,-327,242,53,'#10243bf5',12,'#ffffffba',2);
        machineText('Obstáculo ilustrativo',68,-301,21,'white');
      }
    });
  }
  function forkliftCrash(props,v,u,time) {
    const target=props.forkTarget||'generic', back=props.reverse, load=props.forkLoad;
    const x=target==='forklift'?830:target==='truck'?889:target==='rack'?974:1009;
    const impact=.36, a=norm(u,0,impact), t=norm(u,impact,.96);
    const lift=load==='empty'?44:44*ease(v,.02,.34);
    // Aceleración al comenzar la marcha, avance hasta el contacto y frenado.
    const start=target==='forklift'?37:63;
    const length=x-626-start, r=norm(v,.36,1);
    const dist=length*(.65*r*r*(1.8-.8*r)+.35*a);
    const recoil=(1-Math.exp(-42*t))*8+Math.exp(-8*t)*sin(22*t)*5;
    const jolt=sin(P*norm(t,0,.44))-.3*sin(P*norm(t,.44,.86));
    const moving=start+dist-recoil;
    if(props.wet)wetGround(0);
    obstacle(target,x,ease(t,0,.4),time);
    shadow(moving+(back?417:193),561,249,23,.49);
    if(load!=='empty')shadow(moving+(back?100:524),562,139,13,.33-.003*lift);
    group(moving+(back?626:0),560,0,()=>{
      clark((back?-1:1)*(dist-recoil),lift,load,back,jolt,time);
    },back?-1:1,1);
    if(u<impact)return;
    const y=back?449:load==='empty'?499:target==='truck'?461:target==='post'?425:435;
    const pulse=1+.08*cos(time*5);
    const round=norm(t,0,.65);
    fade(1-round,()=>{
      oval(x,y,44+53*round,44+53*round,'#ff8c0033','white',6);
      rays(x,y,.12+.86*round,'#fa5627');
    });
    fade(min(1,.84+t),()=>{
      oval(x,y,32*pulse,32*pulse,'#f44d202e','#fff',8);
      oval(x,y,32*pulse,32*pulse,null,'#fa4927',4);
      oval(x,y,11,11,'#fb4b25','#fff',4);
    });
  }
  window.drawActors=function(ctx,{kind='other',stage='before',t=0,seconds=0,props={}}={}){
    c=ctx;c.save();c.lineCap='round';c.lineJoin='round';
    const before=stage==='before',after=stage==='after',v=before?clamp(t):1,u=before?0:after?1:clamp(t);
    const time=before?4*v:4+u*3+(after?t*4:0);
    if(kind==='vehicle'&&props.forklift){
      forkliftCrash(props,v,u,time);
      c.restore();return;
    }
    const height=kind==='height',vehicle=kind==='vehicle',trip=kind==='trip',
      slip=kind==='slip',level=kind==='fall',impact=kind==='impact',strain=kind==='strain',
      desk=['pinch','burn','cut','electric','exposure'].includes(kind);
    const cart=!!(props.crates||props.boxes)&&!height&&!desk&&!strain&&!vehicle&&!impact;
    const walking=slip||level||trip||vehicle||(!height&&!desk&&!impact&&!strain&&cart);
    const recover=!!props.recover&&(slip||trip);
    const fall=!recover&&(height||vehicle||slip||trip||level);
    const z=fall?ease(u,vehicle?.22:.045,vehicle?.84:.73):0;
    const tension=kind==='other'?0:ease(u,.06,.33)-.82*ease(u,.6,.96);
    const initial=walking?460+140*v:600;
    const nf=walking?stride(v,true):[-27,544,0],ff=walking?stride(v,false):[34,544,0];
    let x=initial,y=walking?382+3*cos(6*P*v):381+1.4*sin(time*3),
      a=walking?(cart?-.028:.044)+.017*sin(6*P*v):.03,tilt=.028*sin(time*3);
    let n=[x+nf[0],nf[1]],f=[x+ff[0],ff[1]],nr=nf[2],fr=ff[2];
    let hand,farHand,handRot,farRot,impactPt;
    const paintLoad=[];
    let action=()=>{};

    if(props.wet&&!level)wetGround(u);
    if(height)ladder();
    if(trip&&props.cable)floorCable(u);
    else if(trip){
      shadow(707,560,68,9,.3);
      group(714,545,.05*sin(z*P),()=>{
        rect(-35,-16,70,32,'#B56B3A',3,'#7B471E',2);
        rect(-34,-15,68,7,'#F1B16B',2);
        rect(-21,-8,42,24,'#704129',1);
      })
    }
    if(vehicle)liftTruck(1060-203*v-114*ease(u,0,.3));
    if(desk)bench(kind,u,time);

    if(height){
      const rise1=ease(v,.12,.45),rise2=ease(v,.54,.94);
      x=577+15*(rise1+rise2);y=388-42*(rise1+rise2);
      a=.23;tilt=-.3;
      n=[587+35*rise2-22*sin(rise2*P),527-84*rise2];nr=0;
      f=[620+36*rise1-24*sin(rise1*P),485-84*rise1];fr=0;
    }
    if(fall){
      const keys=trip?[
        [0,600,385,.016,650,544,-.13,550,535,.26],
        [.17,635,397,.38,649,544,.16,550,520,.33],
        [.49,679,432,.91,646,535,.62,534,452,1.08],
        [.82,728,518,1.39,617,516,1.27,575,457,1.4],
        [.88,738,524,1.46,618,527,1.33,588,489,1.37],
        [1,753,525,1.42,604,518,1.45,614,511,1.23]
      ]:height?[
        [0,607,304,.23,622,443,0,656,401,0],
        [.18,583,314,-.13,641,428,-.15,668,408,-.4],
        [.53,525,350,-.76,656,402,-.69,639,447,-1],
        [.81,494,523,-1.55,636,470,-1.39,612,529,-1.22],
        [.88,490,517,-1.43,641,499,-1.27,601,541,-.3],
        [1,484,525,-1.48,638,540,-.68,592,544,0]
      ]:level?[
        [0,600,385,cart?-.028:.044,650,544,-.13,550,535,.26],
        [.15,589,407,-.11,650,544,-.05,550,544,0],
        [.33,571,439,-.47,652,544,0,553,544,0],
        [.58,558,492,-.96,673,536,-.28,617,544,0],
        [.79,552,524,-1.54,697,520,-.7,653,544,0],
        [.88,551,519,-1.43,699,534,-.45,656,544,0],
        [1,550,525,-1.48,701,541,-.34,658,544,0]
      ]:[
        [0,600,385,cart?-.028:.044,650,544,-.13,550,535,.26],
        [.13,vehicle?581:604,395,-.27,vehicle?626:679,537,-.25,568,542,.09],
        [.32,vehicle?553:610,411,-.65,vehicle?653:730,493,-.72,vehicle?578:633,544,0],
        [.55,vehicle?518:609,452,-1.12,vehicle?672:762,422,-1.15,vehicle?628:702,534,-.26],
        [.79,vehicle?489:597,523,-1.54,vehicle?634:742,472,-1.48,vehicle?590:699,542,-.19],
        [.87,vehicle?485:593,517,-1.43,vehicle?635:743,505,-1.08,vehicle?593:700,544,0],
        [1,vehicle?484:592,525,-1.48,vehicle?638:746,540,-.66,vehicle?592:700,544,0]
      ];
      if(z>0){
        [x,y,a,n[0],n[1],nr,f[0],f[1],fr]=frame(z,keys);tilt=(trip?-.18:.23)*sin(z*P)+.04;
        if(after)tilt+=.028*sin(2*P*t);
      }
      if(slip||vehicle){
        const dz=norm(u,vehicle?.22:.07,vehicle?.49:.36);
        if(dz>0&&dz<1)fade(sin(dz*P),()=>{
          for(let k=0;k<3;k++)line('#FFFFFF',4,n[0]-44-16*dz,n[1]+k*11,n[0]-24-11*dz,n[1]-3+k*11);
        })
      }
    }
    if(recover&&u>0){
      // El apoyo se recupera en un segundo paso y la carga sigue en las manos.
      const keys=trip?[
        [0,600,385,cart?-.028:.044,650,544,-.13,550,535,.26],
        [.14,625,396,.22,648,542,.05,554,531,.27],
        [.29,643,413,cart?.39:.56,645,536,.26,574,507,.46],
        [.41,644,408,cart?.36:.49,645,539,.19,598,501,.42],
        [.58,625,397,.17,645,544,0,582,544,0],
        [.78,608,385,-.06,632,525,-.08,582,544,0],
        [1,606,383,cart?-.028:.02,634,544,0,582,544,0]
      ]:[
        [0,600,385,cart?-.028:.044,650,544,-.13,550,535,.26],
        [.12,600,397,-.2,687,536,-.24,550,544,0],
        [.29,591,414,cart?-.39:-.48,702,516,-.57,550,544,0],
        [.43,586,409,-.27,666,509,-.37,550,544,0],
        [.58,585,397,.02,620,544,0,550,544,0],
        [.76,588,384,.11,620,544,0,566,529,.16],
        [1,594,383,cart?-.028:.02,620,544,0,568,544,0]
      ];
      [x,y,a,n[0],n[1],nr,f[0],f[1],fr]=frame(u,keys);
      const wobble=ease(u,.02,.29)-ease(u,.4,.87);
      tilt=(trip?-.21:.25)*wobble+.16*ease(u,.52,.91);
      if(after){tilt+=.025*sin(2*P*t);y+=1.5*sin(4*P*t)}
      if(!cart){
        const settle=ease(u,.35,.89);
        const start=point(x,y,a,-56,11),other=point(x,y,a,67,11);
        hand=blend(blend(start,point(x,y,a,4,27),settle),point(x,y,a,trip?-117:101,trip?-23:-151),wobble);
        farHand=blend(blend(other,point(x,y,a,46,25),settle),point(x,y,a,132,trip?-166:-87),wobble);
      }
    }
    if(strain){
      const squat=ease(v,.08,.94),up=ease(u,.03,.34),drop=ease(u,.4,.64);
      x=592-23*squat+13*up;y=389+69*squat-46*up+12*drop;
      a=.08+.9*squat-.5*up+.13*drop;tilt=-a*.48;
      n=[556,544];f=[616,544];
      const cy=525-63*up+63*drop;
      paintLoad.push([715,cy,0,!!props.crates,1.2]);
      hand=blend([596,413],[673,cy+1],squat);
      farHand=blend([643,389],[728,cy-11],squat);
    }
    if(desk){
      const reach=ease(v,.05,.83),snap=ease(u,.24,.44),calm=ease(u,.49,.81);
      x=594+6*reach-10*snap;y=388+sin(2*P*time)*1.4;
      a=.04+.12*reach-.36*snap+.21*calm;tilt=.15+.08*reach-.29*snap+.32*calm;
    }
    if(impact){
      const hit=ease(u,.17,.31)-.85*ease(u,.35,.79);
      const low=['pierna','pie','rodilla'].includes(props.body),
        onArm=['mano','brazo'].includes(props.body),onShoulder=props.body==='hombro';
      const withdraw=ease(u,.22,.48),rest=ease(u,.49,.8);
      impactPt=low?[681,526]:onArm?[713,335]:onShoulder?[565,269]:[618,198];
      a=.055+(low||onArm?-.21:.16)*hit;y+=25*hit;tilt=-.16*v+.26*hit;
      if(low){
        tilt+=.49*ease(u,.08,.39);
        n=[650-20*withdraw,544-38*withdraw+35*rest];nr=-.2*withdraw;
        f=[562,544];
      }else if(onArm){
        hand=blend([642,377],impactPt,ease(v,.05,.85));
        hand=blend(hand,[666,307],withdraw);
        farHand=blend([708,349],[661,326],withdraw);
      }
      const q=norm(u,.22,.8),d=norm(u,0,.22);
      const ox=impactPt[0]+(onShoulder?-1:1)*(66-52*v-14*d+196*q);
      let oy=119+28*v+(impactPt[1]-170)*d*d,r=-.065*v;
      if(q>0)[oy,r]=airborne(q,impactPt[1]-23,538,low?78:199,P*1.5,.77);
      if(q>=1)oy=floor-58*.77;
      paintLoad.push([ox,oy,onShoulder?-r:r,!!props.crates,.77]);
    }
    const rel=(px,py)=>point(x,y,a,px,py);
    const ns=rel(-11,-95),fs=rel(17,-95),nh=rel(-9,4),fh=rel(11,4);
    if(!hand)hand=rel(walking?-9-nf[0]*.94:-4,walking?20-abs(nf[0])*.19:29);
    if(!farHand)farHand=rel(walking?18+nf[0]*.99:34,walking?21-abs(nf[0])*.2:27);

    if(cart&&recover&&u>0){
      const plastic=!!props.crates,turn=a+.028;
      const held=(px,py)=>point(x,y,turn,px,py);
      for(let i=0;i<(plastic?2:1);i++)
        paintLoad.push([...held(107,-48+(plastic?-56*i:-20)),turn,plastic,1]);
      hand=held(79,-26);farHand=held(121,-20);
      handRot=turn-.12;farRot=turn-.05;
    }else if(cart){
      const plastic=!!props.crates;
      const cx=initial+107,cy=before?y-48:337;
      const release=fall?norm(u,.09,.79):0;
      for(let i=0;i<(plastic?2:1);i++){
        const startY=cy+(plastic?-56*i:-20);
        const dest=(trip?1036:883)+i*139;
        const dx=lerp(cx,dest,1-(1-release)**(i?1.78:1.46));
        let dy=startY,r=0;
        if(release>0)[dy,r]=airborne(release,startY,531,117+26*i,P*(i?2:1));
        paintLoad.push([dx,dy,r,plastic,1]);
      }
      hand=[cx-28,cy+22];farHand=[cx+14,cy+28];
      handRot=-.12;farRot=-.05;
    }
    if(height){
      const step=ease(v,.33,.65);
      hand=[648+16*step,350-84*step];farHand=[695+14*step,306-84*step];
    }
    if(fall&&z>0){
      const free=ease(z,0,.28),land=ease(z,.42,.86);
      let p=point(...ns,trip?-.45+.94*land:-.92-.69*z,height?82:117,0);
      let q=point(...fs,trip?-.69+.91*land:-.55-2.7*z,117,0);
      if(trip){
        p=blend(p,[x+202,544],land);q=blend(q,[x+217,520],land);
      }else{
        p=blend(p,[x-19,483],land);q=blend(q,[x-190,456],land);
      }
      hand=blend(hand,p,free);farHand=blend(farHand,q,free);
      handRot=undefined;farRot=undefined;
    }
    if(desk){
      const reach=ease(v,.05,.83),retract=ease(u,.26,.47),relax=ease(u,.52,.88);
      let hx=703,hy=338;
      if(kind==='cut'){hx=740-42*ease(u,.02,.27);hy=294}
      if(kind==='burn'){hx=698;hy=300}
      if(kind==='electric'){hx=735;hy=289}
      if(kind==='exposure'){hx=717;hy=269}
      const h0=blend([642,369],[hx,hy],reach);
      hand=blend(h0,blend(rel(62,-111),rel(88,-55),relax),retract);
      if(kind==='exposure')hand=blend(h0,rel(40,-123),retract);
      farHand=blend([665,346],[kind==='cut'?735:712,kind==='cut'?319:337],reach);
      farHand=blend(farHand,rel(74,-42),retract);
      if(kind==='cut'){
        handRot=-.1;
        action=()=>group(...hand,.31,()=>{
          path('M19 -5 L44 -5 L52 4 L19 4Z','#B7D3E3',navy,1.6);
          rect(-18,-6,50,13,amber,3,navy,2);
          line(steel,3,18,0,26,0);
        })
      }
      if(kind==='electric'){
        action=()=>fade(sin(norm(u,.17,.47)*P)**2,()=>{
          poly('#FFCD26',746,230,716,284,739,284,712,335,765,269,744,269,766,230);
          line('#FFFBDD',5,746,246,728,279,747,279,727,308)
        });
      }
    }
    if(impact&&impactPt[1]<300){
      const shield=ease(u,.16,.51);
      hand=blend(hand,rel(7,props.body==='hombro'?-109:-158),shield);
      farHand=blend(farHand,rel(69,-117),shield);
    }
    if(strain){
      const clutch=ease(u,.31,.55);
      hand=blend(hand,rel(-31,-11),clutch);
      farHand=blend(farHand,rel(63,43),clutch);
    }
    const blink=(time%3.31>3.21)||(tension>.74);
    const shadowX=x+z*(trip?20:-17);
    shadow(shadowX,558,121+115*z,18+z*6,.26);
    shadow(n[0]+8,560,50,7,clamp((n[1]-500)/42)*.37);
    shadow(f[0]+8,559,50,7,clamp((f[1]-500)/42)*.27);
    for(const [cx,cy,,,s] of paintLoad)shadow(cx,560,78*s,11,clamp((cy-342)/180)*.33);
    arm(fs,farHand,true,1,farRot);
    leg(fh,f,fr,true);
    group(x,y,a,()=>{
      path('M-32 -13 L31 -14 L30 24 Q25 30 4 26 Q-32 32 -35 11Z','#204264',dark,2);
    })
    const knee=leg(nh,n,nr,false);
    trunk(x,y,a,tilt,blink,tension);
    for(const p of paintLoad)cargo(...p);
    action();
    const elbow=arm(ns,hand,false,1,handRot);
    if(fall||recover){
      const r=vehicle?[660,525]:trip?[680,535]:height?[645,438]:[660,530];
      if(!level)rays(...r,norm(u,vehicle?.2:.05,vehicle?.41:.29));
      if(fall)rays(x+(trip?101:-106),531,norm(z,.766,1));
    }else if(impact)rays(...impactPt,norm(u,.19,.44));
    else if(desk&&kind!=='exposure')rays(...hand,norm(u,.19,.44));
    else if(strain)rays(...rel(-26,-17),norm(u,.29,.55));
    const headPos=rel(8,-142),bodyPoint={
      cabeza:headPos,mano:hand,hombro:ns,brazo:elbow,pierna:blend(n,knee,.53),
      pie:n,espalda:rel(-24,-29),rodilla:knee,ojo:rel(27,-138)
    }[props.body];
    marker(bodyPoint,ease(u,.62,.85),time);
    c.restore();
  };
})();
