(() => {
 const scene=document.querySelector('.buildingBody');
 const balloon='<svg viewBox="0 0 24 34" width="48" height="68" shape-rendering="crispEdges" aria-hidden="true"><path fill="#412e40" d="M7 1h10v2h4v4h2v9h-2v4h-3v3h-2v5h1v5H7v-5h1v-5H6v-3H3v-4H1V7h2V3h4z"/><path fill="#cb5540" d="M7 2h10v2h3v4h2v7h-2v4h-3v3H7v-3H4v-4H2V8h2V4h3z"/><path fill="#ffda88" d="M10 2h4v5h2v9h-2v6h-4v-6H8V7h2zM9 29h6v3H9z"/><path fill="#fff1cd" d="M5 6h2v5H5zM9 23h6v4H9z"/></svg>';
 const buttons={};
 for(const id of ['events','help']){
   const b=document.createElement('button');
   b.className='yardSignal '+id;b.hidden=true;b.type='button';
   b.innerHTML=(id==='events'?balloon:dfIcon('help'))+'<span></span>';
   b.onclick=()=>dfOpen(id);buttons[id]=b;scene.append(b);
 }
 window.houseSignal=(id,rows)=>{
   const b=buttons[id];b.hidden=!rows.length;
   if(!rows.length)return;
   b.title=id==='events'?rows[0].title:'Нужна помощь';
   b.querySelector('span').textContent=id==='events'?new Date(rows[0].date+'T12:00:00').toLocaleDateString('ru',{day:'numeric',month:'short'}):'Помощь · '+rows.length;
   b.setAttribute('aria-label',b.title+' · '+b.textContent);
 };
 const studio=document.getElementById('sticker-studio');
 studio.innerHTML='<div class="stickerDesk"><div class="preview"></div><label>Персонаж <select></select></label><div class="destination"></div><button class="btn">Отправить стикер</button></div>';
 const picker=studio.querySelector('select'),send=studio.querySelector('button');
 tenants.forEach((v,i)=>picker.add(new Option(names[i],v)));
 picker.onchange=()=>studio.querySelector('.preview').innerHTML=CHARS[picker.value]();
 picker.onchange();
 let target;
 const update=()=>{
   target=msgr.active;
   studio.querySelector('.destination').textContent='Кому — '+(target==='all'?'Все друзья':document.getElementById('convTitle').textContent);
 };
 new MutationObserver(update).observe(studio,{attributes:true,attributeFilter:['hidden']});
 send.onclick=async()=>{
   if(target!==msgr.active){update();return toast('Диалог изменился. Проверь получателя.')}
   send.disabled=true;
   try{if(await sendSticker(picker.value))dfOpen('chat');else toast('Стикер не отправлен')}
   finally{send.disabled=false}
 };
 const icons=new Set(['calendar','chat','library','heart','photo','sticker','users','home','help','gallery','events']);
 const decorate=root=>{
   for(const svg of root.querySelectorAll('svg.ui-icon[data-icon]')){
     if(icons.has(svg.dataset.icon))svg.outerHTML=dfIcon(svg.dataset.icon);
   }
 };
 const pane=document.getElementById('sectionWindow');decorate(pane);
 new MutationObserver(changes=>{
   for(const change of changes)for(const el of change.addedNodes)if(el.nodeType===1&&!el.matches('.club-pixel-icon'))decorate(el.parentElement||el);
 }).observe(pane,{subtree:true,childList:true});
})();
