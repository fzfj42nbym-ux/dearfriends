// A guided camera over the real house. No duplicate conversations or presence writes.
(() => {
 const home=document.getElementById('residence'),tower=home.querySelector('.tower'),well=home.querySelector('.well');
 const motionOff=matchMedia('(prefers-reduced-motion: reduce)');
 const route=[
  [0,'Двор','Вечер в нашем доме'],
  [1,'Саша','Ещё один заезд на приставке'],
  [3,'Артемий и Марина','Чай и старый фотоальбом'],
  [6,'Вова и Женя','Сюрприз ко дню рождения'],
  [7,'Юля и Никита','Остался последний ход'],
  [9,'Дима','За швейной машинкой'],
  [12,'Лена','Новая зацепка в расследовании'],
  [13,'Миша и Диана','За компьютером и с вязанием'],
  [15,'Влад и Алиса','Готовят яблочный пирог'],
  [16,'Кира','Вечерний полив цветов'],
  [17,'Миша и Наташа','Выбирают книгу на вечер'],
  [18,'Витя','Последний подход с гантелями']
 ];
 const start=document.createElement('button');start.type='button';start.id='tourStart';
 start.innerHTML='<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M2 1h2v1h2v1h2v1h2v1h2v1h1v2h-1v1h-2v1H8v1H6v1H4v1H2z"/></svg>Прогулка';
 start.title='Прогуляться по этажам';document.getElementById('quickRoom').after(start);
 const dialog=document.createElement('dialog');dialog.id='floorWalk';dialog.setAttribute('aria-label','Прогулка по дому');
 dialog.innerHTML='<div class="walkTop"><span></span><button aria-label="Закрыть прогулку" autofocus>×</button></div>'+
  '<div class="walkBox"><div aria-live="polite"><strong></strong><p></p></div><div class="walkSteps"></div>'+
  '<div class="walkControls"><button aria-label="Предыдущая квартира">←</button><button></button><button aria-label="Следующая квартира">→</button></div></div>';
 document.body.append(dialog);
 const top=dialog.querySelector('.walkTop span'),info=dialog.querySelector('strong'),note=dialog.querySelector('p');
 const [prev,play,next]=dialog.querySelectorAll('.walkControls button');
 const stops=route.map(([apt,title],i)=>{
  const b=document.createElement('button');
  b.setAttribute('aria-label',apt?'Квартира '+apt+' · '+title:title);
  b.title=b.getAttribute('aria-label');b.onclick=()=>manual(i);
  dialog.querySelector('.walkSteps').append(b);return b;
 });
 const layer=document.createElement('canvas');layer.width=1080;layer.height=462;layer.className='walkFx';
 layer.setAttribute('aria-hidden','true');
 const c=layer.getContext('2d');c.scale(3,3);
 let index=0,flat=null,auto=false,delay,frame,animation,pos,base,lastWheel=0,startTouch;
 function measure(){
  tower.style.transform='none';
  const w=well.getBoundingClientRect(),t=tower.getBoundingClientRect();
  base={x:w.left+w.width/2-t.left,y:w.top+w.height*.46-t.top,size:t.width,
    width:Math.min(w.width*.86,w.height*1.14,860)};
 }
 function target(){
  if(!flat)return {cx:base.x,cy:base.y,scale:1};
  const apt=route[index][0];
  return {cx:(apt%2?191:485)*base.size/676,cy:(95.5+(9-Math.ceil(apt/2))*60)*base.size/676,scale:base.width*676/(128*base.size)};
 }
 function place(){
  tower.style.transform='translate3d('+(base.x-pos.cx*pos.scale)+'px,'+(base.y-pos.cy*pos.scale)+'px,0) scale('+pos.scale+')';
 }
 function still(){return motionOff.matches||!window.HouseFX}
 function move(){
  animation?.pause();const dest=target();
  if(still()||!pos){pos=dest;place();return}
  const from={...pos},tween={progress:0};
  // Pull the camera back while crossing the stairwell.
  const cross=Math.abs(dest.cx-from.cx)>base.size*.32;
  animation=HouseFX.animate(tween,{progress:1,duration:cross?1350:1050,ease:'inOut(3)',onUpdate:()=>{
   const p=tween.progress;
   pos.cx=from.cx+(dest.cx-from.cx)*p;pos.cy=from.cy+(dest.cy-from.cy)*p;
   pos.scale=(from.scale+(dest.scale-from.scale)*p)*(cross?1-.38*Math.sin(Math.PI*p):1);
   place();
  },onComplete:()=>{pos=dest;place()}});
 }
 function controls(){
  prev.disabled=index===0;next.disabled=index===route.length-1;
  play.textContent=index===route.length-1?'Сначала':auto?'Пауза':still()?'Дальше':'Продолжить';
 }
 function queue(){
  clearTimeout(delay);controls();
  if(auto&&!document.hidden)delay=setTimeout(()=>visit(index+1),index?5600:1200);
 }
 function leaveFlat(){
  cancelAnimationFrame(frame);layer.remove();
  if(flat){flat.classList.remove('walkFocus');window.paintTourRoom(flat,false);flat=null}
 }
 function visit(i){
  if(!dialog.open)return;
  index=Math.max(0,Math.min(i,route.length-1));
  if(index===route.length-1)auto=false;
  leaveFlat();
  const [apt,label,line]=route[index];
  flat=apt?tower.querySelector('[data-apt="'+apt+'"]'):null;
  top.textContent=apt?Math.ceil(apt/2)+' этаж  ·  кв. '+apt:'Все 9 этажей';
  info.textContent=label;note.textContent=line;
  stops.forEach((b,j)=>b.setAttribute('aria-current',String(j===index)));
  if(flat){
   flat.classList.add('walkFocus');window.paintTourRoom(flat,true);
   if(!still()){
    flat.append(layer);const begin=performance.now();let last=-1;
    const run=now=>{
     if(!dialog.open||!flat)return;
     const tick=Math.floor((now-begin)/90);
     if(tick!==last){paint(apt,tick);last=tick}
     frame=requestAnimationFrame(run);
    };
    run(begin);
   }
  }
  move();queue();
 }
 function manual(i){auto=false;visit(i)}
 function fit(){
  if(!dialog.open)return;
  animation?.pause();measure();pos=target();place();
 }
 start.onclick=()=>{
  if(dialog.open||!home.classList.contains('overview'))return;
  dialog.showModal();home.classList.add('touring');pos=null;measure();auto=!still();visit(0);
 };
 dialog.querySelector('.walkTop button').onclick=()=>dialog.close();
 dialog.onclose=()=>{
  clearTimeout(delay);animation?.pause();leaveFlat();home.classList.remove('touring');tower.style.removeProperty('transform');
  start.focus({preventScroll:true});
 };
 prev.onclick=()=>manual(index-1);next.onclick=()=>manual(index+1);
 play.onclick=()=>{
  if(index===route.length-1){auto=!still();visit(0)}
  else if(still())manual(index+1);
  else{auto=!auto;queue()}
 };
 dialog.onkeydown=e=>{
  if(['ArrowRight','ArrowDown','ArrowUp','ArrowLeft','Home','End'].includes(e.key)){
   e.preventDefault();manual(e.key==='Home'?0:e.key==='End'?route.length-1:index+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1));
  }
 };
 dialog.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaY)<3)return;
  e.preventDefault();const now=performance.now();if(now-lastWheel<550)return;
  lastWheel=now;manual(index+Math.sign(e.deltaY));
 },{passive:false});
 dialog.addEventListener('touchstart',e=>{startTouch=e.touches.length===1?e.touches[0]:null},{passive:true});
 dialog.addEventListener('touchend',e=>{
  if(!startTouch)return;
  const dx=startTouch.clientX-e.changedTouches[0].clientX,dy=startTouch.clientY-e.changedTouches[0].clientY;
  const delta=Math.abs(dx)>Math.abs(dy)?dx:dy;startTouch=null;
  if(Math.abs(delta)>42){e.preventDefault();manual(index+Math.sign(delta))}
 },{passive:false});
 window.addEventListener('resize',fit);
 motionOff.addEventListener?.('change',()=>{if(dialog.open)manual(index)});
 document.addEventListener('visibilitychange',()=>{if(dialog.open&&document.hidden){auto=false;queue()}});
 new MutationObserver(()=>{if(dialog.open&&!document.getElementById('sectionWindow').hidden)dialog.close()}).observe(document.getElementById('sectionWindow'),{attributes:true,attributeFilter:['hidden']});

 // Local 360 × 154 stage. The background and portraits are never stretched.
 function paint(apt,t){
  c.clearRect(0,0,360,154);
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
   case 3:steam(145,62);steam(133,105);glint(210,77,t%34);break;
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
    box(205,77,1,6,'#392323');box(205,79+t%3,1,4,'#efe8d5');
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
    const dx=sin(t*.48)*3;
    line(255,69,258+dx,77,2,'#744230');line(255,69,258+dx,77,1,'#d7a773');
    oval(255+dx*.5,68,3,2,skin);box(254+dx*.5,67,2,1,light);
    steam(97,91);break;
   }
   case 16:
    for(let i=0;i<6;i++){
     const f=(t*2+i*3)%14;
     box(199+f*.42+(i%2),89+f*f*.056,1,2,i%2?'#a1dcff':'#feffff');
    }
    glint(203,100,t%17);break;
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
    const src=flat.querySelector('canvas'),sw=src.width/360,sh=src.height/154;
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
})();
