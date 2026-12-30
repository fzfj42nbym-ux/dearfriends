// A desktop launcher over the existing live house. All ten applications retain
// their original sections, authentication, history and data handlers.
(() => {
 const root=document.documentElement,nav=$('#mainNav'),launcher=$('#sectionNav'),home=$('#homeDashboard'),house=$('#residence'),win=$('#sectionWindow'),card=win.querySelector('.section-window-card');
 const account=$('#accountNav'),close=$('#sectionWindowClose');
 if(!root.matches('[data-style=house]')||!launcher||!house)return;
 const ids=['chat','gallery','events','library','help','birthdays','wishlists','challenges','fund','receipts'];
 const labels={events:'Анонсы',wishlists:'Желания',fund:'Общий фонд'};
 const make=(tag,cls,html)=>{const el=document.createElement(tag);el.className=cls;el.innerHTML=html;return el};
 for(const id of ids){const link=launcher.querySelector('a[href="#'+id+'"]');if(!link)continue;
  if(labels[id])link.querySelector('.nav-label').textContent=labels[id];
  launcher.append(link);
 }
 $('#clubStart').hidden=true;$('#clubStartPanel').hidden=true;
 launcher.setAttribute('role','navigation');launcher.setAttribute('aria-label','Ярлыки рабочего стола');home.append(launcher);
 function shortcut(id,label,icon){const b=make('button','desktop-shortcut',dfIcon(icon)+'<span>'+label+'</span>');b.type='button';b.id='desktop'+id;b.setAttribute('aria-label',label);launcher.append(b);return b}
 const houseBtn=shortcut('House','Дом','home'),walkBtn=shortcut('Walk','Прогулка','street');
 // The actual house can still be explored at its original scale, including
 // individual apartments and the guided camera. On the desktop it is inert.
 const showHouse=()=>{if(!$('#gate').hidden)return false;root.classList.add('df-house-open');house.inert=false;launcher.inert=true;window.dfHouseOverview?.();return true};
 const desktop=()=>{root.classList.remove('df-house-open');house.inert=true;launcher.inert=!win.hidden||!$('#gate').hidden;window.dfHouseOverview?.();};
 houseBtn.onclick=()=>{if(showHouse())$('#wellBack').focus({preventScroll:true})};
 walkBtn.onclick=()=>{if(showHouse())requestAnimationFrame(()=>$('#tourStart').click())};
 const back=make('button','desktop-back',dfIcon('home')+'<span>Рабочий стол</span>');back.type='button';back.id='wellBack';back.onclick=()=>{desktop();houseBtn.focus({preventScroll:true})};
 house.querySelector('.buildingBar').prepend(back);
 const logo=nav.querySelector('.logo');logo.title='Рабочий стол';logo.setAttribute('aria-label','Рабочий стол');const brand=logo.querySelector('.yardBrand');if(brand?.lastChild?.nodeType===Node.TEXT_NODE)brand.lastChild.textContent='Dear Friends';
 logo.addEventListener('click',()=>{desktop()});
 const dock=make('div','desktop-pins','');dock.setAttribute('aria-label','Панель задач');
 function pin(id,label){const b=make('button','desktop-pin',dfIcon(id)+'<span>'+label+'</span>');b.type='button';b.dataset.desktopPin=id;b.setAttribute('aria-label',label);b.onclick=()=>{desktop();if(appNavigation.active===id)closeSection();else openSection(id,b)};dock.append(b);return b}
 pin('chat','Чат');pin('gallery','Галерея');
 const resume=make('button','desktop-pin desktop-resume','');resume.type='button';resume.hidden=true;let minimized=null;
 resume.onclick=()=>{if(!minimized)return;const id=minimized;minimized=null;resume.hidden=true;desktop();openSection(id,resume)};dock.append(resume);
 nav.querySelector('.nav-content').prepend(dock);
 const hub=$('#neighbors'),tray=house.querySelector('.systemTray');
 dock.before(hub);account.prepend(tray);
 const search=$('#quickRoom');account.prepend(search);
 // The section remains a single modeless window. No duplicate data or drafts.
 const minimize=make('button','desktop-window-button','−'),maximize=make('button','desktop-window-button','□');
 minimize.type=maximize.type='button';minimize.id='desktopMinimize';maximize.id='desktopMaximize';minimize.setAttribute('aria-label','Свернуть');maximize.setAttribute('aria-label','Развернуть');maximize.setAttribute('aria-pressed','false');
 close.before(minimize,maximize);close.innerHTML='×';close.title='Закрыть';close.setAttribute('aria-label','Закрыть раздел');
 minimize.onclick=()=>{if(!appNavigation.active)return;if(appNavigation.active==='chat'&&window.chatVoice?.busy()){messageStatus('Заверши или отмени запись перед сворачиванием.');return}if(appNavigation.active==='chat')window.chatAudio?.pause();minimized=appNavigation.active;resume.hidden=false;resume.innerHTML=dfIcon(minimized)+'<span>'+esc(sectionMeta[minimized][1])+'</span>';resume.setAttribute('aria-label','Восстановить '+sectionMeta[minimized][1]);closeSection({preserveConversation:true,focus:false});resume.focus({preventScroll:true})};
 maximize.onclick=()=>{const max=card.classList.toggle('desktop-maximized');maximize.setAttribute('aria-pressed',String(max));maximize.setAttribute('aria-label',max?'Восстановить размер':'Развернуть');maximize.textContent=max?'❐':'□'};
 const sync=()=>{
  if(!$('#gate').hidden){minimized=null;resume.hidden=true;}
  const active=appNavigation.active;dock.querySelectorAll('[data-desktop-pin]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.desktopPin===active)));
  if(active){if(active===minimized){minimized=null;resume.hidden=true;}launcher.inert=true;}
  else{launcher.inert=root.classList.contains('df-house-open')||!$('#gate').hidden;card.classList.remove('desktop-maximized');maximize.setAttribute('aria-pressed','false');maximize.setAttribute('aria-label','Развернуть');maximize.textContent='□'}
  house.inert=!root.classList.contains('df-house-open')||!win.hidden||!$('#gate').hidden;
 };
 // A previously visited room closes to the launcher, and no keyboard focus
 // can land on wallpaper or the invisible shortcuts during exploration.
 new MutationObserver(sync).observe(win,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(sync).observe($('#gate'),{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(sync).observe($('#sectionWindowBody'),{attributes:true,attributeFilter:['data-open-section']});
 $('#floorWalk').addEventListener('close',()=>{desktop();walkBtn.focus({preventScroll:true})});
 root.classList.add('df-desktop');win.setAttribute('aria-modal','false');desktop();sync();measureNav();
 window.dfDesktop={desktop,showHouse};
})();
