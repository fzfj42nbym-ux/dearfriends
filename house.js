const tenants=['kazar','alice','misha','diana','artemiy','marina','khariton','natasha','yulia','nikita','lena','kira','dima','sasha','vitya','vova','jenya'];
const occupations=['Нарезает яблоки','Замешивает тесто','Настраивает камеру','Пишет картину','Пьёт чай','Листает фотоальбом','Читает книгу','Выбирает книгу','Играет в настольную игру','Продумывает следующий ход','Читает дневник','Поливает цветы','Шьёт из кожи','Играет на гитаре','Играет в приставку','Завязывает шарики','Упаковывает подарок'];
const names=['Влад «Казар»','Алиса','Миша «Ягодка»','Диана «Халабуда»','Артемий','Марина','Миша «Харитон»','Наташа','Юля','Никита','Лена','Кира «Жаба»','Дима «Кубарь»','Саша «Тубас»','Витя','Вова','Женя'];
function pixelFigure(i){
 if(i===10)return '<svg class="pixelFigure" role="img" aria-label="Лена" viewBox="0 0 50 100"><image href="assets/pixel/lena.png" width="50" height="100"/></svg>';
 const sheet=Math.floor(i/6), cols=sheet===2?5:6;
 return '<svg class="pixelFigure" style="aspect-ratio:'+(300/cols)+'/100" role="img" aria-label="'+names[i]+'" viewBox="'+(i%6*300/cols)+' 0 '+300/cols+' 100" overflow="hidden"><image href="assets/pixel/'+(sheet)+'.png" width="300" height="100" preserveAspectRatio="none"/></svg>'
}
tenants.forEach((id,i)=>{CHARS[id]=()=>pixelFigure(i)});
(()=>{
 const host=document.getElementById('residence');
 // One row per floor, starting at the roof. Each list holds one household.
 const rooms=[[[6,7],[14]],[[0,1],[11]],[[2,3],[]],[[],[10]],[[12],[]],[[8,9],[]],[[],[15,16]],[[4,5],[]],[[13],[]]];

 host.innerHTML=`
 <div class="buildingBar">
  <div class="switches"><button id="whole">Весь дом</button><button id="closer">Крупнее</button></div>
  <button id="exterior" aria-pressed="false">Фасад</button>
  <span id="who" aria-live="polite"></span><button id="visit" hidden>В гости</button>
 </div>
 <div class="buildingBody">
   <canvas class="yardSide" data-side="left" width="160" height="90" aria-hidden="true"></canvas><canvas class="yardSide" data-side="right" width="160" height="90" aria-hidden="true"></canvas><div class="well" data-lenis-prevent tabindex="0" aria-label="Девятиэтажный дом">
     <div class="tower">
       <canvas class="shell" width="676" height="676" aria-hidden="true"></canvas>
       <div class="apartments"></div>
       <canvas class="elevation" width="676" height="676" aria-hidden="true"></canvas>
       <button class="enter" aria-label="Войти в подъезд" title="Войти в подъезд"></button>
     </div>
   </div>
   <div class="lift" role="group" aria-label="Этажи"></div>
 </div>`;
 const find=s=>host.querySelector(s),tower=find('.tower'),well=find('.well'),who=find('#who');
 const px=v=>v*100/676+'%';
 for(let f=9;f>0;f--)find('.lift').innerHTML+='<button aria-label="Этаж '+f+'" data-level="'+f+'">'+f+'</button>';
 const sources=new Map();
 function roomArt(canvas,k){
   const slot=[0,1,3,4,5,2,6,7,8,9,10,11,12,13,14,15,16,17][k];
   const tile=slot%3,sheet=Math.floor(slot/3);
   const asset=k===7?'lena-room':'apt'+sheet;
   if(!sources.has(asset)){
     const image=new Image();
     image.src='assets/pixel/'+asset+'.png';
     sources.set(asset,image)
   }
   const img=sources.get(asset);
   function draw(){
     const w=img.naturalWidth,h=img.naturalHeight;
     const [a,b]=[[535,990],[532,988],[510,977],[535,990],[515,969],[534,990]][sheet];
     const t=k===7?0:[0,a+3,b+3][tile],bottom=k===7?h:[a-3,b-3,h][tile];
     const inHouse=canvas.closest('.flat');
     const width=inHouse?Math.min(w,Math.ceil(inHouse.getBoundingClientRect().width*devicePixelRatio*1.35)||320):w;
     if(canvas.dataset.painted&&canvas.width===width)return;
     canvas.width=width;canvas.height=Math.round((bottom-t)*width/w);
     const ctx=canvas.getContext('2d');
     ctx.imageSmoothingQuality='high';
     ctx.drawImage(img,0,t,w,bottom-t,0,0,width,canvas.height);
     canvas.dataset.painted='yes';
   }
   if(canvas.closest('.flat'))new ResizeObserver(()=>{if(img.naturalWidth&&canvas.offsetWidth)draw()}).observe(canvas.parentElement);
   if(img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true})
 }
 function apartment(residents,r,side){
   const n=(8-r)*2+1+side,y=66+r*60;
   const label='Кв. '+n+' · '+(residents.map(i=>names[i]).join(' и ')||'Свободна');
   const art='<canvas width="156" height="68" aria-hidden="true"></canvas>';
   const figures=residents.map(i=>'<span class="resident" data-person="'+i+'" title="'+names[i]+' · '+occupations[i]+'"></span>').join('');
   return '<button class="flat" data-apt="'+n+'" aria-label="'+label+'" title="'+label+'" style="left:'+px(side?421:127)+';top:'+px(y+2)+'">'+art+figures+'</button>'+
     '<button class="frontDoor" data-door="'+n+'" aria-label="Дверь. '+label+'" title="'+label+'" style="left:'+px(side?392:265)+';top:'+px(y+11)+'"><span>'+n+'</span></button>'
 }
 find('.apartments').innerHTML=rooms.map((pair,r)=>pair.map((people,l)=>apartment(people,r,l)).join('')).join('');
 host.querySelectorAll('.flat canvas').forEach(roomArt);
 paintBuilding(find('.shell'),false);
 paintBuilding(find('.elevation'),true);
 let floor=0, selected=null;
 function exterior(on){
   host.classList.toggle('streetView',on);
   find('#exterior').setAttribute('aria-pressed',String(on));
   streetButton(on);visit.hidden=on||!selected;
   find('.apartments').inert=on;
   if(on)who.textContent='Вид со двора';
   else who.textContent=floor?floor+' этаж':'9 этажей · 18 квартир'
 }
 function aim(){
   const size=tower.offsetWidth;
   well.scrollTop=!floor?0:floor===1?well.scrollHeight:(96+(9-floor)*60)*size/676-well.clientHeight/2;
   const center=selected?(selected%2?191:485):338;
   well.scrollLeft=center*size/676-well.clientWidth/2
 }
 function zoom(f,number=null){
   floor=f;selected=number;visit.hidden=!selected;
   host.classList.toggle('overview',!floor);
   find('#whole').setAttribute('aria-pressed',!f);
   find('#closer').setAttribute('aria-pressed',!!f);
   host.querySelectorAll('[data-level]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.level===f));
   host.querySelectorAll('.chosen').forEach(el=>el.classList.remove('chosen'));
   who.textContent=f?f+' этаж':'9 этажей · 18 квартир';
   aim()
 }
  // Toolbar artwork and a local clock, active only in the house theme.
 const addIcon=(el,id)=>{
   if(el)el.insertAdjacentHTML('afterbegin',clubIcon(id));
 };
 const menu=document.getElementById('mainNav');
 menu.querySelectorAll('#sectionNav a').forEach(el=>addIcon(el,el.hash.slice(1)));
 const brand=menu.querySelector('.logo');
 brand.innerHTML='<span class="classicBrand">◐ dear friends</span><span class="yardBrand">'+clubIcon('home')+'dear friends</span>';
 window.dfIcon=id=>clubIcon(id)||clubIcon(({birthdays:'events',challenges:'street',wishlists:'help','sticker-studio':'stickers',fund:'more',receipts:'library','club-room':'home',calendar:'events',photo:'gallery',heart:'help',sticker:'stickers',users:'home'})[id]||'more');
 addIcon(find('#whole'),'home');
 addIcon(find('#closer'),'zoom');
 function streetButton(on){
   find('#exterior').innerHTML=clubIcon('street')+(on?'В разрезе':'Фасад')
 }
 streetButton(false);
 const tray=document.createElement('div');
 tray.className='systemTray';
 tray.innerHTML='<button id="fx" type="button" aria-label="Звуки интерфейса" aria-pressed="false" title="Включить звуки">'+clubIcon('mute')+'</button><time></time>';
 host.querySelector('.buildingBar').append(tray);
 const clock=tray.querySelector('time');
 const updateTime=()=>{const now=new Date();clock.textContent=now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});clock.title=now.toLocaleDateString('ru-RU',{dateStyle:'long'})};
 updateTime();setInterval(updateTime,15000);
 let context, sounds=false;
 const toggle=tray.querySelector('button');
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
   if(!window.AudioContext){toggle.disabled=true;return}
   if(!context)context=new AudioContext();
   if(context.state==='suspended')context.resume().catch(()=>{});
   sounds=!sounds;toggle.setAttribute('aria-pressed',String(sounds));
   toggle.title=sounds?'Выключить звуки':'Включить звуки';
   toggle.innerHTML=clubIcon(sounds?'sound':'mute');
   playNotes([659,880,1175])
 });
 menu.addEventListener('click',e=>{if(e.target.closest('a,button'))playNotes([740,988])});
 // Visit any room at its original aspect ratio, retaining the positions on the main screen.
 const visit=find('#visit');
 const viewer=document.createElement('dialog');
 viewer.id='homeVisit';
 viewer.setAttribute('aria-labelledby','visitTitle');
 viewer.innerHTML=`<header class="visitHead">${clubIcon('home')}<strong id="visitTitle"></strong><button class="leaveRoom" title="Вернуться в дом" aria-label="Закрыть">×</button></header>
   <div class="visitScene"><canvas width="572" height="374" aria-hidden="true"></canvas><div class="peopleHere"></div></div>
   <div class="roomStatus"></div><footer><button data-step="-1">◂ Предыдущая</button><button data-step="1">Следующая ▸</button></footer>`;
 document.body.append(viewer);
 const roomView=viewer.querySelector('canvas'),peopleHere=viewer.querySelector('.peopleHere');
 const ordered=rooms.flat();
 let currentRoom=0;
 function showRoom(k){
   currentRoom=(k+18)%18;
   const r=Math.floor(currentRoom/2), n=(8-r)*2+(currentRoom%2)+1;
   const family=ordered[currentRoom];
   viewer.querySelector('#visitTitle').textContent='Квартира № '+n+'  ·  '+(9-r)+' этаж';
   const canvas=roomView.cloneNode(false);
   viewer.querySelector('canvas').replaceWith(canvas);
   roomArt(canvas,currentRoom);

   viewer.querySelector('.roomStatus').innerHTML=family.length?family.map(i=>'<div><b>'+names[i]+'</b> · '+occupations[i]+'</div>').join(''):'Свободная квартира';
   window.clubLife?.visit(family);
   playNotes([523,784]);
   if(!viewer.open)viewer.showModal()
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
   const r=Math.floor(currentRoom/2),n=(8-r)*2+currentRoom%2+1;
   zoom(9-r,n);const a=find('[data-apt="'+n+'"]');a.classList.add('chosen');who.textContent=a.getAttribute('aria-label');
   visit.focus({preventScroll:true})
 });
 host.querySelectorAll('.yardSide').forEach(el=>paintPlayground(el,el.dataset.side));
 // Keep the cable and the birds in the clear strip above the roof on tall phones.
 const wire=document.createElement('canvas');
 wire.width=240;wire.height=52;wire.className='skyWire';
 wire.setAttribute('aria-hidden','true');
 find('.buildingBody').append(wire);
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
   if(b?.id==='exterior')return exterior(!host.classList.contains('streetView'));
   if(b?.id==='whole'){exterior(false);return zoom(0)}
   if(b?.id==='closer')return zoom(floor||1);
   if(b?.dataset.level){exterior(false);return zoom(+b.dataset.level)}
   if(b?.classList.contains('enter')){exterior(false);return zoom(1)}
   if(!tower.contains(ev.target))return;
   const box=tower.getBoundingClientRect();
   const x=(ev.clientX-box.left)*676/box.width,y=(ev.clientY-box.top)*676/box.height;
   const f=Math.min(9,Math.max(1,9-Math.floor((y-66)/60)));
   const apt=Number(b?.dataset.door||b?.dataset.apt);
   const fromStreet=host.classList.contains('streetView');
   if(fromStreet)exterior(false);
   const number=apt||(fromStreet&&y>=66&&y<606&&(x<256||x>420)?2*f-(x<256?1:0):0);
   if(!number)return zoom(f);
   if(apt&&selected===apt&&!fromStreet)return visit.click();
   playNotes([587,784]);
   const a=find('[data-apt="'+number+'"]'),person=ev.target.closest('[data-person]');
   zoom(Math.ceil(number/2),number);
   a.classList.add('chosen');
   who.textContent=person?names[person.dataset.person]+' · '+occupations[person.dataset.person]:a.getAttribute('aria-label')
 });
 // Architectural layers share a 676 x 676 pixel grid. The nine floors each
