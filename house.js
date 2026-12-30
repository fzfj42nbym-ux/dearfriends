const tenants=['kazar','alice','misha','diana','artemiy','marina','khariton','natasha','yulia','nikita','lena','kira','dima','sasha','vitya','vova','jenya'];
const occupations=['Нарезает яблоки','Замешивает тесто','Работает за компьютером','Вяжет','Пьёт чай','Листает фотоальбом','Читает книгу','Выбирает книгу','Играет в настольную игру','Продумывает следующий ход','Ведёт расследование','Поливает цветы','Шьёт из кожи','Играет в приставку','Тренируется с гантелями','Завязывает шарики','Упаковывает подарок'];
const names=['Влад «Казар»','Алиса','Миша «Ягодка»','Диана «Халабуда»','Артемий','Марина','Миша «Харитон»','Наташа','Юля','Никита','Лена','Кира «Жаба»','Дима «Кубарь»','Саша «Тубас»','Витя','Вова','Женя'];
// Hitboxes follow the illustrated occupants, not the whole apartment.
const characterHitboxes=[
 [11,25,24,71],[68,12,25,84],[14,26,26,72],[61,22,29,76],[32,29,19,68],[49,29,23,68],
 [9,29,24,68],[72,10,23,86],[23,40,22,57],[47,39,23,58],[76,34,21,64],[32,30,28,66],
 [53,24,24,73],[24,26,28,72],[27,27,25,70],[22,12,23,84],[63,25,25,72]
];
function characterStyle(i){const [x,y,w,h]=characterHitboxes[i];return 'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;'}
function pixelFigure(i){
 const portrait=window.evening?.faceSvg(tenants[i],true);if(portrait)return portrait;

 const sheet=Math.floor(i/6), cols=sheet===2?5:6;
 return '<svg class="pixelFigure" style="aspect-ratio:'+(300/cols)+'/100" role="img" aria-label="'+names[i]+'" viewBox="'+(i%6*300/cols)+' 0 '+300/cols+' 100" overflow="hidden"><image href="assets/pixel/era-'+(sheet)+'.webp" width="300" height="100" preserveAspectRatio="none"/></svg>'
}
tenants.forEach((id,i)=>{CHARS[id]=()=>pixelFigure(i)});
(()=>{
 const host=document.getElementById('residence');
 // One row per floor, starting at the roof. Each list holds one household.
 const rooms=[[[6,7],[14]],[[0,1],[11]],[[2,3],[]],[[],[10]],[[12],[]],[[8,9],[]],[[],[15,16]],[[4,5],[]],[[13],[]]];

 host.innerHTML=`
 <div class="buildingBar">
  <span id="who" aria-live="polite"></span><button id="visit" hidden>В гости</button>
 </div>
 <div class="buildingBody">
   <canvas class="yardSide" data-side="left" width="160" height="90" aria-hidden="true"></canvas><canvas class="yardSide" data-side="right" width="160" height="90" aria-hidden="true"></canvas><div class="well" data-lenis-prevent tabindex="0" aria-label="Девятиэтажный дом">
     <div class="tower">
       <canvas class="shell" width="676" height="676" aria-hidden="true"></canvas>
       <div class="apartments"></div>
       <canvas class="elevation" width="676" height="676" aria-hidden="true"></canvas>
       <button class="enter" aria-label="Войти в подъезд" title="Войти в подъезд"></button>
       <span class="yardLamp yardLampLeft" aria-hidden="true"><svg viewBox="0 0 30 88" shape-rendering="crispEdges"><path fill="#4a494b66" d="M4 85h21v2H4z"/><path fill="#353944" d="M12 82V7h5V3h9v5H17v74h4v3H8v-3z"/><path fill="#85877a" d="M14 9h1v73h-1zM18 5h8v2h-8z"/><path fill="#4b4945" d="M21 7h8v4h-9z"/><path class="lamp-light" fill="#d5b875" d="M21 11h7v2h-7z"/></svg></span>
       <span class="yardLamp yardLampRight" aria-hidden="true"><svg viewBox="0 0 30 88" shape-rendering="crispEdges"><path fill="#4a494b66" d="M4 85h21v2H4z"/><path fill="#353944" d="M12 82V7h5V3h9v5H17v74h4v3H8v-3z"/><path fill="#85877a" d="M14 9h1v73h-1zM18 5h8v2h-8z"/><path fill="#4b4945" d="M21 7h8v4h-9z"/><path class="lamp-light" fill="#d5b875" d="M21 11h7v2h-7z"/></svg></span>
       <svg class="yardAnimal yardCat" aria-hidden="true" viewBox="0 0 64 42" shape-rendering="crispEdges">
         <path fill="#29283755" d="M6 38h45v2H6zM12 36h36v2H12z"/>
         <g class="cat-tail"><path fill="#54403a" d="M42 22h7v-2h3v-4h2V5h5v12h-2v6h-4v3H42z"/><path fill="#b48650" d="M46 23h6v-3h3v-5h1V7h2v10h-2v5h-4v3h-6z"/><path fill="#805631" d="M55 8h3v3h-3zm-1 6h4v3h-4z"/></g>
         <g fill="#6f513d"><path class="cat-leg far" d="M24 28h6v8h-2v3h-7v-3h3z"/><path class="cat-leg far" d="M41 28h6v6h-2v5h-7v-3h3z"/></g>
         <path fill="#4e3d39" d="M18 17h7v-3h13v2h7v3h4v10h-4v3H23v-3h-5z"/><path fill="#bb8d58" d="M20 18h6v-3h11v2h7v3h3v8h-3v2H23v-3h-3z"/><path fill="#d5aa70" d="M25 17h11v2h7v4h-6v-3H25z"/><path fill="#e1c096" d="M20 25h10v3h12v2H23z"/>
         <path fill="#8a603e" d="M29 15h3v6h-3zm10 3h3v5h-3zm5 6h3v3h-3zm-14 3h5v2h-5z"/>
         <g fill="#a16f45"><path class="cat-leg" d="M20 27h7v9h-3v3h-8v-3h4z"/><path class="cat-leg far" d="M39 28h7v7h-3v4h-8v-3h4z"/></g>
         <path fill="#e3c9a0" d="M16 36h8v3h-8zm19 0h8v3h-8z"/>
         <path fill="#514039" d="M5 8h4V3h3v2h3v5h8V5h3V2h3v12h4v10h-4v4H11v-3H6v-5H3v-8h2z"/><path fill="#c8955c" d="M7 10h4V6h2v6h12V7h2v9h4v7h-4v3H12v-3H7v-6H5v-4h2z"/>
         <path fill="#dba294" d="M10 6h2v5h-2zm15-1h2v7h-2z"/>
         <path fill="#ead0a9" d="M8 19h8v-3h5v3h8v5H12v-2H8z"/>
         <path fill="#7a5034" d="M15 12h3v5h-3zm5 0h3v4h-3zM7 14h4v2H7zm19 0h4v2h-4z"/>
         <g class="cat-eyes"><path fill="#493b30" d="M10 15h5v3h-5zm13 0h5v3h-5z"/><path fill="#bdc27b" d="M11 15h2v2h-2zm13 0h2v2h-2z"/></g>
         <path fill="#704946" d="M17 19h4v2h-4z"/><path fill="#5b4840" d="M18 21h2v2h-2z"/>
         <path fill="#e4d7b6" d="M2 19h9v1H2zm1 3h9v1H3zm23-3h9v1h-9zm-1 3h9v1h-9z"/>
       </svg>
       <svg class="yardAnimal yardDog" aria-hidden="true" viewBox="0 0 78 46" shape-rendering="crispEdges">
         <path fill="#29283755" d="M7 42h62v2H7zM14 40h48v2H14z"/>
         <g class="dog-tail"><path fill="#4b3935" d="M16 22H8v-3H4v-5H2V8h5v5h3v4h7z"/><path fill="#ad815a" d="M14 20H9v-3H6v-4H4v-3h2v4h3v4h5z"/></g>
         <g class="dog-leg far"><path fill="#554139" d="M25 28h7v7h-3v5h5v3H24v-3l1-5h-2v-5z"/><path fill="#94704f" d="M26 30h4v4h-3v7h5v1h-7v-2l1-6z"/></g>
         <g class="dog-leg far"><path fill="#554139" d="M50 28h6v12h5v3H49v-3h1z"/><path fill="#99724e" d="M51 30h4v11h4v1h-9v-1h1z"/></g>
         <path fill="#4d3e37" d="M12 18h6v-4h25v3h7v8h4v6H46v3H19v-3h-7z"/><path fill="#c3a17b" d="M14 19h5v-3h23v3h7v8h3v3h-7v2H20v-3h-6z"/>
         <path fill="#e2c7a2" d="M19 25h24v4h7v2h-6v2H20v-3h-3z"/><path fill="#846044" d="M22 16h11v3h7v6H28v-3h-6zm-8 9h6v3h-6z"/>
         <g class="dog-leg"><path fill="#594439" d="M15 24h9v5h-2v6h-3v5h5v3H13v-3l1-7h-2v-6h3z"/><path fill="#bb9268" d="M16 26h6v3h-2v5h-3v7h5v1h-8v-2l2-7h-2v-5z"/><path fill="#e4c9a5" d="M14 40h8v2h-8z"/></g>
         <g class="dog-leg"><path fill="#594439" d="M41 25h8v9h-2v6h6v3H40v-3h1z"/><path fill="#c6a37b" d="M42 27h6v6h-2v8h5v1H41v-2h1z"/><path fill="#e4c9a5" d="M41 40h10v2H41z"/></g>
         <path fill="#514039" d="M42 10h5V6h8V3h8v4h5v5h5v4h4v10h-5v4H49v-3h-5v-7h-2z"/><path fill="#cda77d" d="M44 11h5V8h8V5h5v4h5v5h5v4h3v6h-5v4H50v-3h-4v-7h-2z"/>
         <path fill="#7e583f" d="M50 7h8v5h3v10h-2v8h-6v-3h-3v-8h-3v-8h3z"/>
         <path fill="#9d7450" d="M51 9h5v5h3v7h-2v6h-3v-4h-2v-8h-2z"/>
         <path fill="#ead5b6" d="M64 19h9v2h3v5h-5v3H58v-3h6z"/>
         <path fill="#3c3540" d="M66 14h4v3h-4zm8 7h4v4h-4z"/><path fill="#fff1d2" d="M67 14h1v1h-1z"/>
         <path fill="#a26559" d="M69 27h5v4h-4v-2h-1z"/>
         <path fill="#5b816d" d="M44 24h7v4h-7z"/><path fill="#e8c06b" d="M48 28h3v3h-3z"/>
       </svg>
       <svg class="roofSteam" viewBox="0 0 54 40" shape-rendering="crispEdges" aria-hidden="true"><g class="steam-puff puff-one" fill="#c7c7d27a"><path d="M18 31h9v-4h9v-5h9v5h5v5h-7v3H18z"/><path opacity=".6" d="M10 23h11v-4h14v4h13v4H10z"/></g><g class="steam-puff puff-two" fill="#d1d1d85b"><path d="M5 21h8v-5h12v-4h15v5h9v5H5z"/><path opacity=".55" d="M2 11h19V7h17v4h14v4H2z"/></g></svg>
     </div>
   </div>
 </div><span class="shootingStar" aria-hidden="true"></span>
 <svg class="worldBirdFlock" aria-hidden="true" viewBox="0 0 100 30" shape-rendering="crispEdges">
   <g class="worldBird" transform="translate(0 10)"><path fill="#33384c" d="M12 10h9v3h-9zM8 11h4v2H8zM21 11h4v1h-4z"/><path class="bird-wing" fill="#353849" d="M16 10h-4V8H9V5H6V2h4v3h3v3h6V6h3V3h4v3h-3v4h-4v2h-3z"/></g>
   <g class="worldBird" transform="translate(35 0)"><path fill="#33384c" d="M12 10h9v3h-9zM8 11h4v2H8zM21 11h4v1h-4z"/><path class="bird-wing" fill="#353849" d="M16 10h-4V8H9V5H6V2h4v3h3v3h6V6h3V3h4v3h-3v4h-4v2h-3z"/></g>
   <g class="worldBird" transform="translate(69 12)"><path fill="#33384c" d="M12 10h9v3h-9zM8 11h4v2H8zM21 11h4v1h-4z"/><path class="bird-wing" fill="#353849" d="M16 10h-4V8H9V5H6V2h4v3h3v3h6V6h3V3h4v3h-3v4h-4v2h-3z"/></g>
 </svg>`;
 const find=s=>host.querySelector(s),tower=find('.tower'),well=find('.well'),who=find('#who');
 // The ground, sky and building share both native scrolling and the tour camera.
 const plot=document.createElement('div');plot.className='courtyardScene';
 well.append(plot);plot.append(...host.querySelectorAll('.yardSide'),tower);
 const px=v=>v*100/676+'%';
 const sources=new Map();
 // Dedicated room illustrations replace only the requested households.
 const roomOverrides=new Map([[1,'room-vitya-v9.webp'],[2,'room-vlad-alice-v9.webp'],[4,'room-misha-diana-v10.webp'],[7,'room-lena-v9.webp'],[16,'room-tubas-v9.webp']]);
 // Sample the painted scenery on the same virtual grid as the animated joints.
 // Quantize once during setup, before splitting the cast into moving layers.
 function duskRoom(canvas){
   const w=Math.min(540,canvas.width),h=Math.round(w*canvas.height/canvas.width);
   const pixels=document.createElement('canvas');pixels.width=w;pixels.height=h;
   const c=pixels.getContext('2d',{willReadFrequently:true});
   c.imageSmoothingQuality='high';c.drawImage(canvas,0,0,w,h);
   let frame;
   try{frame=c.getImageData(0,0,w,h)}catch{return} // opaque local-file origins
   const data=frame.data;
   for(let j=0;j<data.length;j+=4){
     const r=data[j],g=data[j+1],b=data[j+2],l=.26*r+.61*g+.13*b;
     const shade=Math.max(0,1-l/190),sun=Math.max(0,l-145)/110;
     // Violet ambient in the shadows, peach rim light and golden lamp highlights.
     data[j]=Math.round((r*.81+l*.16+34*shade+11*sun)/9)*9;
     data[j+1]=Math.round((g*.86+l*.1+28*shade+3*sun)/8)*8;
     data[j+2]=Math.round((b*.74+l*.14+61*shade+9)/9)*9;
   }
   c.putImageData(frame,0,0);
   const ctx=canvas.getContext('2d');
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(pixels,0,0,canvas.width,canvas.height);ctx.restore();
 }
 function roomArt(canvas,k){
   const slot=[0,1,3,4,5,2,6,7,8,9,10,11,12,13,14,15,16,17][k];
   const tile=slot%3,sheet=Math.floor(slot/3);
   const own=roomOverrides.get(k),asset=own||'apt'+sheet+'.png';
   if(!sources.has(asset)){
     const image=new Image();
     image.src='assets/pixel/'+asset;
     sources.set(asset,image)
   }
   const n=(8-Math.floor(k/2))*2+k%2+1;
   const img=sources.get(asset);canvas.dataset.roomArt=asset;
   function draw(){
     const w=img.naturalWidth,h=img.naturalHeight;
     const [a,b]=[[535,990],[532,988],[510,977],[535,990],[515,969],[534,990]][sheet];
     const t=own?0:[0,a+3,b+3][tile],bottom=own?h:[a-3,b-3,h][tile];
     const inHouse=canvas.closest('.flat');
     const width=inHouse&&!canvas.dataset.tour?Math.min(w,Math.ceil(inHouse.offsetWidth*devicePixelRatio*1.35)||320):w;
     if(canvas.dataset.painted&&canvas.width===width)return;
     canvas.width=width;canvas.height=Math.round((bottom-t)*width/w);
     const ctx=canvas.getContext('2d');
     ctx.imageSmoothingQuality='high';
     ctx.drawImage(img,0,t,w,bottom-t,0,0,width,canvas.height);
     window.evening?.dress(n,canvas);
     duskRoom(canvas);
     canvas.dataset.painted='yes';
   }
   if(canvas.closest('.flat')&&!canvas.dataset.watched){canvas.dataset.watched='1';new ResizeObserver(()=>requestAnimationFrame(()=>{if(img.naturalWidth&&canvas.offsetWidth)draw()})).observe(canvas.parentElement)}
   if((n===6||n===13)&&window.evening&&!evening.atlas.complete)
     evening.atlas.addEventListener('load',()=>{if(canvas.isConnected&&img.naturalWidth){delete canvas.dataset.painted;draw()}},{once:true});
   if(img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true})
 }
 function apartment(residents,r,side){
   const n=(8-r)*2+1+side,y=66+r*60;
   const label='Кв. '+n+' · '+(residents.map(i=>names[i]).join(' и ')||'Свободна');
   const art='<canvas width="156" height="68" aria-hidden="true"></canvas>';
   const figures=residents.map(i=>'<span class="resident" data-person="'+i+'" style="'+characterStyle(i)+'" title="'+names[i]+'"></span>').join('');
   return '<button class="flat" data-apt="'+n+'" aria-label="'+label+'" title="'+label+'" style="left:'+px(side?421:127)+';top:'+px(y+2)+'">'+art+figures+'</button>'+
     '<button class="frontDoor" data-door="'+n+'" aria-label="Дверь. '+label+'" title="'+label+'" style="left:'+px(side?392:265)+';top:'+px(y+11)+'"></button>'
 }
 find('.apartments').innerHTML=rooms.map((pair,r)=>pair.map((people,l)=>apartment(people,r,l)).join('')).join('');
 const roomCanvases=Array.from(host.querySelectorAll('.flat canvas'));
 roomCanvases.forEach(roomArt);
 window.paintTourRoom=(flat,full)=>{
   const canvas=flat.querySelector('canvas'),k=roomCanvases.indexOf(canvas);
   if(k<0)return;
   if(full)canvas.dataset.tour='true';else delete canvas.dataset.tour;
   roomArt(canvas,k);
 };
 const facadeWindows=[prepareFacade(find('.shell'),false),prepareFacade(find('.elevation'),true)];
 // Presence is semantic state, not an ambient effect. Keep it even when
 // motion is disabled or the user is visiting another room.
 window.setHouseWindowPresence=homes=>{
   for(const f of facadeWindows)for(const r of f.windows){
     const on=r.homes.some(n=>homes.has(n));
     if(r.on===on)continue;
     r.on=on;
     f.context.clearRect(r.x,r.y,r.w,r.h);
     f.context.drawImage(on?f.alt:f.base,r.x,r.y,r.w,r.h,r.x,r.y,r.w,r.h);
   }
 };
 const district=prepareDistrict(plot);
 let floor=0, selected=null;
 function aim(){
   const size=tower.offsetWidth;
   well.scrollTop=!floor?0:floor===1?well.scrollHeight:(96+(9-floor)*60)*size/676-well.clientHeight/2;
   const center=selected?(selected%2?191:485):338;
   well.scrollLeft=center*size/676-well.clientWidth/2
 }
 function zoom(f,number=null){
   floor=f;selected=number;visit.hidden=!selected;
   host.classList.toggle('overview',!floor);
   host.querySelectorAll('.chosen').forEach(el=>el.classList.remove('chosen'));
   who.textContent='';
   aim()
 }
  window.dfHouseOverview=()=>zoom(0);
  // Toolbar artwork and a local clock, active only in the house theme.
 const addIcon=(el,id)=>{
   if(el)el.insertAdjacentHTML('afterbegin',clubIcon(id));
 };
 const menu=document.getElementById('mainNav');
 menu.querySelectorAll('#sectionNav a').forEach(el=>addIcon(el,el.hash.slice(1)));
 const brand=menu.querySelector('.logo');
 brand.innerHTML='<span class="classicBrand">◐ dear friends</span><span class="yardBrand">'+clubIcon('home')+'dear friends</span>';
 window.dfIcon=id=>clubIcon(id)||clubIcon(({birthdays:'events',challenges:'street',wishlists:'help','sticker-studio':'stickers',fund:'more',receipts:'library',calendar:'events',photo:'gallery',heart:'help',sticker:'stickers',users:'home'})[id]||'more');
 brand.title='На главную · общий вид дома';
 brand.setAttribute('aria-label','На главную · общий вид дома');
 brand.addEventListener('click',()=>zoom(0));
 document.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&!event.defaultPrevented&&floor&&document.querySelector('#gate')?.hidden&&document.querySelector('#sectionWindow')?.hidden&&!document.querySelector('dialog[open]')&&!document.querySelector('#beast.on'))zoom(0);
 });
 const tray=document.createElement('div');
 tray.className='systemTray';
 tray.innerHTML='<button id="fx" type="button" aria-label="Звуки двора и интерфейса" aria-pressed="false" title="Включить звуки">'+clubIcon('mute')+'</button><time></time>';
 host.querySelector('.buildingBar').append(tray);
 const clock=tray.querySelector('time');
 const updateTime=()=>{const now=new Date();clock.textContent=now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});clock.title=now.toLocaleDateString('ru-RU',{dateStyle:'long'})};
 updateTime();setInterval(updateTime,15000);
 let context, courtyard, sounds=false;
 const toggle=tray.querySelector('button');
 function syncCourtyardSound(){
   if(!courtyard)return;
   const active=sounds&&!document.hidden&&document.documentElement.dataset.style==='house'&&host.classList.contains('overview')&&document.querySelector('#gate')?.hidden&&document.querySelector('#sectionWindow')?.hidden&&!document.querySelector('dialog[open]');
   courtyard.setActive(!!active);
 }
 const soundObserver=new MutationObserver(syncCourtyardSound);
 for(const element of [host,document.documentElement,document.querySelector('#gate'),document.querySelector('#sectionWindow')]){
   if(element)soundObserver.observe(element,{attributes:true,attributeFilter:['class','data-style','hidden']});
 }
 soundObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',syncCourtyardSound);
 window.addEventListener('pagehide',()=>courtyard?.setActive(false));
 window.addEventListener('pageshow',syncCourtyardSound);
 function playNotes(notes){
   if(!sounds||!context||document.documentElement.dataset.style!=='house')return;
   const start=context.currentTime;
   notes.forEach((f,i)=>{
     const voice=context.createOscillator(),level=context.createGain(),t=start+i*.068;
     voice.type='triangle';voice.frequency.value=f;
     level.gain.setValueAtTime(0,t);level.gain.linearRampToValueAtTime(.035,t+.008);
     level.gain.exponentialRampToValueAtTime(.0001,t+.22);
     voice.connect(level);level.connect(context.destination);voice.start(t);voice.stop(t+.23);
   });
 }
 toggle.addEventListener('click',()=>{
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio){toggle.disabled=true;return}
   if(!context){context=new Audio();if(typeof createCourtyardSound==='function')courtyard=createCourtyardSound(context)}
   if(context.state==='suspended'||context.state==='interrupted')context.resume().then(syncCourtyardSound).catch(()=>{});
   sounds=!sounds;toggle.setAttribute('aria-pressed',String(sounds));
   toggle.title=sounds?'Выключить звуки':'Включить звуки';
   toggle.innerHTML=clubIcon(sounds?'sound':'mute');
   syncCourtyardSound();
   playNotes([659,880,1175])
 });
 menu.addEventListener('click',e=>{if(e.target.closest('a,button'))playNotes([740,988])});
 // Visit any room at its original aspect ratio, retaining the positions on the main screen.
 const visit=find('#visit');
 const viewer=document.createElement('dialog');
 viewer.id='homeVisit';
 viewer.setAttribute('aria-labelledby','visitTitle');
 viewer.innerHTML=`<header class="visitHead">${clubIcon('home')}<strong id="visitTitle"></strong><button class="leaveRoom" title="Вернуться в дом" aria-label="Закрыть">×</button></header>
   <div class="visitScene"><canvas width="572" height="374" aria-hidden="true"></canvas><div class="characterHotspots"></div></div>
   <div class="roomStatus"></div><footer><button data-step="-1">◂ Предыдущая</button><button data-step="1">Следующая ▸</button></footer>`;
 document.body.append(viewer);
 const roomView=viewer.querySelector('canvas');
 const ordered=rooms.flat();
 let currentRoom=0,visitAnimation;
 function showRoom(k){
   currentRoom=(k+18)%18;
   const r=Math.floor(currentRoom/2), n=(8-r)*2+(currentRoom%2)+1;
   const family=ordered[currentRoom];
   viewer.querySelector('#visitTitle').textContent='Квартира № '+n+'  ·  '+(9-r)+' этаж';
   const canvas=roomView.cloneNode(false);
   viewer.querySelector('canvas').replaceWith(canvas);
   roomArt(canvas,currentRoom);
   const hotspots=viewer.querySelector('.characterHotspots');hotspots.replaceChildren();
   for(const i of family){const b=document.createElement('button');b.type='button';b.className='character-hotspot';b.style.cssText=characterStyle(i);b.dataset.character=tenants[i];b.title='Написать · '+names[i];b.setAttribute('aria-label',b.title);b.onclick=()=>charToDm(tenants[i]);hotspots.append(b)}

   viewer.querySelector('.roomStatus').innerHTML=family.length?family.map(i=>'<div><b>'+names[i]+'</b></div>').join(''):'Свободная квартира';
   window.clubLife?.visit(family);
   playNotes([523,784]);
   if(!viewer.open)viewer.showModal();
   visitAnimation?.stop();visitAnimation=window.evening?.play(n,canvas,'visitFx');
 }
 visit.addEventListener('click',()=>{if(selected)showRoom((9-Math.ceil(selected/2))*2+(selected-1)%2)});
 viewer.addEventListener('click',ev=>{
   const step=ev.target.closest('[data-step]');
   if(step)showRoom(currentRoom+Number(step.dataset.step));
   if(ev.target===viewer||ev.target.closest('.leaveRoom'))viewer.close()
 });
 viewer.addEventListener('keydown',e=>{
   if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();showRoom(currentRoom+(e.key==='ArrowRight'?1:-1))}
 });
 viewer.addEventListener('close',()=>{
   visitAnimation?.stop();visitAnimation=null;
   const r=Math.floor(currentRoom/2),n=(8-r)*2+currentRoom%2+1;
   zoom(9-r,n);const a=find('[data-apt="'+n+'"]');a.classList.add('chosen');who.textContent=a.getAttribute('aria-label');
   visit.focus({preventScroll:true})
 });
 host.querySelectorAll('.yardSide').forEach(el=>paintPlayground(el,el.dataset.side));
 const swingCanvas=host.querySelector('.yardSide[data-side="left"]'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let lastSwing=0;const swingStart=performance.now();
 function swingTick(){
   if(document.hidden||motion.matches||!host.classList.contains('overview')||!swingCanvas?.getClientRects().length){
     if(lastSwing&&swingCanvas){lastSwing=0;paintPlayground(swingCanvas,'left',0)}return
   }
   const seconds=((performance.now()-swingStart)/1000)%24;
   const shift=seconds<5?Math.round(3*Math.sin(seconds*2.7)*Math.sin(Math.PI*seconds/5)):0;
   if(shift!==lastSwing){lastSwing=shift;paintPlayground(swingCanvas,'left',shift)}
 }
 setInterval(swingTick,160);
 motion.addEventListener?.('change',swingTick);
 // Decorative windows are independent of real household presence.
 startAmbientWorld(host,motion,district);
 // Keep the cable and the birds in the clear strip above the roof on tall phones.
 const wire=document.createElement('canvas');
 wire.width=240;wire.height=52;wire.className='skyWire';
 wire.setAttribute('aria-hidden','true');
 plot.append(wire);
 const pen=wire.getContext('2d');
 function cables(x){return 21+Math.round(17*Math.sin(x*Math.PI/252)-x*.018)}
 for(let x=0;x<240;x++){
   pen.fillStyle='#393953';pen.fillRect(x,cables(x),1,1);
   pen.fillStyle='#464360';pen.fillRect(x,6+Math.round(16*Math.sin(x*Math.PI/286)),1,1)
 }
 function sparrow(x,direction){
   const y=cables(x)-9;
   const pixels=['....###...','...#####..','...######.','..######..','.#######..','########..','...####...','....#.#...','....#.#...'];
   pen.fillStyle='#25243d';
   pixels.forEach((row,i)=>[...row].forEach((v,j)=>{if(v==='#')pen.fillRect(x+(j-5)*direction,y+i,1,1)}))
 }
 sparrow(46,1);sparrow(65,-1);sparrow(182,-1);
 const night=['####.....','..####...','....###..','.....###.','......##.','......###','......###','......##.','.....###.','....###..','..####...','####.....'];
 pen.fillStyle='#ffe2ad';
 night.forEach((row,i)=>[...row].forEach((s,j)=>{if(s==='#')pen.fillRect(143+j,1+i,1,1)}));

 zoom(0);
 new ResizeObserver(aim).observe(well);
 host.addEventListener('click',ev=>{
   const b=ev.target.closest('button');
   if(b?.classList.contains('enter'))return zoom(1);
   if(!tower.contains(ev.target))return;
   const resident=ev.target.closest('.resident[data-person]');
   if(resident){
     const char=tenants[Number(resident.dataset.person)],email=msgr.charOf?.get(char);
     if(email&&email!==myEmail){charToDm(char);return}
   }
   const box=tower.getBoundingClientRect();
   const y=(ev.clientY-box.top)*676/box.height;
   const f=Math.min(9,Math.max(1,9-Math.floor((y-66)/60)));
   const apt=Number(b?.dataset.door||b?.dataset.apt);
   const number=apt;
   if(!number)return zoom(f);
   if(apt&&selected===apt)return visit.click();
   playNotes([587,784]);
   const a=find('[data-apt="'+number+'"]'),person=ev.target.closest('[data-person]');
   zoom(Math.ceil(number/2),number);
   a.classList.add('chosen');
   who.textContent=person?names[person.dataset.person]:a.getAttribute('aria-label')
 });
 // Architectural layers share a 676 x 676 pixel grid. The nine floors each
// occupy 60 rows, starting at y=66. Keep the two apartment openings per
// storey aligned with the interactive buttons in house.js.
// The foreground is drawn once, fully dark and fully lit, with identical architecture.
// Copy only the final glass area, including overlaid plants/rails, never the room art.
function prepareFacade(canvas,closed){
 const windows=[],base=document.createElement('canvas'),alt=document.createElement('canvas');
 for(const c of [base,alt])c.width=c.height=676;
 paintBuilding(base,closed,false,windows);paintBuilding(alt,closed,true);
 const context=canvas.getContext('2d');context.drawImage(base,0,0);
 return {canvas,windows,base,alt,context};
}

// Render the existing pixel-art district on a decorative, noninteractive layer.
// All coordinates are normalized to the 800×400 design reference, not viewport pixels.
function prepareDistrict(parent){
 const canvas=document.createElement('canvas');canvas.className='districtMotion';
 canvas.setAttribute('aria-hidden','true');canvas.hidden=true;parent.prepend(canvas);
 const image=new Image(),context=canvas.getContext('2d');
 const state={canvas,image,context,ready:false};
 image.onload=()=>{
   canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
   context.imageSmoothingEnabled=false;context.drawImage(image,0,0);
   state.ready=true;canvas.hidden=false;
 };
 image.src='assets/pixel/district.png';
 return state;
}
function startAmbientWorld(host,motion,district){
 const random=(a,b)=>a+Math.random()*(b-a);
 let nextWindow=performance.now()+random(3500,8500),lastFrame=0,wasActive=false;
 const altered=new Set();
 // Animate only sky above the trees/building silhouettes. The original
 // trees, ground and architecture remain pixel-identical and stationary.
 const clouds=[[68,58,312,65,19,97],[338,99,277,46,22,121],[545,35,255,68,16,143]];
 // Actual tiny background windows, paired with a neighbouring matching pane.
 // Coordinates in the original 1774×887 raster; only inner glass is copied.
 const distant=[
  [{x:58,y:294,w:8,h:18,fromX:58,fromY:342},{x:69,y:294,w:7,h:18,fromX:69,fromY:342}],
  [{x:58,y:342,w:8,h:18,fromX:58,fromY:294},{x:69,y:342,w:7,h:18,fromX:69,fromY:294}],
  [{x:1729,y:426,w:6,h:18,fromX:1729,fromY:378},{x:1740,y:426,w:5,h:18,fromX:1740,fromY:378}],
  [{x:1729,y:378,w:6,h:18,fromX:1729,fromY:426},{x:1740,y:378,w:5,h:18,fromX:1740,fromY:426}]
 ];
 const stars=[[27.06,15.33],[127.17,23.45],[234.5,9.47],[326.49,41.94],[366.18,24.8],[501.92,20.74],[517.25,16.23],[617.81,20.29],[665.16,50.51],[750.39,11.72],[735.96,32.47],[471.25,50.51],[165.5,54.11]];
 const starCycles=stars.map(()=>({period:random(17,42),phase:random(0,40)}));
 let starSky=null;
 function reset(){
   altered.clear();
   if(district.ready)district.context.drawImage(district.image,0,0);
   nextWindow=performance.now()+random(3500,8500);
 }
 function toggleWindow(){
   // Only the distant buildings have decorative, randomly changing windows.
   const key=distant[Math.floor(Math.random()*distant.length)];
   if(altered.has(key))altered.delete(key);else altered.add(key);
 }
 function drawDistrict(t){
   if(!district.ready)return;
   const {context:c,image,canvas}=district,sx=canvas.width/800,sy=canvas.height/400;
   c.setTransform(1,0,0,1,0,0);c.drawImage(image,0,0);
   if(!starSky)starSky=stars.map(([x,y])=>Array.from(c.getImageData(Math.round(x*sx)+5,Math.round(y*sy),1,1).data).slice(0,3));
   // Three horizontal bands per scan strip: compress/stretch the edges and
   // shift the middle of cloud banks without distorting any trees.
   function warp(region,phase){
     const [a,b,w,h,strength,period]=region,dx=strength*Math.sin(t*2*Math.PI/period+phase);
     const x=Math.round(a*sx),y=Math.round(b*sy),width=Math.round(w*sx),height=Math.round(h*sy);
     const edge=Math.round(width*.24),step=Math.max(2,Math.round(sy*2));
     for(let j=0;j<height;j+=step){
       const slice=Math.min(step,height-j),u=j/height;
       const amp=Math.min(1,Math.sin(Math.PI*u)*2);
       const shift=Math.round(dx*sx*amp);
       if(shift===0||edge+shift<1||edge-shift<1)continue;
       c.drawImage(image,x,y+j,edge,slice,x,y+j,edge+shift,slice);
       c.drawImage(image,x+edge,y+j,width-2*edge,slice,x+edge+shift,y+j,width-2*edge,slice);
       c.drawImage(image,x+width-edge,y+j,edge,slice,x+width-edge+shift,y+j,edge-shift,slice);
     }
   }
   clouds.forEach((r,i)=>warp(r,i*1.7));
   for(const panes of altered)for(const r of panes)c.drawImage(image,r.fromX,r.fromY,r.w,r.h,r.x,r.y,r.w,r.h);
   for(let i=0;i<stars.length;i++){
     const [x,y]=stars[i],{period,phase}=starCycles[i],p=((t+phase)%period)/period;
     if(p>.88){const pulse=Math.sin((p-.88)/.12*2*Math.PI),alpha=.5*Math.abs(pulse),rgb=pulse<0?starSky[i]:[255,244,215];c.fillStyle='rgba('+rgb.join(',')+','+alpha+')';c.fillRect(Math.round(x*sx),Math.round(y*sy),2,2)}
   }
 }
 function tick(){
   const active=!document.hidden&&!motion.matches&&host.classList.contains('overview')&&host.getClientRects().length>0&&!document.querySelector('dialog[open]');
   if(!active){if(wasActive)reset();wasActive=false;return}
   const now=performance.now();if(!wasActive)nextWindow=now+random(3500,8500);wasActive=true;
   if(now>=nextWindow){toggleWindow();nextWindow=now+random(4500,11000)}
   // Low frequency updates suit pixel art, and avoid full-speed background work.
   if(now-lastFrame>=140){lastFrame=now;drawDistrict(now/1000)}
 }
 setInterval(tick,160);
 motion.addEventListener?.('change',()=>{if(motion.matches)reset();else tick()});
 document.addEventListener('visibilitychange',tick);
}

function paintBuilding(canvas, closed, forceLight=false, windows=null) {
 const ctx=canvas.getContext('2d');
 const ink='#302d4c', shadow='#494461', rim='#ba99a0', glass='#51587d';
 let seed=93157;
 function roll(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 function pick(items){return items[roll(items.length)]}
 function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 function line(x,y,X,Y,c,size=1){
   const count=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
   for(let i=0;i<=count;i++)box(x+(X-x)*i/count,y+(Y-y)*i/count,size,size,c)
 }
 function grain(x,y,w,h,n){
   for(let i=0;i<n;i++)box(x+roll(w),y+roll(h),roll(3)+1,1,pick(['#fddcb122','#23273a22','#30273a14']))
 }
 function glow(x,y,r,color){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#ffb04500');
   box(x-r,y-r,2*r,2*r,g)
 }
 function panel(x,y,w,h,c){
   box(x,y,w,h,'#524e60');box(x+1,y+1,w-2,h-2,c);
   box(x+1,y+1,w-2,1,'#fce5cd42');box(x+1,y+1,1,h-2,'#ede2c129');
   box(x+w-2,y+2,1,h-3,'#201e3630');grain(x+1,y+2,w-4,h-4,Math.floor(w*h/21));
 }
 function windowUnit(x,y,w,h,lit,panes=3,homes=[]){
   // Slight differences in blinds and curtains help identify individual homes.
   const body=pick(['#ad96a0','#827992','#a799b0','#958797']);
   const sourceLit=lit, palette=roll(3);
   lit=forceLight;
   const colors=lit?[['#b46548','#ffc27b','#ffdd98'],['#b97552','#ffda96','#fff2c6'],['#8e624e','#dda56f','#ffc081']][palette]:[['#384061','#53617e','#8d8ca0'],['#383c51','#5c5b6b','#827481'],['#323852','#475678','#797992']][palette];
   if(windows){
     const m=ctx.getTransform(),left=m.a<0?m.e-x-w:m.e+x;
     windows.push({x:left,y,w,h,homes,on:false});
   }
   box(x-2,y-2,w+4,h+5,'#ae96ab');box(x-2,y-2,w+4,h+4,shadow);box(x-1,y-1,w+2,h+2,ink);
   box(x,y,w,h,body);box(x+2,y+2,w-4,h-4,colors[0]);
   const inset=roll(6)+1, curtain=sourceLit?roll(2):inset%2;
   box(x+2,y+2+inset,w-4,h-4-inset,colors[1]);
   box(x+2,y+2+inset,w-4,1,colors[2]);
   if(lit){
     box(x+w-11,y+3,6,h-5,'#7c3e4860');box(x+2,y+3,4,h-5,'#813f4759');
     if(curtain)box(x+w-8,y+3,1,h-5,colors[0]);
   }else{
     for(let p=0;p<3;p++)line(x+4+p*6,y+h-5,x+15+p*6,y+5,'#c5bdda26',2);
     box(x+2,y+h-7,w-4,5,'#313b5688')
   }
   if(roll(3)){
     const a=x+roll(w-12)+4;box(a,y+h-6,5,4,'#46303d');
     for(let i=0;i<6;i++)line(a+2,y+h-6,a-2+roll(9),y+h-7-roll(6),'#384237');
   }
   if(w>=37&&inset===5){
     for(let j=0;j<9;j+=2)box(x+2,y+2+j,w-4,1,'#716674aa')
   }
   if(w>=37&&inset===3){
     box(x+2,y+2,5,h-4,'#844758bb');box(x+w-7,y+2,5,h-4,'#723e50bb');
     box(x+3,y+2,1,h-4,lit?'#ffb27b66':'#655d7959')
   }
   if(lit&&w>=37&&inset<3){
     box(x+Math.floor(w/2),y+2,1,6,'#a16a49');box(x-3+Math.floor(w/2),y+8,7,2,'#fff5ce')
   }
   for(let i=1;i<panes;i++){const u=x+Math.floor(w*i/panes);box(u-1,y,1,h,shadow);box(u,y,2,h,body)}
   box(x+1,y+1,w-2,2,'#201e3433');
   box(x-3,y+h+1,w+6,1,rim);box(x-3,y+h+2,w+6,2,'#49435a');
 }
 function ac(x,y){
   box(x+1,y+2,17,11,shadow);box(x,y,16,10,'#c9bfaf');box(x+1,y+1,14,8,'#918d92');
   box(x+2,y+2,6,6,'#535265');box(x+4,y+3,2,4,'#726e78');
   for(let i=0;i<3;i++)box(x+10,y+2+i*2,4,1,'#535262')
 }
 function loggia(x,y,n,home){
   const open=n%4===0||n===7, c=pick(['#848696','#aa988f','#99827c','#858695','#a59483']);
   box(x-7,y,5,60,'#29223644');box(x-5,y,3,60,'#29223638');
   box(x-3,y,63,60,'#2a2a3e');box(x,y+3,57,51,'#524557');
   if(open){
     windowUnit(x+9,y+8,37,29,n%3===0,2,[home]);
     if(n%2){
       line(x,y+11,x+54,y+13,ink);
       for(let p=0;p<4;p++)box(x+4+p*13,y+12,9,10+roll(9),pick(['#d0c0af','#697786','#955b54']))
     }else{
       for(let p=0;p<10;p++)box(x+1+roll(18),y+18+roll(12),5,7,pick(['#7b8250','#3d4c42','#667042']))
     }
   }else{
     windowUnit(x+1,y+4,55,31,n%3===1,4,[home]);
     for(let p=0;p<4;p++)box(x+1+14*p,y+11,13,1,'#827c7d');
   }
   box(x-2,y+34,61,23,c);box(x-2,y+33,61,2,'#b79caa');
   if(n%3===2){
     for(let p=1;p<57;p+=3)box(x+p,y+36,1,19,'#26273846')
   }else{
     for(let p=0;p<3;p++)panel(x-1+20*p,y+36,20,20,c)
   }
   box(x-4,y+56,65,4,ink);box(x-4,y+56,65,1,'#cabaae');
   box(x-1,y+3,59,3,'#201e343d');
   if(n===10||n===13){
     line(x+42,y+42,x+50,y+30,ink,2);
     for(let j=-7;j<=7;j++){
       const z=Math.round(Math.sqrt(49-j*j)*.72);
       box(x+50-z+Math.floor(j/3),y+30+j,z*2+2,1,'#494553');
       box(x+50-z+Math.floor(j/3),y+30+j,z*2,1,'#bab5ae')
     }
     line(x+50,y+30,x+58,y+25,'#665966');box(x+57,y+23,3,3,ink)
   }
   if(n%5===1){
     box(x+28,y+30,22,6,'#87483a');
     for(let p=0;p<22;p++)box(x+27+roll(22),y+24+roll(8),3,3,pick(['#414e36','#76824f','#c89565','#c87368']))
   }
 }
 function wing(x,y,n){
   // The former outer window column is gone. One irregular balcony/window bay remains.
   const bay=x+62;
   const variants=['window','glazed','open','window','open','glazed','window','window','open','glazed','window','open','glazed','open','window','glazed','open','window'];
   const kind=variants[(n-1)%variants.length];
   panel(bay,y,60,60,pick(['#867998','#968196','#857994','#807593']));
   if(kind==='window'){
     const w=29+(n%3)*7,h=29+(n%2)*5;
     windowUnit(bay+Math.round((60-w)/2)+(n%3-1)*3,y+10+(n%3)*2,w,h,[3,6,8,11,15,18].includes(n),n%3+2,[n]);
     if(n%4===0)ac(bay+8,y+46);
     if(n%5===1){box(bay+19,y+44,27,3,'#63544d');for(let i=0;i<8;i++)box(bay+21+roll(24),y+39+roll(6),3,3,pick(['#777b56','#a38b67','#786356']))}
   }else if(kind==='glazed'){
     loggia(bay,y,n%4===0?n+1:n,n);
   }else{
     // A shallow, open balcony with independent railing, locally repaired paint and plants.
     box(bay+4,y+4,52,48,'#564e57');windowUnit(bay+12,y+9,35,29,n%3===0,2,[n]);
     box(bay+1,y+38,58,2,'#bdb2a4');box(bay+1,y+39,58,2,'#5c5960');
     for(let k=3;k<57;k+=6)box(bay+k,y+39,1,16,'#3c4650');
     box(bay+1,y+55,58,4,'#615662');box(bay+1,y+55,58,1,'#c7b9aa');
     if(n%2){box(bay+7,y+49,10,6,'#946d5a');for(let k=0;k<8;k++)box(bay+8+roll(9),y+42+roll(7),3,3,pick(['#627353','#87916a','#ac9b72']))}
     else {line(bay+7,y+24,bay+51,y+28,'#797779');for(let k=0;k<3;k++)box(bay+10+k*11,y+25+k,7,9,pick(['#b9a59b','#788394','#969b82']))}
   }
   box(bay,y,2,60,'#514b55');box(bay+2,y,1,60,'#bdb1a5');
 }
 function roof(){
   // Lift housing, ventilation stacks, television aerials and parapet.
   for(const [x,w,h] of [[85,48,13],[156,23,9],[265,28,12],[465,33,16],[577,45,11]]){
     panel(x,53-h,w,h+4,'#7a727a');box(x-2,50-h,w+4,4,ink);box(x-2,50-h,w+4,1,'#a4a1ad');
     for(let u=3;u<w-3;u+=6)box(x+u,55-h,4,4,'#36374c')
   }
   panel(289,20,99,36,'#91868a');panel(388,20,15,36,'#635b6b');
   box(285,17,122,5,ink);box(285,17,122,1,'#cdc2bb');
   for(let i=0;i<2;i++)for(let k=0;k<6;k++)box(302+i*25,28+k*3,17,2,'#3c3a47');
   box(367,30,13,23,shadow);box(369,32,9,21,'#706971');box(393,14,2,3,'#ee725f');
   for(const [x,y] of [[53,18],[228,32],[443,27],[599,10]]){
     line(x,y+10,x-14,55,'#484052');line(x,y+10,x+16,55,'#484052');box(x,y,2,54-y,ink);
     box(x-12,y+5,26,1,ink);box(x-6,y+10,14,1,ink);
     for(let j=-10;j<13;j+=5)box(x+j,y+3,1,5,ink);
   }
   for(let i=8;i<668;i+=26)box(i,45,1,11,ink);
   box(8,45,659,1,ink);box(8,50,659,1,ink);
   for(let i=0;i<11;i++)panel(8+i*60,55,60,11,'#817d87');
   box(4,53,668,3,ink);box(4,53,668,1,'#c5b5af');box(4,64,668,3,'#363445');
   for(let i=0;i<10;i++)box(36+i*65,58,8,4,'#484154')
 }
 function entranceDoor(x,y,n){
   // Different generations of doors: timber, lacquer, olive steel, leather and veneer.
   const doors=[['#886047','#bd9065','wood'],['#687568','#829282','metal'],['#695252','#986b62','padded'],['#8d846f','#bcad93','panels'],['#4d5668','#78818b','metal'],['#785849','#a87c65','wood']];
   const [door,trim,kind]=doors[(n-1)%doors.length];
   box(x-1,y-1,24,44,'#392f34');box(x,y,22,43,trim);
   box(x+1,y+1,20,42,'#2e2831');box(x+2,y+2,18,40,door);
   box(x+3,y+3,16,1,'#ffffff25');
   if(kind==='wood'){
     for(let k=0;k<3;k++){const a=x+4+k*5;line(a,y+4,a+roll(3)-1,y+39,'#543e394d');line(a+1,y+5,a+1,y+39,'#e1ba7d24')}
     box(x+5,y+7,12,10,'#49362e45');box(x+6,y+8,10,8,door);
     box(x+5,y+27,12,10,'#49362e45');box(x+6,y+28,10,8,door);
   }else if(kind==='panels'){
     for(const k of [6,17,28]){box(x+4,y+k,14,9,'#4e473f');box(x+5,y+k+1,12,7,trim);box(x+6,y+k+2,10,5,door)}
   }else if(kind==='padded'){
     for(let k=5;k<39;k+=8){line(x+4,y+k,x+17,y+k+5,'#352f3699');line(x+17,y+k,x+4,y+k+5,'#b384774d');box(x+10,y+k+3,1,1,'#d7ad8a')}
   }else{
     box(x+4,y+5,14,34,'#343c431f');box(x+4,y+5,14,1,'#c0c4b740');box(x+17,y+5,1,34,'#30363e66');
     if(n%4===0){box(x+6,y+30,9,4,'#b0a09055');grain(x+6,y+30,9,4,6)}
   }
   box(x+10,y+17,2,1,'#c7af78');box(x+(n%2?15:3),y+23,4,2,n%2?'#d7ad6c':'#b8beb9');
   box(x-1,y+43,24,2,'#4e3834');box(x+1,y+44,19,1,'#967356')
 }
 function lobby(y,f){
   ctx.save();ctx.translate(256,y);
   box(0,0,164,60,'#514c51');
   const paints=[['#c8b49a','#687c6e'],['#beb8a0','#617b84'],['#c5b7a0','#7e706b'],['#c2baa7','#727d6a'],['#c7b9a8','#68767f'],['#c1b19b','#8b7b62'],['#cdbb9e','#5e756b'],['#cbc1ab','#727b82'],['#c8b6a3','#847a70']];
   const [upper,lower]=paints[f-1];
   box(3,2,158,51,upper);box(3,27,158,26,lower);box(3,26,158,2,'#4f544f');
   // Uneven layers of old corridor paint, exposed plaster and local touch-ups.
   for(let k=0;k<16;k++){const xx=5+roll(149),yy=8+roll(42),ww=3+roll(13),hh=1+roll(4);box(xx,yy,Math.min(ww,160-xx),hh,pick(['#f3e5cb22','#655b5129','#d5d1b53b','#514c4524']));}
   if(f===2||f===5||f===8){line(77,30,87,32,'#d4c6a755',2);line(76,31,76,45,'#9b998373',2);box(75,45,11,2,'#c2b79a44')}
   // A little hand-drawn heart / tag on the wall; not repeated on every landing.
   if(f===4||f===7){const c=f===4?'#806061':'#4c6874';line(77,12,79,10,c);line(79,10,82,12,c);line(82,12,85,10,c);line(85,10,87,12,c);line(87,12,82,17,c);line(82,17,77,12,c);line(75,20,89,18,c);}
   if(f===3||f===9){box(75,8,10,12,'#8e8879');box(76,9,8,10,'#ded4b5');line(77,12,82,12,'#9c8b79');line(77,15,82,15,'#9c8b79')}

   box(3,51,158,2,'#394143');box(2,53,160,5,'#867b71');box(2,55,160,2,'#ac9480');
   box(3,2,158,5,'#483b3d66');box(3,7,158,3,'#49373926');
   box(0,0,3,60,'#39313a');box(161,0,3,60,'#39313a');
   grain(4,4,155,47,210);
   // Automatic lift, paired leaves, indicator and call button.
   box(33,8,36,47,'#41383466');box(34,9,34,46,'#312e37');box(35,10,32,44,'#aba398');
   box(36,12,30,42,'#413e45');box(37,13,28,40,'#747372');
   box(38,13,2,40,'#8e8881');box(51,13,1,40,'#3f3d42');box(52,13,1,40,'#93918b');
   box(45,5,12,5,'#332d31');box(50,6,2,3,'#f99e61');
   box(37,13,28,2,'#42383c66');box(36,52,30,1,'#b7b0a2');box(36,54,30,1,'#3b3a42');
   grain(37,16,24,34,22);
   box(69,32,4,8,'#393738');box(70,34,2,2,'#f7cd8b');
   if(f>1){
     box(94,2,36,23,'#4e4750');box(95,3,34,21,'#c4b8aa');box(97,5,30,17,'#637493');
     for(let k=0;k<6;k++){
       const z=(k*7+f*3)%8;
       box(97+5*k,12+z,5,10-z,'#444a60');
       if(z<6)box(98+5*k,16+z,2,1,'#eca76d')
     }
     box(111,4,2,19,'#c4b8aa');box(95,9,33,1,'#cec0a9');box(93,24,38,1,'#edd0ab');
   }else{
     for(let q=0;q<3;q++)for(let v=0;v<6;v++){
       box(81+v*7,12+q*7,7,7,ink);box(81+v*7,12+q*7,6,6,'#76847f');box(82+v*7,13+q*7,4,1,'#37343a')
     }
   }
   for(const a of [9,136]){
     entranceDoor(a,11,2*f-(a===9?1:0));
     // Distinct door mats; dim, uneven fixtures rather than uniform glowing lamps.
     const mat=pick(['#69665b','#8d6958','#546b64','#847365']);box(a+2,54,18,3,mat);for(let z=0;z<4;z++)box(a+4+z*4,55,2,1,'#413e3a65');
     if((f+(a===9?0:1))%3!==0){box(a+6,4,10,3,'#665d51');box(a+7,5,8,1,'#d6c19a');glow(a+11,7,10,'#d5a96c2d')}
   }
   if(f===1||f===6){box(74,49,10,5,'#806452');for(let k=0;k<8;k++)box(73+roll(13),41+roll(8),3,3,pick(['#657354','#87936a','#a09b69']))}

   // Reflected skylight under the slab, with an amber pool under each landing lamp.
   const sky=ctx.createLinearGradient(0,0,0,57);
   sky.addColorStop(0,'#262043df');sky.addColorStop(.38,'#4b476d85');sky.addColorStop(1,'#302b55a1');
   box(0,0,164,58,sky);
   const lampX=[0,78,82,21,145,78,20,147,78,19][f];
   glow(lampX,14,f%3===0?38:29,f===5?'#ffac6444':'#ffb35a9c');
   box(lampX-6,7,12,4,'#544156');box(lampX-5,8,10,2,'#eda36b');box(lampX-3,8,6,2,'#ffecad');
   box(3,56,158,2,'#35314f');box(lampX-12,54,24,1,'#f8ae6c66');
   ctx.restore()
 }
 function steps(){
   // Two concrete flights and broad intermediate landings, with iron rails and visible depth.
   // A consistent switchback layout is architecturally credible without identical glowing strips.
   function flight(ax,ay,bx,by,back){
     const fill=back?'#595371':'#79718a',edge=back?'#83788e':'#c5a398',shade=back?'#37334b':'#4a445d';
     ctx.fillStyle=shade;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.lineTo(bx,by+5);ctx.lineTo(ax,ay+7);ctx.closePath();ctx.fill();
     const n=7,sgn=bx>ax?1:-1;
     for(let k=0;k<n;k++){
       const xx=ax+(bx-ax)*k/n, yy=ay+(by-ay)*k/n;
       const w=Math.ceil(Math.abs(bx-ax)/n)+1;box(sgn===1?xx:xx-w,yy-3,w,5,fill);box(sgn===1?xx:xx-w,yy-3,w,1,edge);box(sgn===1?xx:xx-w,yy+1,w,1,shade);
       if(k%2===0)box(xx,yy-13,1,13,back?'#4b4358':'#37344f');
     }
     box(bx,by-13,1,13,'#394744');line(ax,ay-14,bx,by-14,back?'#544960':'#39324c',2);
   }
   for(let f=1;f<=8;f++){
     const y=66+(9-f)*60+55;
     // Rear run starts at lower landing, forward run passes back to upper landing.
     box(332,y-3,13,6,'#69627a');box(332,y-3,13,1,'#bcb3a3');
     flight(342,y,382,y-30,true);
     box(380,y-33,13,6,'#625974');box(380,y-33,13,1,'#c0b5a2');
     flight(382,y-30,342,y-60,false);
     box(331,y-63,17,6,'#929187');box(331,y-63,17,1,'#c9c1b0');
     // Straight landing rail with a deliberately simple vertical picket pattern.
     box(381,y-46,11,2,'#39334c');for(let k=0;k<3;k++)box(382+k*4,y-44,1,12,'#413951');
   }
 }
 function streetFacade(y,f){
   for(const x of [126,191,420,485]){
     panel(x,y,65,60,pick(['#a49ba0','#948e96','#9f9699']));
     windowUnit(x+11,y+12,42,31,roll(5)<2,3,[x<338?2*f-1:2*f]);
     if(roll(7)===0)ac(x+42,y+46)
   }
   panel(256,y,43,60,'#726973');panel(299,y,78,60,'#776d76');panel(377,y,43,60,'#726973');
   box(297,y,3,60,'#484250');box(377,y,3,60,'#484250');
   windowUnit(316,y+13,44,32,f%3!==0,3,[2*f-1,2*f]);
   box(256,y,4,60,'#554f59');box(415,y,5,60,'#ab9894');
   for(const x of [267,393])for(let u=0;u<3;u++)box(x+u*5,y+12,2,37,'#4e4b59')
 }
 function bench(x,y){
   box(x-4,y+20,77,3,'#2323367d');
   for(const p of [x+4,x+57]){
    box(p,y,4,22,ink);box(p+3,y+12,2,10,'#48605a');box(p-1,y+20,8,2,ink)
   }
   for(const a of [0,5,12]){
     box(x,y+a,66,4,'#402d32');box(x,y+a,66,3,'#92543e');box(x,y+a,66,1,'#dfa66d');
     for(const p of [x+5,x+58])box(p,y+a+1,2,1,'#54383b')
   }
   box(x-1,y+14,68,1,'#cf8352')
 }
 function shrubs(x,y,w,h){
   for(let i=0;i<w;i++){
     const px=x+roll(w),ph=roll(h),py=y-ph;
     box(px,py,4,ph+1,'#323b39');
     for(let k=0;k<6;k++)box(px-4+roll(9),py+roll(7),3,3,pick(['#42503c','#637049','#4a593d','#364235','#777848']))
   }
   for(let j=0;j<w/2;j++)box(x+roll(w),y-roll(6),2,2,pick(['#878b50','#af805e','#c77c7c','#dbbc89','#475238']))
 }
 function street(){
   box(64,606,548,22,'#544f5a');
   for(let i=0;i<9;i++)panel(68+i*60,606,60,21,'#74707b');
   for(let i=0;i<6;i++){
     const x=88+84*i;box(x,610,23,9,'#aca19a');box(x+1,611,21,7,'#292938');
     for(let j=2;j<21;j+=3)box(x+j,611,1,7,'#615964')
   }
   box(63,605,550,3,'#353444');box(65,608,546,6,'#332b4244');
   box(0,627,676,18,'#727073');box(0,645,676,5,'#45404c');box(0,645,676,1,'#a49b91');
   grain(3,628,665,15,1200);
   for(const x of [1,388]){
     box(x,632,287,12,'#414d3e');grain(x,634,280,8,300);
     shrubs(x+4,633,80,22);shrubs(x+174,633,105,19);
     bench(x+93,615)
   }
   box(282,581,112,48,'#29293565');box(290,582,96,44,'#78665e');box(296,582,84,44,'#b08c6b');
   box(319,581,38,47,ink);box(322,584,32,43,'#49444a');box(323,586,29,39,'#3e3b41');
   box(344,586,1,39,ink);box(339,603,2,10,'#c4b8a5');
   box(311,596,5,12,ink);box(312,597,3,3,'#8ab59d');
   for(let i=0;i<3;i++){box(312,601+2*i,3,1,'#928887')}
   box(300,586,15,9,'#b8b2a1');box(301,587,13,7,'#293b53');
   box(303,588,1,5,rim);box(305,590,2,1,rim);box(308,588,1,5,rim);box(310,588,3,5,rim);
   box(311,589,1,1,ink);box(311,591,1,1,ink);
   box(364,596,13,16,'#40343a');box(365,597,11,14,'#5d5754');
   box(366,598,5,8,'#ded1ac');box(372,599,3,4,'#91a7ac');box(370,605,5,5,'#b2856d');
   box(285,572,106,9,ink);box(284,572,108,2,'#c2af9e');box(285,574,106,4,'#847981');
   box(291,581,94,5,'#281e2e33');
   box(332,581,12,3,'#ffea9c');glow(338,585,46,'#ffb95a9c');
   for(let i=0;i<4;i++){box(303-3*i,625+i*4,70+i*6,4,'#4d4952');box(303-3*i,625+i*4,70+i*6,2,'#b1a195')}
   for(const x of [299,375]){box(x,607,2,26,ink);box(x,607,2,21,'#5d5056');line(x,608,x+(x<338?-8:8),616,ink,2)}
   for(let x=0;x<676;x+=18)box(x,646,9,2,'#b4b1a451');
 }
 // Draw both elevations with the same side panels.
 for(let i=0;i<9;i++){
   const y=66+i*60,f=9-i;
   wing(4,y,2*f-1);
   ctx.save();ctx.translate(676,0);ctx.scale(-1,1);wing(4,y,2*f);ctx.restore()
 }
 for(let i=0;i<9;i++){
   const y=66+i*60;
   if(closed)streetFacade(y,9-i);
   else{
     for(const x of [126,420]){
       box(x,y,130,60,ink);box(x,y,130,1,'#aea097');box(x,y+57,130,1,'#c2ad92')
     }
     lobby(y,9-i)
   }
 }
 if(!closed)steps();
 ctx.save();ctx.translate(62,0);ctx.scale(552/676,1);roof();ctx.restore();
 // Cool shade under the projecting edge of each precast slab.
 for(let i=0;i<9;i++){
   const y=66+i*60;
   for(const x of [66,550]){
     box(x,y,60,4,'#34345027');box(x,y,60,1,'#332b4361')
   }
 }
 street();
 // Late sunlight catches the projecting edges and the west-facing balconies.
 ctx.save();ctx.globalCompositeOperation='source-atop';
 for(const [x,w] of [[63,64],[549,64]]){
   const shade=ctx.createLinearGradient(0,55,0,610);
   shade.addColorStop(0,'#5a508239');shade.addColorStop(.58,'#72537447');shade.addColorStop(1,'#2828468f');
   box(x,54,w,555,shade);
   for(let floor=0;floor<9;floor++){
     const y=66+floor*60;
     box(x,y,w,6,'#231d413a');box(x,y,w,2,'#211d4259');
     box(x+3,y+57,w-6,1,'#f1aba863');
     for(let i=0;i<34;i++){
       const u=x+roll(59),v=y+roll(55);
       box(u,v,1+roll(4),1+roll(3),pick(['#29234521','#f9b39817','#3427481f']));
     }
   }
 }
 box(65,57,2,547,'#ffb59888');box(67,63,2,543,'#ffd09835');
 box(607,55,5,551,'#231b4359');
 box(0,0,676,66,'#54497456');
 box(65,53,545,1,'#f5ad95');
 for(let i=0;i<9;i++){
   const y=66+i*60;
   box(125,y,427,2,'#2d2946');box(126,y+58,130,1,'#916f81');box(420,y+58,130,1,'#916f81');
 }
 ctx.restore();
 // Looped aerial leads, rain pipes and irregular joints in the precast concrete.
 for(const [a,b,y,fall] of [[104,247,35,10],[413,554,30,13],[104,247,37,12]]){
   for(let i=a;i<=b;i++)box(i,y+fall*Math.sin(Math.PI*(i-a)/(b-a)),1,1,'#393450');
 }
 for(const x of [122,550]){
   box(x,61,5,544,'#292645');box(x+1,61,3,544,'#695e7b');box(x+1,61,1,544,'#b795a4');
   for(let y=69;y<601;y+=30){box(x-1,y,7,2,'#3b3552');box(x,y,4,1,'#977c90')}
 }
 glow(338,594,39,'#ffac593b');
 // A row of worn paving stones connects the last riser to the street.
 for(let y=642;y<662;y++){
   const half=44+Math.floor((y-642)*.65);
   box(337-half,y,2*half+2,1,y===661?'#302e46aa':'#554e60');
   box(339-half,y,2*half-2,1,y%6?'#796d78':'#504c62');
   if(y%6===1)box(338-half,y,2*half,1,'#9b8489');
   for(let j=0;j<4;j++)box(338-half+roll(half*2),y,roll(3)+1,1,'#aba1a337');
   box(338+(Math.floor(y/6)%2?10:-10),y,1,1,'#484055');
 }
 glow(338,634,31,'#ffb25d35');
 // Broken paving, blade clusters and narrow shadows tie the step to the path.
 for(let i=0;i<270;i++){
   const x=roll(676);
   if(x>284&&x<392)continue;
   box(x,643+roll(8),roll(5)+1,1,pick(['#3a354eca','#5c5b518c','#92806f82']));
 }
 for(const x of [0,391]){
   for(let i=0;i<130;i++){
     const u=x+roll(282),h=1+roll(7);
     line(u,643,u+roll(5)-2,643-h,pick(['#626b42','#444958','#8e8050','#303849']));
   }
 }
}

 // Hand-drawn 16-pixel toolbar artwork. Dots are transparent.
function clubIcon(name) {
  const colors = {
    '#':'#333744', w:'#fffdf3', i:'#dce7f1', s:'#a9bace', S:'#697b96',
    a:'#a5eaff', b:'#59b7f2', B:'#347ad1', n:'#245295',
    l:'#d6f89d', g:'#91d95e', G:'#4ca858', t:'#2c7750',
    y:'#fff39a', Y:'#ffcf52', o:'#ed9636', O:'#aa5a2a',
    p:'#ffada3', r:'#fb625b', R:'#cf3546', m:'#8c2443',
    v:'#bc89ee', V:'#8050ad', k:'#ffdaac', K:'#df935b'
  };
  const speaker = [
    '................',
    '................',
    '.......##.......',
    '......#w#.......',
    '.....#wi#.......',
    '.####wis#.......',
    '#wwwwiis#.......',
    '#iss#isS#.......',
    '#sss#isS#.......',
    '#SSS#ssS#.......',
    '.####SsS#.......',
    '.....#SS#.......',
    '......#S#.......',
    '.......##.......',
    '................',
    '................'
  ];
  const art = {
    birthdays: [
      ".....o....o.....",
      "....oYo..oYo....",
      ".....#....#.....",
      "....#b#..#b#....",
      "....#b#..#b#....",
      "..############..",
      ".#wwwwwrwwwwww#.",
      ".#wiwiwwwiwwwi#.",
      ".#kiKikwkikwiK#.",
      ".#kkKkkKkkkKkk#.",
      ".#ppprpprpprpr#.",
      ".#wwwwwwwwwwwi#.",
      ".#KKKKKKKKKKKK#.",
      "#iiiiiiiiiiiiis#",
      ".##############."
    ],
    challenges: [
      "...##########...",
      "..#wyyyyyyyyY#..",
      "##owYYyyyyYYoO##",
      "#y#yYYoYYoYYo#Y#",
      "#Y#yYYooooYYo#o#",
      ".#oyYYoooYYYoO#.",
      "..##yYYoYYYo##..",
      "....#yYYYYo#....",
      ".....##oo##.....",
      "......#Yo#......",
      ".....#yYYo#.....",
      "....########....",
      "...#SOyyyyOS#...",
      "...#SSooooSS#...",
      "..############.."
    ],
    wishlists: [
      "...###....###...",
      "..#yYY#..#yYY#..",
      "..#Yooy##yooY#..",
      "...##yYYYYy##...",
      ".##############.",
      "#pprrryYYyrrrrR#",
      "#rrrrryYYyrrrRR#",
      ".##############.",
      ".#pppryYYyrrrR#.",
      ".#prrryYYyrrrR#.",
      ".#prrryYYyrrrR#.",
      ".#prrryYYyrrrR#.",
      ".#RRRRyYYyRRRm#.",
      ".##############."
    ],
    fund: [
      ".....#####......",
      "....#yyYYo#.....",
      "....#yYoYo#.....",
      ".....#####......",
      "..###pppp###.##.",
      ".#ppprrrrppp#p#.",
      "#ppppppppppppr#.",
      "#pppppppppp#pp##",
      "#rppppppppppppr#",
      "#rppppppppppRpr#",
      ".#rrpppppppppr#.",
      "..#rrrrrrrrrr#..",
      "..#pr######pr#..",
      "..###.....###..."
    ],
    receipts: [
      "..############..",
      "..#wwwwwwwwwi#..",
      "..#wGGGGwwwwi#..",
      "..#wwwwwwwwwi#..",
      "..#wSSSSwwSSi#..",
      "..#wwwwwwwwwi#..",
      "..#wSSSSSwSSi#..",
      "..#wwwwwwwwwi#..",
      "..#wSSSwwwSSi#..",
      "..#wwwwwwwwwi#..",
      "..#wssssssssi#..",
      "..#wwwwwwGGGi#..",
      "..#wwwwwwwwwi#..",
      "..#ii#ii#ii#i#..",
      "...##.##.##.#..."
    ],

    home: [
      '................',
      '.......##.###...',
      '......#pr##i#...',
      '.....#pprR#s#...',
      '....#pprrrRR#...',
      '...#pprrRrrRR#..',
      '..#pprRyyRrrRR#.',
      '.#rrRyywwyyRrRm#',
      '.###ywwwwwyy###.',
      '...#wwwwwwyk#...',
      '...#w###w##k#...',
      '...#w#abw#Ok#...',
      '...#y#BBw#Yk#...',
      '...#kykyk#Ok#...',
      '...##########...',
      '................'
    ],
    chat: [
      '................',
      '..########......',
      '.#wwwwwwwa#.....',
      '#waaaaaaabb#....',
      '#waBBBBbaab#....',
      '#waaaaaabbb#....',
      '#abbb########...',
      '.#bB#wwwwwwwl#..',
      '..##wlllllllgG#.',
      '..#BwltltltlgG#.',
      '..##llggggggGG#.',
      '....#gGGGGGGGt#.',
      '.....######Gt#..',
      '...........#G#..',
      '............##..',
      '................'
    ],
    library: [
      '................',
      '...###########..',
      '..#ppprrrrrrrR#.',
      '..#rR#wwwwwww#..',
      '..#RR#iissiii#..',
      '...#mmRRRRRRRR#.',
      '..############..',
      '.#llggggggggG#..',
      '.#Gg#wwwwwwi#...',
      '.#Gt#isiiisi#...',
      '..#ttGGGGGGGG#..',
      '..#############.',
      '.#aabB#wwwwww#..',
      '.#bBBn#iiisii#..',
      '..#nnBBBBBBBBB#.',
      '...###########..'
    ],
    gallery: [
      '................',
      '................',
      '################',
      '#wwwwwwwwwwwwww#',
      '#wBbbbbbbbyybbS#',
      '#wbbbaaaaywyybS#',
      '#waawwaaaayybaS#',
      '#wawilgwaaaaaaS#',
      '#walgGGgaaatgaS#',
      '#wlgGGtGGatGGtS#',
      '#wgGttggggggGGs#',
      '#wtGGGggGGGGtts#',
      '#wiiiiiiiiiiiis#',
      '################',
      '................',
      '................'
    ],
    events: [
      '....##....##....',
      '...#wi#..#wi#...',
      '..##is####is##..',
      '.#rpSSppppSSpr#.',
      '.#rrRRrrrrRRrR#.',
      '.#RRRRRRRRRRRm#.',
      '.#wwwwwwwwwwws#.',
      '.#w##w##w##wri#.',
      '.#wwwwwwwwwwwi#.',
      '.#wSSwSSwSSwri#.',
      '.#wwwwwwwwwwwi#.',
      '.#wSSwSSwwiiis#.',
      '.#wwwwwwwiiSS#..',
      '.#isssssssSS#...',
      '..##########....',
      '................'
    ],
    help: [
      '................',
      '................',
      '...####..####...',
      '..#pppr##prrr#..',
      '.#pwwprrrprrrR#.',
      '.#pwprrrrrrrrR#.',
      '.#pprrrrrrrrRR#.',
      '.#rrrrrrrrrRRm#.',
      '..#rrrrrrrRRm#..',
      '...#rrrrrRRm#...',
      '....#rrrRRm#....',
      '.....#rRRm#.....',
      '......#Rm#......',
      '.......##.......',
      '................',
      '................'
    ],
    stickers: [
      '................',
      '.........####...',
      '........#kyYo#..',
      '...####.#kYoo#..',
      '..#wkkK#kkkKO#..',
      '..#kkkK#kkKOO#..',
      '..#kkKK##KKO#...',
      '..#kKKO#l##gg#..',
      '...#OO#wlggggG#.',
      '..#a##bb#ggggG#.',
      '.#waabbbb#ggGG#.',
      '.#aabbbbB#GGGt#.',
      '.#abbbbBB#####..',
      '.#bbBBBnn#......',
      '..#######.......',
      '................'
    ],
    more: [
      '................',
      '................',
      '..#####.........',
      '.#wyyyY#........',
      '.#yYYYyo######..',
      '.#YoooyyyyyyYo#.',
      '.#Y#wwwwwwwwwi#.',
      '.#Y#i##########.',
      '.#Y#wyyyyyyyyyY#',
      '.#o#yYYYYYYYYYo#',
      '.#o#yYYYYYYYYo#.',
      '.#o#YYYYYYYYYo#.',
      '.##yYYYYYYYYo#..',
      '..#oooooooooo#..',
      '...##########...',
      '................'
    ],
    theme: [
      '................',
      '.....######.....',
      '...##wwwwyy##...',
      '..#wwyrryybyY#..',
      '.#wyrRrrybbBYo#.',
      '.#wyyyyyyYBBYo#.',
      '#wyOOyyYYYYYYYo#',
      '#yyOOyYY##YYgGo#',
      '#yyyyYY#..#YGGo#',
      '#yyggYY#..#YYoo#',
      '.#yGGYY###Yooo#.',
      '.#YYYYYYoooo##..',
      '..#YoYoooo##....',
      '...##ooo##......',
      '.....###........',
      '................'
    ],
    zoom: [
      '....#####.......',
      '..##wwwwi##.....',
      '.#wsaaiiis#.....',
      '.#sawwBBBBs#....',
      '#wiwwaaaaaS#....',
      '#wawabbbbaS#....',
      '#iiabbbbbBS#....',
      '#siabbbbBBs#....',
      '.#sbBBBnnS#.....',
      '.#issSSSS###....',
      '..#######SSB#...',
      '.........#Ban#..',
      '..........#Ban#.',
      '...........#BBn#',
      '............#nn#',
      '.............##.'
    ],
    street: [
      '......####......',
      '.....#issS#.....',
      '..############..',
      '..#wwwwiissss#..',
      '..#wBBiBBsYYs#..',
      '..#wnninnooos#..',
      '..#iiiiisssss#..',
      '..#iYYiBBsBBs#..',
      '..#iooinnsnns#..',
      '..#iiiiisssss#..',
      '..#iBB####YYs#..',
      '..#inn#SK#oos#..',
      '.#Ggis#SS#ssgG#.',
      '#lggGs#SS#sGGgg#',
      '.##############.',
      '................'
    ],
    sound: speaker.map((row,i)=>row.slice(0,9)+[
      '.......','.......','.......','...n...','....B..','..b..B.',
      '...B.B.','...B..n','...B..n','...B.B.','..b..B.','....B..',
      '...n...','.......','.......','.......'
    ][i]),
    mute: speaker.map((row,i)=>row.slice(0,9)+[
      '.......','.......','.......','.......','.......','.rr..rr',
      '.RrrrrR','..RrrR.','..rrrR.','.rrRRrr','.RR..RR','.......',
      '.......','.......','.......','.......'
    ][i])
  };
  if (!Object.prototype.hasOwnProperty.call(art,name)) return '';
  // Merge runs of adjacent pixels and emit a single SVG path per colour.
  const paths = {};
  art[name].forEach((row,y)=>{
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const ink=run[1], n=run[0].length;
      paths[ink]=(paths[ink]||'')+'M'+run.index+' '+y+'h'+n+'v1h-'+n+'z';
    }
  });
  const shape=Object.keys(paths).map(ink=>'<path fill="'+colors[ink]+'" d="'+paths[ink]+'"/>').join('');
  return '<svg class="club-pixel-icon" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true" focusable="false" width="20" height="20">'+shape+'</svg>';
}

 // Transparent courtyard props, drawn at one logical pixel per canvas pixel.
function paintPlayground(canvas, side, sway=0) {
  const c = canvas.getContext('2d');
  const ink = '#29283a', iron = '#565365', glint = '#e3b680';
  const rect = (x,y,w,h,color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function line(x,y,xx,yy,color,size=1) {
    const steps = Math.max(1,Math.abs(xx-x),Math.abs(yy-y));
    for (let i=0;i<=steps;i++) {
      rect(x+(xx-x)*i/steps,y+(yy-y)*i/steps,size,size,color);
    }
  }
  function shadow(x,y,r) {
    rect(x-r,y-1,r*2,3,'#211d381c');
    rect(x-r+3,y,r*2-6,2,'#19152f3d');
    rect(x-r+7,y,r*2-14,1,'#15132644');
  }
  function swingSet() {
    const blue='#43789c', red='#b04d43', steel='#93a1ae';
    for (const x of [16,100]) {
      shadow(x+1,65,13);
      line(x,10,x+12,58,ink,3);
      line(x+1,10,x+13,57,'#814442',2);
      rect(x+10,60,8,2,ink);
      rect(x-5,43,16,3,ink);
      rect(x-5,43,16,1,blue);
      line(x,9,x-10,63,ink,4);
      line(x+1,9,x-9,62,blue,2);
      line(x,12,x-8,55,'#8badbd');
      line(x-7,54,x-9,63,red,2);
      rect(x-11,64,7,2,ink);
      rect(x-2,7,7,6,ink);
      rect(x-1,8,5,4,red);
    }
    rect(13,6,94,5,ink);
    rect(14,7,92,3,red);
    rect(14,7,92,1,'#ea8661');
    rect(24,7,4,1,glint);
    rect(79,9,3,1,iron);
    for (const x of [17,101]) rect(x,8,2,2,glint);
    for (const x of [31,66]) {
      const y=x===31?48:46,shift=x===31?sway:0,seat=x+shift;
      shadow(seat+12,65,18);
      for (const a of [x,x+21]) {
        rect(a-1,7,5,6,ink);
        rect(a,8,3,4,steel);
        line(a,12,a+shift,y-1,ink,2);
        for(let t=13;t<y-3;t+=4) rect(a+shift*(t-12)/(y-13),t,1,2,'#aba398');
        line(a+shift,y-9,a+shift+3,y+1,ink,2);
      }
      // Faded wooden slats on steel brackets.
      rect(seat+1,y-9,21,6,ink);
      rect(seat+2,y-8,19,3,'#ad543b');
      rect(seat+2,y-8,19,1,'#da9a62');
      rect(seat+3,y-7,1,1,steel);
      rect(seat+19,y-7,1,1,steel);
      rect(seat,y-1,24,5,ink);
      rect(seat+1,y,22,2,'#d57d45');
      rect(seat+2,y,20,1,glint);
      rect(seat+2,y+2,20,1,blue);
      rect(seat+3,y+3,2,2,ink);
      rect(seat+19,y+3,2,2,ink);
    }
    shadow(133,72,11);
    const ball = [
      '....####....',
      '..##wwww##..',
      '.#swwwwww##.',
      '.##wwwwsw##.',
      '#sww###wwws#',
      '#www####wws#',
      '#wws###swss#',
      '#swwswss###d',
      '.##wwsssd##.',
      '.##ssssddd#.',
      '..##dd##d#..',
      '....####....'
    ];
    const palette={'#':ink,w:'#ebddbd',s:'#b6b1a6',d:'#727386'};
    ball.forEach((row,j)=>[...row].forEach((p,i)=>{
      if(p!=='.')rect(125+i,60+j,1,1,palette[p]);
    }));
  }
  function fence() {
    const green='#47705c', edge='#98a063';
    for(let x=6;x<106;x+=25) {
      rect(x,44,25,2,ink);rect(x,44,25,1,edge);
      rect(x,58,25,2,ink);rect(x,58,25,1,green);
      line(x+2,46,x+13,57,green,2);
      line(x+13,57,x+23,46,green,2);
      line(x+3,46,x+13,56,edge);
    }
    for(let x=6;x<=106;x+=25) {
      rect(x,42,3,23,ink);rect(x,43,2,20,green);
      rect(x,43,1,12,edge);rect(x-1,42,4,1,'#b3a774');
      shadow(x+2,65,8);
    }
  }
  function wheel(x,y) {
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      line(x,y,x+Math.round(10*Math.cos(a)),y+Math.round(10*Math.sin(a)),'#9b95a077');
    }
    for(let j=-12;j<=12;j++) for(let i=-12;i<=12;i++) {
      const rr=i*i+j*j;
      if(rr<89||rr>155)continue;
      const color=rr<107?(i+j<0?'#cbc5b3':'#828394'):ink;
      rect(x+i,y+j,1,1,color);
    }
    rect(x-1,y-1,3,3,ink);
    rect(x,y,1,1,glint);
    rect(x+6,y-6,2,2,'#dd8e40');
  }
  function bicycle() {
    shadow(58,65,39);
    wheel(37,53);wheel(79,53);
    const tube = (x,y,xx,yy) => {
      line(x,y,xx,yy,'#233c60',3);
      line(x,y,xx,yy,'#3774b4',2);
      line(x,y,xx,yy,'#74b9da');
    };
    // Luggage rack, frame and front fork.
    line(26,38,47,38,ink,2);line(27,38,36,53,iron);
    rect(25,38,3,2,'#e26447');
    tube(36,52,49,35);tube(36,52,55,53);
    tube(48,34,55,53);tube(49,35,69,34);
    tube(55,53,70,37);tube(68,31,78,52);
    line(49,35,47,30,ink,2);
    rect(42,28,12,3,ink);rect(43,28,6,1,'#ab7757');
    rect(43,31,6,1,'#583f40');
    line(69,32,67,26,'#cdc2b7',2);
    line(67,26,74,25,ink,2);
    rect(72,24,6,3,ink);
    rect(74,24,3,1,'#8b7b76');
    rect(71,30,5,4,iron);rect(75,30,2,3,'#ffe2a2');
    rect(53,52,6,5,ink);rect(54,53,4,3,'#a0a4af');
    line(53,50,59,58,ink);rect(58,58,5,2,ink);
    rect(58,58,3,1,glint);
    rect(35,52,3,3,iron);rect(78,52,3,3,iron);
  }
  function hopscotch() {
    const chalk='#eadbc897';
    // Foreshortened chalk squares, from the far end of the pavement.
    const rows=[[128,59,13,4,1],[126,63,24,5,2],[134,68,14,5,1],
                [130,73,28,6,2],[139,79,16,6,1]];
    let digit=7;
    const marks=['','010110010','110010011','110010110','101111001','011010110','100111111','111001010'];
    for(const [x,y,w,h,count] of rows){
      line(x,y,x+w,y, chalk);
      line(x+2,y+h,x+w+2,y+h,chalk);
      for(let j=0;j<=count;j++) {
        const left=x+j*w/count;
        line(left,y,left+2,y+h,chalk);
        if(j===count)continue;
        const n=marks[digit--];
        for(let p=0;p<9;p++)if(n[p]==='1')rect(left+w/count/2+p%3,y+1+Math.floor(p/3),1,1,'#f3dcb680');
      }
    }
    rect(123,76,4,2,'#c38b63');rect(124,78,4,1,ink);
  }
  c.save();
  c.clearRect(0,0,canvas.width,canvas.height);
  if(side==='left')swingSet();
  if(side==='right'){fence();bicycle();hopscotch()}
  c.restore();
}

})();
