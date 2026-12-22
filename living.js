// Only members with an active, visible page refresh their apartment lights.
window.clubLife=(()=>{
 const statusBar=$('#residence .buildingBar'),viewer=$('#homeVisit');
 const lights=new Map(),unread=new Map();
 let today=[],current=[],connected=false,lastDay='',running=false,lightsLoaded=false;
 const hub=document.createElement('button');
 hub.type='button';hub.id='neighbors';hub.setAttribute('aria-haspopup','dialog');
 statusBar.prepend(hub);
 const panel=document.createElement('dialog');
 panel.id='doorphone';panel.setAttribute('aria-label','Соседи');
 panel.innerHTML='<header class="visitHead">'+dfIcon('home')+'<strong>Домофон</strong><button aria-label="Закрыть">×</button></header><div class="neighbors"></div>';
 document.body.append(panel);
 const month=$('.home-month');
 panel.append(month);
 panel.querySelector('header button').onclick=()=>panel.close();
 panel.addEventListener('click',e=>{
   if(e.target===panel||e.target.closest('[data-open-section],[data-home-library-kind]'))panel.close();
 });
 hub.onclick=()=>{update();panel.showModal()};
 const hot=m=>Date.now()-(lights.get(m?.email)||0)<90000;
 const presence=m=>!m||!lightsLoaded&&!hot(m)?'Статус неизвестен':hot(m)?'Дома':'Не в сети';
 const byChar=id=>msgr.mem.get(msgr.charOf?.get(id));
 const celebrate=m=>m&&today.some(b=>b.email===m.email);
 function chatButton(m){
   const b=document.createElement('button');b.type='button';b.className='mini dmResident';
   b.textContent='Написать';b.setAttribute('aria-label','Написать · '+m.name);
   b.onclick=async()=>{
     if(viewer.open)viewer.close();
     if(panel.open)panel.close();
     if(await startDm(m.email))openSection('chat');
   };
   return b;
 }
 function visit(family){
   current=family;
   const box=viewer.querySelector('.roomStatus');box.replaceChildren();
   if(!family.length)box.textContent='Свободная квартира';
   for(const i of family){
     const m=byChar(tenants[i]),line=document.createElement('div');
     line.innerHTML='<b>'+names[i]+'</b>';
     const status=document.createElement('small');status.dataset.light=tenants[i];line.append(status);
     if(m&&m.email!==myEmail)line.append(chatButton(m));
     box.append(line);
   }
   update();
 }
 function update(){
   const people=[...msgr.mem.values()];
   const count=people.filter(m=>m.char&&hot(m)).length;
   const total=[...unread.values()].reduce((s,r)=>s+r.count,0);
   const chatLink=document.querySelector('#sectionNav a[href="#chat"]');
   if(chatLink){
     if(total)chatLink.dataset.unread=total>99?'99+':String(total);
     else delete chatLink.dataset.unread;
     chatLink.setAttribute('aria-label',total?'Чат, непрочитанных сообщений '+total:'Чат');
   }
   hub.innerHTML=dfIcon('home')+'<span>Дома · '+count+'</span>'+(total?'<b>✉ '+total+'</b>':'')+(today.length?'<b>🎂</b>':'');
   hub.title='Домофон · кто дома, сообщения и выбор месяца';
   const litHomes=new Set();
   for(const flat of document.querySelectorAll('.flat')){
     const figures=[...flat.querySelectorAll('.resident[data-person]')];
     for(const figure of figures){const i=Number(figure.dataset.person),m=byChar(tenants[i]);const can=!!m&&m.email.toLowerCase()!==myEmail;figure.classList.toggle('can-chat',can);figure.title=names[i]+' · '+occupations[i]+(can?' · Написать':'')}
     const family=figures.map(n=>byChar(tenants[n.dataset.person])).filter(Boolean);
     const lit=family.some(hot);
     if(lit)litHomes.add(Number(flat.dataset.apt));
     flat.classList.toggle('lit',lit);
     flat.classList.toggle('lights-off',lightsLoaded&&!lit);
     flat.classList.toggle('party',family.some(celebrate));
     flat.classList.toggle('mail',family.some(m=>[...unread.values()].some(r=>r.email===m.email)));
   }
   window.setHouseWindowPresence?.(litHomes);
   viewer.classList.toggle('room-lights-off',lightsLoaded&&!current.some(i=>hot(byChar(tenants[i]))));
   for(const el of viewer.querySelectorAll('[data-light]')){
     const m=byChar(el.dataset.light);
     el.textContent=(m?' '+presence(m):'')+(celebrate(m)?' · день рождения':'');
   }
   const list=panel.querySelector('.neighbors');
   if(panel.open&&document.activeElement?.closest('.neighbors'))return;
   list.replaceChildren();
   for(const [id,r] of unread){
     const b=document.createElement('button');b.className='mini incoming';
     b.textContent='✉ '+r.name+' · '+r.count+(id==='all'?' · общий чат':'');
     b.onclick=async()=>{panel.close();openSection('chat');await loadConvs();await openConv(id)};
     list.append(b);
   }
   for(const m of people){
     const line=document.createElement('div');
     line.innerHTML=AVA(m.email)+'<span>'+esc(m.name)+(m.email===myEmail?' · ты':'')+(celebrate(m)?' 🎂':'')+'</span><small>'+presence(m)+'</small>';
     if(m.email!==myEmail)line.append(chatButton(m));
     list.append(line);
   }
   if(!connected)list.insertAdjacentHTML('beforeend','<small>Ожидаем подключение к обновлениям…</small>');
 }
 function reading(id){
   if(appNavigation.active==='chat'&&!document.hidden)unread.delete(id);
   if(id!=='all')document.querySelector('.birthdayNote')?.remove();
   update();
 }
 function message(p,all){
   if(p.eventType!=='INSERT')return;
   const row=p.new,id=all?'all':row.conversation_id;
   const sender=row.author_email?msgr.mem.get(String(row.author_email).toLowerCase()):(all?memberByName(row.name):null);
   const email=row.author_email||sender?.email;
   if(email===myEmail||(!document.hidden&&appNavigation.active==='chat'&&msgr.active===id))return;
   const index=tenants.indexOf(sender?.char);
   const flat=index>=0&&document.querySelector('.resident[data-person="'+index+'"]')?.closest('.flat');
   if(flat){
     const bubble=document.createElement('span');bubble.className='talkBubble';bubble.setAttribute('aria-hidden','true');
     bubble.innerHTML='<i></i><i></i><i></i>';
     flat.querySelector('.talkBubble')?.remove();flat.append(bubble);
     setTimeout(()=>bubble.remove(),5200);
   }
   unread.set(id,{name:sender?memberName(sender):'Новое сообщение',email,count:1+(unread.get(id)?.count||0)});
   update();
 }
 function birthdays(rows){
   today=rows;update();
   const chat=$('#msgrMsgs');
   document.querySelector('.birthdayNote')?.remove();
   if(today.length&&msgr.active==='all'){
     const note=document.createElement('div');note.className='birthdayNote';
     note.textContent='🎂 '+today.map(m=>m.name||'Друг').join(', ')+', с днём рождения! Пусть дома всегда ждут друзья.';
     chat.before(note);
   }
 }
 function light(row){
   if(!row?.owner)return;
   lights.set(row.owner,Date.parse(row.touched));update();
 }
 async function heartbeat(){
   if(document.hidden||running||!myEmail||!gate.hidden)return;
   running=true;
   try{
     const res=await SB.from('club_lights').upsert({owner:myEmail},{onConflict:'owner'});
     if(res.error)throw res.error;
     const rows=checked(await SB.from('club_lights').select('owner,touched'));
     lights.clear();for(const r of rows||[])lights.set(r.owner,Date.parse(r.touched));lightsLoaded=true;
     const day=homeCalendar().today;
     if(lastDay&&day!==lastDay){clubSocial.load();loadEvents();renderHomeMonth()}
     lastDay=day;
   }catch{hub.title='Не удалось обновить статусы'}
   finally{running=false;update()}
 }
 function catchUp(){
   if(document.hidden||!myEmail)return;
   heartbeat();window.clubActivity?.queueInbox();refreshConvs();refreshActive();clubWishes.load();loadEvents();loadHelp();
   if(['fund','receipts'].includes(appNavigation.active))clubFinance.load();
   if(['birthdays','challenges'].includes(appNavigation.active))clubSocial.load();
   if(appNavigation.active==='library')loadLibrary();
   if(appNavigation.active==='gallery')loadPhotos();
 }
 function start(){
   heartbeat();setInterval(heartbeat,30000);
   setInterval(()=>{if(!document.hidden){update();if(!connected)catchUp()}},20000);
   setInterval(()=>{if(!document.hidden)update()},10000);
   document.addEventListener('visibilitychange',catchUp);
   window.addEventListener('online',catchUp);
 }
 function connection(status){
   const was=connected;connected=status==='SUBSCRIBED';
   if(!was&&connected)catchUp();
   update();
 }
 function roster(){clubWishes.roster();if(viewer.open)visit(current);update()}
 update();
 return {start,roster,light,visit,message,reading,birthdays,connection,presence,greet:()=>birthdays(today)};
})();