// occupy 60 rows, starting at y=66. Keep the two apartment openings per
// storey aligned with the interactive buttons in house.js.
function paintBuilding(canvas, closed) {
 const ctx=canvas.getContext('2d');
 const ink='#282839', shadow='#464159', rim='#cec0ac', glass='#4c5875';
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
 function windowUnit(x,y,w,h,lit,panes=3){
   // Slight differences in blinds and curtains help identify individual homes.
   const body=pick(['#cebea7','#998f88','#bbb4b3','#9e989b']);
   const colors=lit?pick([['#b46548','#ffc27b','#ffdd98'],['#b97552','#ffda96','#fff2c6'],['#8e624e','#dda56f','#ffc081']]):pick([['#384061','#53617e','#8d8ca0'],['#383c51','#5c5b6b','#827481'],['#323852','#475678','#797992']]);
   box(x-2,y-2,w+4,h+5,'#c7bac0');box(x-2,y-2,w+4,h+4,shadow);box(x-1,y-1,w+2,h+2,ink);
   box(x,y,w,h,body);box(x+2,y+2,w-4,h-4,colors[0]);
   const inset=roll(6)+1;
   box(x+2,y+2+inset,w-4,h-4-inset,colors[1]);
   box(x+2,y+2+inset,w-4,1,colors[2]);
   if(lit){
     box(x+w-11,y+3,6,h-5,'#7c3e4860');box(x+2,y+3,4,h-5,'#813f4759');
     if(roll(2))box(x+w-8,y+3,1,h-5,colors[0]);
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
     box(x+3,y+2,1,h-4,'#ffb27b66')
   }
   if(lit&&w>=37&&inset<3){
     box(x+Math.floor(w/2),y+2,1,6,'#a16a49');box(x-3+Math.floor(w/2),y+8,7,2,'#fff5ce')
   }
   for(let i=1;i<panes;i++){const u=x+Math.floor(w*i/panes);box(u-1,y,1,h,shadow);box(u,y,2,h,body)}
   box(x+1,y+1,w-2,2,'#201e3433');
   box(x-3,y+h+1,w+6,1,rim);box(x-3,y+h+2,w+6,2,'#49435a');
   if(lit)glow(x+w/2,y+h/2,w*.78,'#ffc57130')
 }
 function ac(x,y){
   box(x+1,y+2,17,11,shadow);box(x,y,16,10,'#c9bfaf');box(x+1,y+1,14,8,'#918d92');
   box(x+2,y+2,6,6,'#535265');box(x+4,y+3,2,4,'#726e78');
   for(let i=0;i<3;i++)box(x+10,y+2+i*2,4,1,'#535262')
 }
 function loggia(x,y,n){
   const open=n%4===0||n===7, c=pick(['#848696','#aa988f','#99827c','#858695','#a59483']);
   box(x-7,y,5,60,'#29223644');box(x-5,y,3,60,'#29223638');
   box(x-3,y,63,60,'#2a2a3e');box(x,y+3,57,51,'#524557');
   if(open){
     windowUnit(x+9,y+8,37,29,n%3===0,2);
     if(n%2){
       line(x,y+11,x+54,y+13,ink);
       for(let p=0;p<4;p++)box(x+4+p*13,y+12,9,10+roll(9),pick(['#d0c0af','#697786','#955b54']))
     }else{
       for(let p=0;p<10;p++)box(x+1+roll(18),y+18+roll(12),5,7,pick(['#7b8250','#3d4c42','#667042']))
     }
   }else{
     windowUnit(x+1,y+4,55,31,n%3===1,4);
     for(let p=0;p<4;p++)box(x+1+14*p,y+11,13,1,'#827c7d');
   }
   box(x-2,y+34,61,23,c);box(x-2,y+33,61,2,'#d0c4bd');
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
   panel(x,y,62,60,pick(['#918a91','#999298','#999299','#a09ba2']));
   panel(x+62,y,60,60,'#787785');
   windowUnit(x+11,y+12,40,31,[1,5,6,9,11,14,16].includes(n));
   if([1,4,9,12,17].includes(n))ac(x+4,y+47);
   if(n>2)loggia(x+64,y,n);else windowUnit(x+73,y+12,39,31,false);
   box(x,y,3,60,'#393849');box(x+3,y,1,60,'#b4acaa')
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
   const door=pick(['#72483c','#513b3d','#424353','#485657','#674b43']);
   box(x-1,y-1,24,44,'#392f34');box(x,y,22,43,'#99725a');
   box(x+1,y+1,20,42,'#2e2831');box(x+2,y+2,18,40,door);
   box(x+3,y+3,16,1,'#ffffff25');
   for(let p=0;p<2;p++){box(x+4,y+6+p*21,14,12,'#2317276b');box(x+5,y+7+p*21,12,10,door)}
   box(x+10,y+17,2,1,'#c7af78');box(x+(n%2?15:3),y+23,4,2,'#d7ad6c');
   box(x-1,y+43,24,2,'#4e3834');box(x+1,y+44,19,1,'#967356')
 }
 function lobby(y,f){
   ctx.save();ctx.translate(256,y);
   box(0,0,164,60,'#514c51');
   box(3,2,158,51,'#c1ad92');box(3,27,158,26,'#546961');box(3,26,158,2,'#414d4c');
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
     box(a+6,4,10,3,'#614f43');box(a+7,5,8,2,'#fff6bc');glow(a+11,7,18,'#ffb45275')
   }
   ctx.restore()
 }
 function steps(){
   // Every floor has a rear flight up to an intermediate platform and
   // a forward flight back to the full landing. No slab through the flights.
   for(let f=1;f<=8;f++){
     const y=66+(9-f)*60+55;
     box(332,y-64,57,9,'#51605b');
     box(332,y-60,57,4,'#59645e');
     box(332,y-58,57,5,'#706d62');
     for(let pass=0;pass<2;pass++){
       ctx.save();ctx.translate(pass?380:333,y-pass*30);if(pass)ctx.scale(-1,1);
       line(0,1,46,-29,'#34313a',4);line(0,0,46,-30,pass?'#8f7970':'#514c50',3);
       for(let s=0;s<8;s++){
         const a=Math.round(s*5.75),b=-Math.round((s+1)*3.75);
         box(a,b,6,5,pass?'#897266':'#665b53');box(a,b,6,1,pass?'#f0d7b5':'#b8a790');
         box(a,b+1,1,3,pass?'#b8a38e':'#564d46');
         if(s%2===0)box(a,b-13,1,14,pass?'#282636':'#433d40');
       }
       box(46,-43,1,14,ink);
       line(-1,-17,46,-44,pass?'#212537':'#433c42',2);line(-1,-18,46,-45,pass?'#cc9257':'#90674b');
       ctx.restore()
     }
     box(378,y-30,11,5,'#483f43');box(378,y-30,11,2,'#c5b29d');
     box(379,y-45,10,2,'#3f3338');box(379,y-45,10,1,'#ab794e');box(386,y-44,1,14,ink);
     box(328,y-60,9,4,'#a59581');box(328,y-60,10,1,'#dfcdb5')
   }
 }
 function streetFacade(y,f){
   for(const x of [126,191,420,485]){
     panel(x,y,65,60,pick(['#a49ba0','#948e96','#9f9699']));
     windowUnit(x+11,y+12,42,31,roll(5)<2);
     if(roll(7)===0)ac(x+42,y+46)
   }
   panel(256,y,43,60,'#726973');panel(299,y,78,60,'#776d76');panel(377,y,43,60,'#726973');
   box(297,y,3,60,'#484250');box(377,y,3,60,'#484250');
   windowUnit(316,y+13,44,32,f%3!==0);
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
   box(4,606,668,22,'#544f5a');
   for(let i=0;i<11;i++)panel(8+i*60,606,60,21,'#74707b');
   for(let i=0;i<8;i++){
     const x=28+84*i;box(x,610,23,9,'#aca19a');box(x+1,611,21,7,'#292938');
     for(let j=2;j<21;j+=3)box(x+j,611,1,7,'#615964')
   }
   box(3,605,670,3,'#353444');box(5,608,666,6,'#332b4244');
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
 roof();
 // Cool shade under the projecting edge of each precast slab.
 for(let i=0;i<9;i++){
   const y=66+i*60;
   for(const x of [4,550]){
     box(x,y,122,4,'#34345027');box(x,y,122,1,'#332b4361')
   }
 }
 street()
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
function paintPlayground(canvas, side) {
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
      const y=x===31?48:46;
      shadow(x+12,65,18);
      for (const a of [x,x+21]) {
        rect(a-1,7,5,6,ink);
        rect(a,8,3,4,steel);
        rect(a,12,2,y-9,ink);
        for(let t=13;t<y-3;t+=4) rect(a,t,1,2,'#aba398');
        line(a,y-9,a+3,y+1,ink,2);
      }
      // Faded wooden slats on steel brackets.
      rect(x+1,y-9,21,6,ink);
      rect(x+2,y-8,19,3,'#ad543b');
      rect(x+2,y-8,19,1,'#da9a62');
      rect(x+3,y-7,1,1,steel);
      rect(x+19,y-7,1,1,steel);
      rect(x,y-1,24,5,ink);
      rect(x+1,y,22,2,'#d57d45');
      rect(x+2,y,20,1,glint);
      rect(x+2,y+2,20,1,blue);
      rect(x+3,y+3,2,2,ink);
      rect(x+19,y+3,2,2,ink);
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
