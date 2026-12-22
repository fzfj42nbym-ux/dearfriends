// Original rooms are authored on a 360 × 154 grid. Pivots are in those same units.
// Keep two views of each new face. The other fifteen use the original sheets.
window.evening=(()=>{
 const art='assets/pixel/era-evening.png';
 const atlas=new Image();atlas.src=art;
 const faces={
  misha:{portrait:[98,77,424,461],profile:[685,77,460,451],room:[79,39,28,27],head:[78,39,27,26]},
  vova:{portrait:[127,670,405,460],profile:[726,685,427,439],room:[88,10,28,27],head:[88,10,27,27]}
 };
 const cast={1:['sasha'],3:['artemiy','marina'],6:['vova','jenya'],7:['yulia','nikita'],9:['dima'],12:['lena'],13:['misha','diana'],15:['kazar','alice'],16:['kira'],17:['khariton','natasha'],18:['vitya']};
 const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
 function faceSvg(id,full=false){
  const face=Object.hasOwn(faces,id)&&faces[id];if(!face)return '';
  const [x,y,w,h]=face.portrait;
  const portrait='<image href="'+art+'" width="1263" height="1246"/>';
  if(!full)return '<svg class="chat-portrait" viewBox="'+[x-(h-w)/2,y,h,h].join(' ')+'" overflow="hidden" aria-hidden="true">'+portrait+'</svg>';
  const red=id==='misha',cell=red?50:60;
  const body='<svg y="24" width="'+cell+'" height="76" viewBox="'+(red?100:180)+' 24 '+cell+' 76" overflow="hidden"><image href="assets/pixel/era-'+(red?0:2)+'.webp" width="300" height="100" preserveAspectRatio="none"/></svg>';
  return '<svg class="pixelFigure" role="img" aria-label="'+(red?'Миша':'Вова')+'" viewBox="0 0 '+cell+' 100" style="aspect-ratio:'+cell+'/100">'+body+
    '<svg x="'+(red?10:17)+'" y="1" width="26" height="27" viewBox="'+face.portrait.join(' ')+'" overflow="hidden">'+portrait+'</svg></svg>';
 }
 function shape(points){
  const path=new Path2D();path.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)path.lineTo(points[i],points[i+1]);
  path.closePath();return path;
 }
 // Build a reusable underlay behind the articulated pieces. Expand only exposed edges,
 // compositing inward from the surrounding wallpaper, clothing and furniture.
 function plate(source,parts){
  const w=source.width,h=source.height,a=canvas(w,h),ctx=a.getContext('2d');
  ctx.drawImage(source,0,0);
  ctx.save();ctx.scale(w/360,h/154);ctx.globalCompositeOperation='destination-out';
  for(const p of parts)ctx.fill(p.path);
  ctx.restore();ctx.globalCompositeOperation='destination-over';
  const tmp=canvas(w,h),t=tmp.getContext('2d');
  const bound=parts.reduce((b,p)=>[Math.min(b[0],p.rect[0]),Math.min(b[1],p.rect[1]),Math.max(b[2],p.rect[0]+p.rect[2]),Math.max(b[3],p.rect[1]+p.rect[3])],[360,154,0,0]);
  const x=Math.max(0,Math.floor(bound[0]*w/360)-2),y=Math.max(0,Math.floor(bound[1]*h/154)-2);
  const dw=Math.min(w-x,Math.ceil(bound[2]*w/360)-x+2),dh=Math.min(h-y,Math.ceil(bound[3]*h/154)-y+2);
  for(let d=1;d<w/19;d*=2){
   t.clearRect(x,y,dw,dh);t.drawImage(a,x,y,dw,dh,x,y,dw,dh);
   for(const [dx,dy] of [[0,d],[0,-d],[d,0],[-d,0]])ctx.drawImage(tmp,x,y,dw,dh,x+dx,y+dy,dw,dh);
  }
  ctx.drawImage(source,0,0);
  return a;
 }
 function dress(apt,source){
  if(apt!==6&&apt!==13)return;
  if(!atlas.naturalWidth)return;
  const f=apt===6?faces.vova:faces.misha;
  const outline=apt===6?[89,23,90,17,93,13,102,11,109,13,112,17,117,18,114,21,114,27,111,31,104,32,98,31,92,29]:
   [78,47,85,46,89,41,98,39,104,43,107,48,105,58,98,61,88,64,84,59,86,52,80,51];
  const clean=plate(source,[{path:shape(outline),rect:[f.room[0]-3,f.room[1]-3,36,35]}]);
  const ctx=source.getContext('2d');ctx.drawImage(clean,0,0);
  ctx.save();ctx.scale(source.width/360,source.height/154);
  ctx.imageSmoothingQuality='high';ctx.drawImage(atlas,...f.profile,...f.room);ctx.restore();
 }
 const PI=Math.PI, sin=Math.sin,cos=Math.cos;
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const rise=(t,a,b)=>smooth((t-a)/(b-a));
 const beat=(t,a,b,c,d)=>rise(t,a,b)-rise(t,c,d);
 const wave=(t,f,phase=0)=>sin(2*PI*(t*f+phase));
 const action=(t,a,d)=>beat(t,a,a+d*.32,a+d*.64,a+d);
 // Each performer has independent timing, a neck hinge, eyelids and one or more
 // hand / prop assemblies, ordered from the back to the front of the scene.
 function choreography(apt){
  const parts=[];
  let actor;
  function joint(label,x,y,points,pose,eyes=[]){
   const xs=points.filter((_,i)=>!(i%2)),ys=points.filter((_,i)=>i%2);
   const rect=[Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)-Math.min(...xs)+2,Math.max(...ys)-Math.min(...ys)+2];
   parts.push({actor,label,x,y,path:shape(points),rect,pose,eyes});
  }
  function head(id,x,y,points,eyes,tilt){
   actor=id;
   const shift=cast[apt].indexOf(id)*.39;
   joint('head',x,y,points,t=>[tilt(t)+.8*wave(t,.31,shift),.22*wave(t,.31,shift),.54*wave(t,.31,shift+.2)],eyes);
  }
  switch(apt){
   case 1:
    head('sasha',128,69,[119,61,118,55,120,49,126,45,138,45,145,50,144,59,141,63,137,71,132,72,125,69],[[131,63],[137,62]],t=>-10*action(t,2,2.1)+3*wave(t,1)*action(t,.3,2));
    joint('controller',112,94,[106,91,115,87,126,87,137,84,151,84,151,94,144,96,129,95,115,100,107,100],t=>[4*wave(t,1.3)*(1-rise(t,2,2.4))+7*action(t,2.4,3)]);
    break;
   case 3:
    head('artemiy',148,57,[138,49,136,38,141,32,153,30,160,33,162,39,161,45,163,48,159,57,155,60,145,59],[],t=>-5*action(t,.8,2.4)+7*action(t,3.8,2));
    joint('cup',123,82,[119,77,129,70,136,62,143,58,149,58,149,60,159,58,157,67,148,67,137,73,127,87,121,86],t=>[16*beat(t,1.1,2.1,4.7,5.9)]);
    head('marina',201,62,[188,66,186,55,188,45,195,38,202,36,212,37,219,46,220,58,214,62,208,65,200,65,193,68],[[194,55],[202,52]],t=>8*action(t,1.8,3.2)-3*action(t,.2,1.5));
    joint('album',229,87,[172,79,177,76,184,76,188,72,194,71,198,75,204,76,219,72,223,78,233,82,232,89,217,92,191,94,180,96],t=>[6*action(t,1.1,3.5),-.7*wave(t,.5)]);
    break;
   case 6:
    head('vova',102,36,[88,26,88,18,92,12,100,10,108,13,110,15,116,14,116,21,113,22,114,31,110,35,102,37,96,34],[[108,24]],t=>5*action(t,1.1,2.2)-4*action(t,4,1.9));
    joint('ribbons',120,49,[114,43,121,42,128,29,133,26,139,28,139,35,133,44,126,51,118,52],t=>[-6*wave(t,.85),wave(t,.6)*.8,-1.2*action(t,3.1,2)]);
    head('jenya',255,61,[242,49,240,44,244,37,252,34,261,36,265,41,264,50,267,59,261,61,256,61,252,60,247,62],[],t=>7*action(t,3.1,2.5)-4*wave(t,.48));
    joint('bow',259,85,[260,79,256,79,246,73,241,69,235,71,234,75,242,78,255,88,261,89],t=>[9*action(t,.5,1.5)+8*action(t,2.3,1.6)+4*wave(t,.55)]);
    break;
   case 7:
    head('yulia',131,86,[111,86,114,75,119,70,121,62,130,56,138,57,145,63,149,73,150,82,145,90,132,92,125,86],[],t=>-7*action(t,2.3,2.7)+3*wave(t,.64));
    joint('turn',131,113,[121,111,131,109,139,116,143,121,151,126,153,136,149,138,144,132,137,129,131,126,126,121],t=>[-12*action(t,.45,2.4)+3*wave(t,.6),3*action(t,.55,2.3)]);
    head('nikita',219,85,[203,71,207,62,218,58,227,59,232,66,231,76,227,82,220,90,212,88,208,83],[[212,76],[218,76]],t=>6*action(t,1,2.9)-3*action(t,4,2));
    joint('watch',241,105,[241,100,245,105,242,112,230,117,225,129,219,128,216,124,218,113,224,109,235,104],t=>[13*action(t,2.7,2.1)]);
    break;
   case 9:
    head('dima',225,57,[211,46,212,39,218,33,224,32,230,34,233,40,234,49,231,54,225,60,219,59],[[218,50],[224,48]],t=>5*wave(t,.51)+5*action(t,3,1.5));
    joint('strap',249,85,[242,80,235,80,231,78,226,79,221,85,221,88,236,87,249,91],t=>[4*wave(t,1.1),-2*action(t,1,3.8)]);
    break;
   case 12:
    head('lena',305,78,[295,75,300,65,302,61,309,59,314,60,317,65,316,72,312,77,305,78,300,84],[[312,70]],t=>-9*action(t,1.3,2.8)+2*wave(t,.56));
    joint('print',307,89,[305,86,312,81,315,77,317,71,327,71,323,80,319,81,313,90,308,94],t=>[-12*action(t,1,3.2),-.9*wave(t,.6)]);
    joint('pencil',306,96,[308,94,317,91,319,88,325,88,327,94,324,97,317,97,309,99],t=>[4*wave(t,1.6),1.3*wave(t,1.2)]);
    break;
   case 13:
    head('misha',94,65,[78,47,85,45,89,41,95,39,102,41,107,46,106,58,100,63,94,66,86,65,85,59,83,56,86,52,78,51],[[89,55]],t=>-4*wave(t,.49)+5*action(t,3,1.9));
    joint('keyboard',84,88,[68,80,76,79,86,84,91,91,82,92,73,88,65,86],t=>[5*wave(t,2.4),1.4*wave(t,1.21)]);
    head('diana',289,63,[275,51,275,44,279,37,288,34,297,37,301,43,301,51,297,55,291,63,286,64,281,60],[[281,52],[285,52]],t=>5*action(t,2.2,2.3)-3*wave(t,.6));
    joint('knitting',296,85,[276,63,283,66,292,76,298,79,299,87,295,89,289,84,281,72,274,68],t=>[6*wave(t,1.16)]);
    break;
   case 15:
    head('kazar',54,72,[50,68,49,56,54,50,64,50,72,54,73,58,69,68,64,73,57,73],[[62,62],[67,63]],t=>-7*action(t,2,3)+3*wave(t,.7));
    joint('apple',44,97,[42,92,53,92,62,87,69,86,77,80,79,81,73,90,64,95,53,99,42,99],t=>[-9*wave(t,.94)*(1-action(t,3.2,2))]);
    head('alice',276,55,[263,44,262,36,268,31,277,30,285,35,287,42,291,47,284,52,277,54,271,55],[[268,44],[275,43]],t=>7*action(t,1.9,3.3)-3*wave(t,.51));
    joint('whisk',266,70,[250,66,254,64,261,67,267,65,269,72,266,75,256,72,252,71],t=>[8*wave(t,.98),2.2*wave(t,.98,.25)]);
    break;
   case 16:
    head('kira',155,77,[142,72,146,58,152,52,161,49,168,53,172,60,171,69,167,76,162,79,153,77,143,85],[[161,68],[167,67]],t=>-7*action(t,2.4,2.9)+3*wave(t,.6));
    joint('can',160,95,[156,90,165,83,174,76,179,73,186,76,192,79,195,86,201,87,201,90,191,95,187,101,171,96,173,88,165,98,160,101],t=>[7*action(t,.2,2.7)-10*action(t,3.3,2.3)]);
    break;
   case 17:
    head('khariton',61,84,[49,79,49,69,52,64,60,61,68,63,72,67,72,76,68,83,62,86,56,85],[[61,76],[67,76]],t=>-8*action(t,2.3,2.6)+3*wave(t,.48));
    joint('manual',54,101,[57,95,62,94,65,85,75,85,80,88,88,85,92,85,88,95,87,102,76,100,68,100,64,104,57,105],t=>[-7*action(t,1,3.1)]);
    head('natasha',282,57,[272,54,270,46,272,40,280,37,287,37,293,41,294,46,290,54,284,57,279,60],[[288,46]],t=>6*action(t,1.5,2.8)-3*wave(t,.54));
    joint('shelf',298,57,[293,56,299,53,308,47,313,43,317,39,321,38,320,43,313,48,307,56,299,61],t=>[-9*action(t,.6,2.1)+8*action(t,3.1,2.7)]);
    break;
   case 18:
    head('vitya',125,78,[115,67,116,61,121,57,128,56,136,60,138,65,134,75,129,81,122,78],[[129,70],[134,70]],t=>-5*wave(t,.4));
    break;
  }
  return parts;
 }

 function mount(apt,source,layer){
  const parts=choreography(apt),background=plate(source,parts);
  layer.width=source.width;layer.height=source.height;
  const c=layer.getContext('2d'),sx=source.width/360,sy=source.height/154;
  c.scale(sx,sy);
  return seconds=>{
   const t=seconds%6.6;
   c.drawImage(background,0,0,360,154);
   for(const p of parts){
    const [angle,dx=0,dy=0]=p.pose(t),[l,y,w,h]=p.rect;
    c.save();c.translate(p.x+dx,p.y+dy);c.rotate(angle*PI/180);c.translate(-p.x,-p.y);
    c.clip(p.path);
    c.drawImage(source,l*sx,y*sy,w*sx,h*sy,l,y,w,h);
    if((seconds+cast[apt].indexOf(p.actor)*1.47+apt*.13)%3.42<.14){
     for(const [x,y] of p.eyes){
      c.fillStyle='#edab77';c.beginPath();c.ellipse(x,y,1.42,1.08,0,0,2*PI);c.fill();
      c.strokeStyle='#713b34';c.lineWidth=.65;c.beginPath();c.moveTo(x-1.3,y);c.quadraticCurveTo(x,y+.9,x+1.3,y);c.stroke();
     }
    }
    c.restore();
   }
   effects(c,source,apt,Math.floor(seconds/.09),t);
  };
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function play(apt,source,css){
  if(!cast[apt])return;
  const layer=canvas(1,1);layer.className=css;layer.setAttribute('aria-hidden','true');

  let frame,draw,last=0,elapsed=0,paused=false;
  function tick(now){
   if(!source.isConnected)return stop();
   if(now-last>=55){
    if(source.dataset.painted&&(!(apt===6||apt===13)||atlas.complete)){
     draw??=mount(apt,source,layer);
     if(last)elapsed+=Math.min(now-last,160);
     draw(elapsed/1000);last=now;
    }
   }
   frame=requestAnimationFrame(tick);
  }
  function update(){
   cancelAnimationFrame(frame);last=0;
   if(reduced.matches)layer.remove();
   else if(!layer.isConnected)source.after(layer);
   if(!document.hidden&&!paused&&!reduced.matches)frame=requestAnimationFrame(tick);
  }
  function stop(){
   cancelAnimationFrame(frame);layer.remove();
   document.removeEventListener('visibilitychange',update);
   reduced.removeEventListener('change',update);
  }
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',update);update();
  return {stop,pause(value){paused=value;update()}};
 }
 function effects(c,src,apt,t,time){
  const sin=Math.sin,cos=Math.cos,round=Math.round;
  function box(x,y,w,h,ink){c.fillStyle=ink;c.fillRect(round(x),round(y),w,h)}
  function oval(x,y,rx,ry,ink){
   for(let j=-ry;j<=ry;j++){const h=round(rx*Math.sqrt(1-(j/ry)**2));box(x-h,y+j,2*h+1,1,ink)}
  }
  function line(x,y,X,Y,size,ink){
   const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
   for(let i=0;i<=n;i++)box(x+(X-x)*i/n-size/2,y+(Y-y)*i/n-size/2,size,size,ink);
  }
  function glint(x,y,k){
   if(k>4)return;const d=1+Math.min(k,4-k);
   box(x-d,y,2*d+1,1,'#ffec9c');box(x,y-d,1,2*d+1,'#ffffca');
  }
  function steam(x,y){
   for(let j=0;j<3;j++){
    const q=(t+9*j)%28;
    c.globalAlpha=.55*sin(Math.PI*q/28);
    for(let i=0;i<6;i++)box(x+sin(i*.67+t*.38+j)*1.8+j*2,y-q*.8-i,2,2,'#fff6dc');
   }
   c.globalAlpha=1;
  }
  const dark='#452330',skin='#f2ad73',light='#ffd297';
  switch(apt){
   case 1:{
    // CRT racing game. Lane stripes accelerate toward the viewer.
    const dx=round(sin(t*.26)*3);
    box(245,74,30,13,'#48405c');
    for(let i=0;i<10;i++){
     const x=260+dx+(i-5)*2;box(x,70+((i*13+t)%5),1,1,'#ffc075');
    }
    for(let i=0;i<13;i++){
     box(255-i,74+i,1,1,'#eeb09d');box(265+i,74+i,1,1,'#caaebb');
     if((t-i)%5<2)box(260,74+i,1,1,'#ddd8c9');
    }
    box(255+dx,81,12,5,'#261e35');box(257+dx,79,8,2,'#c4584e');box(258+dx,80,6,2,'#472846');
    box(254+dx,82,13,2,'#a62739');box(255+dx,82,3,1,'#ffcf70');box(263+dx,82,3,1,'#ffcf70');
    box(245,60+t%27,30,1,'#f8e9ff35');
    oval(136+dx*.32,88+(t%4===0),2,1,skin);
    break;
   }
   case 3:{const p=beat(time,1.1,2.1,4.7,5.9);steam(151+4*p,60+9*p);}steam(133,105);glint(210,77,t%34);break;
   case 6:
    for(let j=0;j<5;j++){
     const x=162+j*4,y=58+round(sin(t+j));box(x,y,2,4,'#ffbe44');box(x,y+1,1,2,'#fff3ac');
    }
    glint(129,9,t%22);glint(143,24,(t+13)%31);glint(224,79,(t+5)%27);break;
   case 7:{
    // A counter slides, hops and settles back on the next turn.
    const u=(1-cos(Math.PI*Math.min(1,Math.max(0,(t%48-6)/9))))/2;
    const v=(1-cos(Math.PI*Math.min(1,Math.max(0,(t%48-31)/9))))/2;
    const p=u-v,x=154+11*p,y=138-6*sin(p*Math.PI);
    oval(x,140,4,1,'#53344588');box(x-2,y-3,5,5,dark);box(x-1,y-4,3,5,'#ce4539');box(x-1,y-4,2,1,light);
    if(p===1)glint(166,131,(t+9)%25);
    break;
   }
   case 9:
    box(212,77,1,6,'#392323');box(212,79+t%3,1,4,'#efe8d5');
    glint(206,82,t%16);glint(211,82,(t+9)%22);break;
   case 12:
    for(let j=0;j<4;j++){
     const x=[291,307,323,314],y=[38,27,42,50];
     if(t%56>=j*9)line(x[j],y[j],x[(j+1)%4],y[(j+1)%4],1,'#a42d2b');
     box(x[j]-1,y[j]-1,3,3,'#da4932');glint(x[j],y[j],(t+56-j*9)%56);
    }
    break;
   case 13:
    box(53,54,18,17,'#1c3465');box(53,54,18,2,'#6090db');
    for(let i=0;i<4;i++)box(55,58+i*3,[11,8,13,1+t%13][i],1,i===3?'#ffe89a':'#9ddfcf');
    if(t%6<3)box(71,81,2,2,skin);
    line(267,77,254+sin(t*.72)*3,66,1,'#b78356');
    line(273,71,282+sin(t*.72)*2,66,1,'#f2cd88');break;
   case 15:{
    const dx=wave(time,.98,.25)*2.2;
    line(255,69,258+dx,77,2,'#744230');line(255,69,258+dx,77,1,'#d7a773');

    steam(97,91);break;
   }
   case 16:{
    const angle=(7*action(time,.2,2.7)-10*action(time,3.3,2.3))*PI/180;
    if(angle<-.02)break;
    for(let i=0;i<6;i++){
     const f=(t*2+i*3)%14;
     box(160+39*cos(angle)+6*sin(angle)+f*.42+(i%2),89+39*sin(angle)+f*f*.056,1,2,i%2?'#a1dcff':'#feffff');
    }
    glint(203,100,t%17);break;
   }
   case 17:
    glint(84,84,t%37);
    // Edge of the page lifts and falls above the spine.
    if(t%52<16){
     const u=t%52/15,x=39+7*cos(u*Math.PI);
     line(39,94,x,86-5*sin(u*Math.PI),2,'#e6bb82');line(40,93,x,86-5*sin(u*Math.PI),1,'#fff0c1');
    }
    break;
   case 18:{
    // Joint rotation around the planted elbow; repaint the wallpaper behind the moving weight.
    const sw=src.width/360,sh=src.height/154;
    const u=(1-cos(t*.22))/2,a=-1.38+1.31*u,x=145+17*cos(a),y=96+17*sin(a);
    c.imageSmoothingEnabled=true;
    c.drawImage(src,169*sw,73*sh,25*sw,20*sh,138,73,25,20);
    const stroke=(width,color,offset)=>{
     c.beginPath();c.moveTo(145,96+offset);c.lineTo(x,y+offset);
     c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
    };
    stroke(7.5,'#34202c',0);stroke(6,'#924b3a',0);stroke(4.2,'#d08158',-.6);stroke(1.7,'#efaa78',-1.6);
    // Keep the handle and fingers together as a rigid sprite.
    c.save();c.translate(x-149.5,y-82.5);
    c.beginPath();
    for(const [cx,cy,rx,ry] of [[142.5,85,6,7.3],[156,81,6.6,7.5],[149.5,83,5.6,5]]){
     c.moveTo(cx+rx,cy);c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);
    }
    c.clip();c.drawImage(src,135*sw,73*sh,30*sw,20*sh,135,73,30,20);c.restore();
    break;
   }
  }
 }
 return {atlas,cast,dress,faceSvg,play,mount};
})();
