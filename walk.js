// A guided camera over the real house. No duplicate conversations or presence writes.
(() => {
 const home=document.getElementById('residence'),tower=home.querySelector('.tower'),well=home.querySelector('.well');
 const plot=home.querySelector('.courtyardScene');
 const motionOff=matchMedia('(prefers-reduced-motion: reduce)');
 const route=[
  [0,'Обычный вечер в нашем доме','Июль 2006-го. На весь двор визжат тормоза. Саша опять не вписался в поворот.','19:07'],
  [1,'Саша','Домофон. «Саш, у тебя ещё жива та мыльница?» Саша ставит гонку на паузу. «А что снимаем?»','19:08'],
  [3,'Артемий и Марина','Марина листает альбом. Артемий опускает чашку. «Погоди. Нас же семнадцать. А тут шестнадцать».','19:10'],
  [6,'Вова и Женя','«В восемь у лавки. Переснимаем!» Вова связывает шарики. Женя приберегает ленту. «Отметим, где стоять».','19:14'],
  [7,'Юля и Никита','Юля двигает фишку. «Кто проиграет, тот снимает». Никита замирает. «Так опять кого-то не будет!»','19:18'],
  [9,'Дима','«Мыльницу нашёл. Ремешок порвался», — трещит трубка. Дима подаёт под иглу полоску кожи. «Будет как новый».','19:23'],
  [12,'Лена','Лена подносит снимок к лампе. В стекле подъезда отражается парень с фотоаппаратом. «Так вот же он. Витька!»','19:29'],
  [13,'Миша и Диана','Миша стучит по клавишам. «Вить, сегодня ты в кадре». Диана сбивается со счёта. «А на кнопку кто нажмёт?»','19:32'],
  [15,'Влад и Алиса','Влад режет последнее яблоко. Алиса мешает тесто. «Помнишь, на даче мы ставили фотик на табуретку?»','19:36'],
  [16,'Кира','Кира наклоняет лейку. «Табуретку вынесу. Только вы на неё не садитесь, она у меня под фикусом с весны».','19:41'],
  [17,'Миша и Наташа','Наташа ищет на полке инструкцию. Харитон уже нашёл нужную страницу. «Вот он, автоспуск. Десять секунд!»','19:48'],
  [18,'Витя','Витя делает последний подъём. «Десять секунд до лавочки? Да я ещё и причешусь».','19:55'],
  [0,'Все семнадцать','Витя успел в самый центр. Причесаться не успел. На обороте Марина пишет «Наш двор. Лето 2006-го».','20:00']
 ];
 const photo=document.createElement('a');photo.className='walkPhoto';photo.hidden=true;
 photo.href='assets/pixel/july-06.webp';photo.target='_blank';photo.rel='noopener';
 photo.setAttribute('aria-label','Открыть снимок всех семнадцати друзей в полном размере');
 photo.innerHTML='<img alt="Витя смеётся, раскинув руки перед лавкой. За ним все друзья."><img class="beforeFlash" alt=""><small>ИЮЛЬ 06</small>';
 function loadPhoto(){
  const [print,setup]=photo.querySelectorAll('img');
  if(!print.src)print.src=photo.href;
  if(!still()&&!setup.src)setup.src='assets/pixel/shutter-06.webp';
 }
 const start=document.createElement('button');start.type='button';start.id='tourStart';
 start.innerHTML='<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M2 1h2v1h2v1h2v1h2v1h2v1h1v2h-1v1h-2v1H8v1H6v1H4v1H2z"/></svg>Прогулка';
 start.title=route[0][1];document.getElementById('quickRoom').after(start);
 const dialog=document.createElement('dialog');dialog.id='floorWalk';dialog.setAttribute('aria-label','Прогулка по дому');
 dialog.innerHTML='<div class="walkTop"><span></span><button aria-label="Закрыть прогулку" autofocus>×</button></div>'+
  '<div class="walkBox"><div aria-live="polite"><strong></strong><p></p></div><div class="walkSteps"></div>'+
  '<div class="walkControls"><button aria-label="Предыдущая квартира">←</button><button></button><button aria-label="Следующая квартира">→</button></div></div>';
 dialog.append(photo);document.body.append(dialog);
 const top=dialog.querySelector('.walkTop span'),info=dialog.querySelector('strong'),note=dialog.querySelector('p');
 const [prev,play,next]=dialog.querySelectorAll('.walkControls button');
 const stops=route.map(([apt,title],i)=>{
  const b=document.createElement('button');
  b.setAttribute('aria-label',apt?'Квартира '+apt+' · '+title:title);
  b.title=b.getAttribute('aria-label');b.onclick=()=>manual(i);
  dialog.querySelector('.walkSteps').append(b);return b;
 });
 let performanceLayer;
 let index=0,flat=null,auto=false,delay,animation,pos,base,lastWheel=0,startTouch;
 function measure(){
  plot.style.transform='none';
  const w=well.getBoundingClientRect(),t=tower.getBoundingClientRect();
  plot.style.transformOrigin=(t.left-w.left)+'px '+(t.top-w.top)+'px';
  base={x:w.left+w.width/2-t.left,y:w.top+w.height*.46-t.top,size:t.width,
    width:Math.min(w.width*.86,w.height*1.14,860)};
 }
 function target(){
  if(!flat)return {cx:base.x,cy:base.y,scale:1};
  const apt=route[index][0];
  return {cx:(apt%2?191:485)*base.size/676,cy:(95.5+(9-Math.ceil(apt/2))*60)*base.size/676,scale:base.width*676/(128*base.size)};
 }
 function place(){
  plot.style.transform='translate3d('+(base.x-pos.cx*pos.scale)+'px,'+(base.y-pos.cy*pos.scale)+'px,0) scale('+pos.scale+')';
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
  if(auto&&!document.hidden)delay=setTimeout(()=>visit(index+1),index?8000:3900);
 }
 function leaveFlat(){
  performanceLayer?.stop();performanceLayer=null;
  if(flat){flat.classList.remove('walkFocus');window.paintTourRoom(flat,false);flat=null}
 }
 function visit(i){
  if(!dialog.open)return;
  index=Math.max(0,Math.min(i,route.length-1));
  if(index===route.length-1)auto=false;
  leaveFlat();
  const [apt,label,line,time]=route[index];
  if(index>=route.length-2)loadPhoto();
  photo.hidden=index!==route.length-1;
  flat=apt?tower.querySelector('[data-apt="'+apt+'"]'):null;
  top.textContent=time+'  ·  '+(apt?Math.ceil(apt/2)+' этаж  ·  кв. '+apt:'Двор');
  info.textContent=label;note.textContent=line;
  stops.forEach((b,j)=>b.setAttribute('aria-current',String(j===index)));
  if(flat){
   flat.classList.add('walkFocus');window.paintTourRoom(flat,true);
   if(!still())performanceLayer=evening.play(apt,flat.querySelector('canvas'),'walkFx');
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
  clearTimeout(delay);animation?.pause();leaveFlat();home.classList.remove('touring');plot.style.removeProperty('transform');plot.style.removeProperty('transform-origin');
  start.focus({preventScroll:true});
 };
 prev.onclick=()=>manual(index-1);next.onclick=()=>manual(index+1);
 play.onclick=()=>{
  if(index===route.length-1){auto=!still();visit(0)}
  else if(still())manual(index+1);
  else{auto=!auto;performanceLayer?.pause(!auto);queue()}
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
 document.addEventListener('visibilitychange',()=>{if(dialog.open&&document.hidden){auto=false;performanceLayer?.pause(true);queue()}});
 new MutationObserver(()=>{if(dialog.open&&!document.getElementById('sectionWindow').hidden)dialog.close()}).observe(document.getElementById('sectionWindow'),{attributes:true,attributeFilter:['hidden']});

})();
