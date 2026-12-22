// The same destinations drive the dock, section rail and keyboard launcher.
(() => {
 const q=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)];
 const modal=q('#sectionWindow'),body=q('#sectionWindowBody'),head=q('.section-window-head');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const titles={
  library:['На общей полке','Кино, книги и игры, которыми хочется поделиться.'],
  gallery:['Общий альбом','Снимки наших встреч видны только участникам клуба.'],
  events:['Когда встречаемся?','Выбери день и место для новой встречи.'],
  help:['Рядом с тобой','Расскажи, в чём нужна помощь. Друзья смогут откликнуться.'],
  birthdays:['Дни рождения','Здесь видны день и месяц рождения друзей.'],
  challenges:['Вызов друзьям','Предложи цель и собери компанию.'],
  wishlists:['Что подарить?','Поделись желаниями или выбери подарок другу.'],
  fund:['Общая копилка','Взносы и траты на общие планы.'],
  receipts:['Делим расходы','Сохраняй покупки и следи за балансом каждого.']
 };
 const groups=[['Общение',['chat','library','gallery','events','help']],['Друзья',['birthdays','challenges','wishlists']],['Расходы',['fund','receipts']]];
 const entries=groups.flatMap(([group,ids])=>ids.map(id=>({id,group,label:q('#sectionNav [href="#'+id+'"]').title})));
 const create=(tag,cls,html)=>{
  const el=document.createElement(tag);el.className=cls;el.innerHTML=html;return el;
 };
 const search='<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6.5" cy="6.5" r="4.5"/><path d="m10 10 5 5"/></svg>';
 const key=/(Mac|iPhone|iPad)/.test(navigator.platform)?'⌘ K':'Ctrl K';
 const rail=create('aside','houseRail','');rail.setAttribute('aria-label','Разделы');
 const rows=entries.map(({id,label,group},i)=>{
  if(group!==entries[i-1]?.group)rail.append(create('strong','railLabel',group));
  const b=create('button','railLink',dfIcon(id)+'<span>'+esc(label)+'</span>');
  b.type='button';b.dataset.room=id;b.onclick=()=>go(id);rail.append(b);return b;
 });
 body.before(rail);
 const find=create('button','findRoom',search+'<span>Поиск</span><kbd>'+key+'</kbd>');
 find.setAttribute('aria-label','Найти раздел или друга');find.title='Быстрый переход · '+key;
 const quick=find.cloneNode(true);quick.id='quickRoom';q('#neighbors').after(quick);
 q('#sectionWindowClose').before(find);
 const palette=create('dialog','quickPanel','<div class="searchLine">'+search+'<input type="search" autocomplete="off" aria-label="Поиск по разделам и друзьям" placeholder="Раздел или друг"><button aria-label="Закрыть">×</button></div><div class="quickOptions" data-lenis-prevent></div><div class="quickHint">↑ ↓ &nbsp; Выбрать　 Enter &nbsp; Открыть　 Esc &nbsp; Закрыть</div>');
 palette.setAttribute('aria-label','Быстрый переход');document.body.append(palette);
 const input=q('input',palette),options=q('.quickOptions',palette);
 let active=0,results=[];
 const clean=x=>x.toLowerCase().replaceAll('ё','е').trim();
 function go(id){
  if(palette.open)palette.close();
  if(appNavigation.active!==id)openSection(id);
  q('#sectionWindowTitle').focus({preventScroll:true});
 }
 function highlight(i,scroll=true){
  if(!results.length)return;
  active=(i+results.length)%results.length;
  results.forEach((b,j)=>b.classList.toggle('picked',j===active));
  if(scroll)results[active].scrollIntoView({block:'nearest'});
 }
 function suggest(){
  const term=clean(input.value);
  const items=entries.map(e=>({...e,icon:dfIcon(e.id),run:()=>go(e.id),hint:titles[e.id]?.join(' ')||'переписка сообщения'}));
  for(const m of msgr.mem.values()){
   if(!m.email||m.email.toLowerCase()===myEmail||isDemoMember(m))continue;
   items.push({label:memberName(m),group:'Написать',hint:m.name||'',icon:AVA(m.email),run:async()=>{
    palette.close();if(await startDm(m.email))openSection('chat');
   }});
  }
  options.replaceChildren();results=[];
  for(const x of items.filter(x=>clean(x.label+' '+x.hint).includes(term)).sort((a,b)=>Number(clean(b.label).startsWith(term))-Number(clean(a.label).startsWith(term)))){
   const b=create('button','quickItem',x.icon+'<span>'+esc(x.label)+'</span><small>'+esc(x.group)+'</small>');
   const i=results.length;b.onpointermove=()=>highlight(i,false);b.onfocus=()=>highlight(i,false);b.onclick=x.run;
   options.append(b);results.push(b);
  }
  if(!results.length)options.append(create('p','noHits','Совпадений нет. Попробуй другое название.'));
  options.scrollTop=0;highlight(0,false);
 }
 function launch(){
  if(!q('#gate').hidden||document.querySelector('dialog[open],#lb.on,#pickDm.on,#pickGrp.on'))return;
  input.value='';suggest();palette.showModal();input.focus();
 }
 find.onclick=quick.onclick=launch;q('button',palette).onclick=()=>palette.close();
 palette.onclick=e=>{if(e.target===palette)palette.close()};
 input.oninput=suggest;
 input.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Enter'){e.preventDefault();results[active]?.click()}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();highlight(active+(e.key==='ArrowDown'?1:-1))}
 };
 document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.code==='KeyK'&&q('#gate').hidden){e.preventDefault();if(palette.open)palette.close();else launch()}
 });
 // Each section has its own postcard. Use only the existing courtyard and local sprites.
 for(const [id,[title,description]] of Object.entries(titles)){
  const section=q('#'+id);if(!section)continue;
  const banner=create('div','districtCard','<div><h2>'+title+'</h2><p>'+description+'</p></div><div class="stampIcon">'+dfIcon(id)+'</div>');
  section.prepend(banner);
  const tools=section.querySelector('.club-section-head [data-club-finance-action]');
  if(tools)banner.after(tools);
 }
 q('#evT').placeholder='Что планируем?';q('#evP').placeholder='Место встречи';
 q('#hpT').placeholder='Чем помочь?';
 q('#evD').setAttribute('aria-label','Дата встречи');
 q('#gate .gate-card .logo').innerHTML=dfIcon('home')+'<span>dear friends</span>';
 q('#clubStart .start-symbol').innerHTML=dfIcon('more');
 const ring=create('div','fundRing','<svg viewBox="0 0 40 40" aria-hidden="true"></svg><span></span>');
 q('.club-fund-stats>div').append(ring);ring.hidden=true;
 const blocks=[];
 for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++){
  const d=x*x+y*y;if(d<43||d>89)continue;
  blocks.push({a:(Math.atan2(x,-y)+Math.PI*2)%(Math.PI*2),x:x*2+19,y:y*2+19});
 }
 blocks.sort((a,b)=>a.a-b.a);
 function fund(spent,total){
  if(!Number.isFinite(total)||spent+total<=0){ring.hidden=true;return}
  const share=spent/(spent+total);ring.hidden=false;
  q('svg',ring).innerHTML=blocks.map(({x,y,a})=>'<rect x="'+x+'" y="'+y+'" width="2" height="2" class="'+(a<share*Math.PI*2?'used':'left')+'"/>').join('');
  q('span',ring).textContent=Math.round(share*100)+'%';
  ring.title='Потрачено от суммы взносов';ring.setAttribute('aria-label','Потрачено '+Math.round(share*100)+'% взносов');
 }
 window.houseUI={fund};
 const fx=()=>!reduced.matches&&window.HouseFX;
 function reveal(el){
  if(!el||!fx()||!el.animate)return;
  HouseFX.transition(el,{opacity:[0.6,1],transform:['translateY(7px)','translateY(0px)']},{duration:0.23,ease:[.2,.8,.2,1]});
 }
 function cascade(nodes){
  if(!nodes.length||!fx())return;
  HouseFX.animate(nodes,{opacity:[.45,1],y:[5,0],delay:HouseFX.stagger(45),duration:245,ease:'out(3)'});
 }
 function selectSection(){
  if(modal.hidden)return;
  const id=body.dataset.openSection;
  rows.forEach(b=>{if(b.dataset.room===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(id!=='chat')reveal(q('#'+id+' .districtCard'));
 }
 new MutationObserver(selectSection).observe(body,{attributes:true,attributeFilter:['data-open-section']});
 selectSection();
 const startPanel=q('#clubStartPanel');
 new MutationObserver(()=>{if(!startPanel.hidden)cascade(all('a .club-pixel-icon',startPanel))}).observe(startPanel,{attributes:true,attributeFilter:['hidden']});
 for(const dialog of all('dialog:not(#homeVisit)')){
  new MutationObserver(()=>{if(dialog.open)reveal(dialog)}).observe(dialog,{attributes:true,attributeFilter:['open']});
 }
 const greet=()=>{if(q('#gate').hidden)cascade(all('#sectionNav>a .club-pixel-icon'))};
 new MutationObserver(greet).observe(q('#gate'),{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('DOMContentLoaded',greet,{once:true});
 // Swipe one tab at a time. Vertical scrolling and browser edge gestures stay native.
 for(const tabs of all('.plans-switch,#libKinds')){
  let start;
  tabs.addEventListener('touchstart',e=>{
   const t=e.touches[0];start=e.touches.length===1&&t.clientX>24&&t.clientX<innerWidth-24?t:null;
  },{passive:true});
  tabs.addEventListener('touchend',e=>{
   if(!start)return;
   const t=e.changedTouches[0],x=t.clientX-start.clientX,y=t.clientY-start.clientY;start=null;
   if(Math.abs(x)>Math.max(46,Math.abs(y)*1.6)){
    const buttons=all('button',tabs),i=buttons.findIndex(b=>b.ariaPressed==='true');
    const next=buttons[i+(x<0?1:-1)];if(next){e.preventDefault();next.click()}
   }
  },{passive:false});
  tabs.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(b&&fx()&&b.animate)HouseFX.transition(b,{opacity:[.56,1]},{duration:.22});
  });
 }
 // Desktop preview stays next to the thumbnail without following the cursor.
 const preview=create('div','albumPeek','<img alt=""><span></span>');preview.hidden=true;
 preview.setAttribute('aria-hidden','true');modal.append(preview);
 let timer;
 function dismiss(){clearTimeout(timer);preview.hidden=true;q('img',preview).removeAttribute('src')}
 q('#gal').addEventListener('pointerover',e=>{
  const shot=e.target.closest('.gal-shot');if(!shot||shot.contains(e.relatedTarget)||!matchMedia('(hover:hover) and (min-width:1000px)').matches)return;
  dismiss();
  timer=setTimeout(()=>{
   if(!shot.isConnected||!shot.matches(':hover')||modal.hidden)return;
   const rect=shot.getBoundingClientRect();
   q('img',preview).src=q('img',shot).src;q('span',preview).textContent=q('small',shot.parentNode).textContent;
   preview.style.left=(rect.right+340<innerWidth?rect.right+14:Math.max(10,rect.left-334))+'px';
   preview.style.top=Math.max(10,Math.min(innerHeight-380,rect.top))+'px';
   preview.hidden=false;reveal(preview);
  },320);
 });
 q('#gal').addEventListener('pointerout',e=>{if(!e.target.closest('.gal-shot')?.contains(e.relatedTarget))dismiss()});
 body.addEventListener('scroll',dismiss,{passive:true});
 document.addEventListener('pointerdown',dismiss,true);
 document.addEventListener('keydown',dismiss,true);
})();
