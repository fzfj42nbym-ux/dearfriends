// Chat metadata follows the message's RLS visibility. Never keep a second copy of deleted text.
window.clubActivity=(()=>{
 const log=$('#msgrMsgs'), drafts=new Map();
 let room=null, marks=[], extra=new Map(), seq=0, timer, reading=false, ready=false;
 const node=(tag,id)=>{const el=document.createElement(tag);el.id=id;return el};
 const pins=node('div','pinBar'),reply=node('div','replyBar');
 pins.hidden=reply.hidden=true;log.before(pins);$('#msgrForm').before(reply);
 const pinIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 3l7 7-3 1-4 5v4L4 10h4l5-4zM9 15l-6 6"/></svg>';
 const replyIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M10 5 3 12l7 7v-4c5 0 8 0 11 4 0-7-3-10-11-10z"/></svg>';
 const detail=node('dialog','messageDetail');
 detail.className='activityDialog';detail.setAttribute('aria-labelledby','detailTitle');
 detail.innerHTML='<header><b id="detailTitle"></b><button type="button" aria-label="Закрыть">×</button></header><main></main>';
 document.body.append(detail);
 detail.querySelector('button').onclick=()=>detail.close();
 const show=(title,html)=>{detail.querySelector('b').textContent=title;detail.querySelector('main').innerHTML=html;if(!detail.open)detail.showModal()};
 const name=email=>memberName(msgr.mem.get(String(email).toLowerCase()));
 const stamp=value=>new Date(value).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 const item=id=>msgr.rows.find(r=>r.id===id)||extra.get(id);
 const preview=r=>r?chatAuthor(r)+' · '+(r.text||r.attachments?.[0]?.name||'Вложение').slice(0,100):'Сообщение недоступно';
 const pinFor=id=>marks.find(m=>m.kind==='pin'&&m.target===id);
 const readers=id=>marks.filter(m=>m.kind==='seen'&&m.target===id);
 const atEnd=()=>log.scrollHeight-log.scrollTop-log.clientHeight<45;
 function reset(){
  room=null;seq++;ready=false;marks=[];extra.clear();pins.hidden=reply.hidden=true;
  pins.replaceChildren();reply.replaceChildren();clearTimeout(timer);detail.close();
 }
 function displayReply(){
  const target=drafts.get(room),r=item(target);
  reply.hidden=!target;
  reply.innerHTML=target?'<span>Ответ · '+esc(preview(r))+'</span><button type="button" aria-label="Отменить ответ">×</button>':'';
 }
 reply.onclick=()=>{drafts.delete(room);displayReply();$('#msgrT').focus()};
 function decorate(){
  if(!room||room!==msgr.active)return;
  const bottom=atEnd(), pinned=marks.filter(m=>m.kind==='pin');
  pins.hidden=!pinned.length;
  pins.innerHTML=pinned.length?'<button type="button" data-jump="'+pinned[0].target+'">'+pinIcon+'<span>'+esc(preview(item(pinned[0].target)))+'</span></button><button type="button" data-pins>Закрепы · '+pinned.length+'</button>':'';
  displayReply();
  for(const el of log.querySelectorAll('.mm[data-message-id]')){
   const id=Number(el.dataset.messageId),r=item(id);if(!r)continue;
   const quote=el.querySelector('.quoted');
   if(quote)quote.textContent=preview(item(r.reply_id));
   const pin=el.querySelector('[data-pin]'),m=pinFor(id);
   if(pin){
    pin.setAttribute('aria-pressed',String(!!m));
    pin.title=m?(m.actor===myEmail?'Открепить':'В закреплённых'):'Закрепить';
    pin.setAttribute('aria-label',pin.title);
   }
   const state=el.querySelector('[data-readers]');
   if(state){
    const n=readers(id).length;
    state.textContent=n?'✓✓'+(room==='all'||n>1?' '+n:''):'✓';
    state.title=n?'Прочитали · '+n:'Отправлено';
    state.setAttribute('aria-label',state.title);
    state.classList.toggle('seen',n>0);
   }
  }
  if(bottom)log.scrollTop=log.scrollHeight;
  scheduleRead();
 }
 function quote(r){return r.reply_id?'<button type="button" class="quoted" data-jump="'+Number(r.reply_id)+'">'+esc(preview(item(r.reply_id)))+'</button>':''}
 function footer(r,time){
  if(!r.id)return time;
  return '<div class="messageFoot"><button type="button" data-answer title="Ответить" aria-label="Ответить">'+replyIcon+'</button><button type="button" data-pin aria-label="Закрепить">'+pinIcon+'</button>'+time+(ownMessage(r)?'<button type="button" data-readers title="Отправлено" aria-label="Отправлено">✓</button>':'')+'</div>';
 }
 function queryFor(scope){
  return scope==='all'?SB.from('chat').select('*'):SB.from('messages').select('*').eq('conversation_id',scope);
 }
 async function refresh(){
  const scope=msgr.active,token=++seq;
  if(!SB||!scope||room!==scope)return;
  try{
   const ids=msgr.rows.map(r=>r.id);
   const [p,s]=await Promise.all([
    SB.from('message_marks').select('*').eq('scope',scope).eq('kind','pin').order('id',{ascending:false}),
    ids.length?SB.from('message_marks').select('*').eq('scope',scope).eq('kind','seen').in('target',ids):{data:[]}
   ]);
   if(token!==seq)return;
   const next=[...(checked(p)||[]),...(checked(s)||[])];
   const missing=[...new Set([...next.filter(m=>m.kind==='pin').map(m=>m.target),...msgr.rows.map(r=>r.reply_id),drafts.get(scope)].filter(id=>id&&!ids.includes(id)))];
   const originals=missing.length?checked(await queryFor(scope).in('id',missing)):[];
   if(token!==seq)return;
   extra=new Map((originals||[]).map(r=>[r.id,r]));
   if(drafts.has(scope)&&!item(drafts.get(scope))){
    drafts.delete(scope);messageStatus('Исходное сообщение недоступно. Ответ отменён.',true,scope);
   }
   marks=next;ready=true;decorate();
  }catch{if(token===seq)messageStatus('Не удалось обновить закрепы и прочтения.',true,scope)}
 }
 function rendered(){
  if(room!==msgr.active){reset();room=msgr.active}
  decorate();refresh();
 }
 function scheduleRead(){clearTimeout(timer);timer=setTimeout(readVisible,450)}
 async function readVisible(){
  if(!SB||!ready||reading||!room||room!==msgr.active||document.hidden||appNavigation.active!=='chat'||document.querySelector('dialog[open],#lb.on,#pickDm.on,#pickGrp.on')||!log.clientHeight)return;
  const view=log.getBoundingClientRect(), batch=[],scope=room;
  for(const el of log.querySelectorAll('.mm:not(.me)[data-message-id]')){
   const r=item(Number(el.dataset.messageId)),rect=el.getBoundingClientRect();
   if(!r?.author_email||ownMessage(r)||readers(r.id).some(m=>m.actor===myEmail))continue;
   const visible=Math.min(rect.bottom,view.bottom,innerHeight)-Math.max(rect.top,view.top,0);
   if(visible>=Math.min(view.height,rect.height)*.65&&visible>0)batch.push({kind:'seen',scope,target:r.id});
  }
  if(!batch.length)return;
  reading=true;
  try{
   checked(await SB.from('message_marks').upsert(batch,{onConflict:'scope,target,kind,actor',ignoreDuplicates:true}));
   if(room===scope){marks.push(...batch.filter(b=>!readers(b.target).some(m=>m.actor===myEmail)).map(b=>({...b,actor:myEmail})));scheduleRead()}
   queueInbox();
  }catch{/* Retry on scroll or reconnect. */}
  finally{reading=false;if(scope!==room)scheduleRead()}
 }
 log.addEventListener('scroll',scheduleRead,{passive:true});
 document.addEventListener('visibilitychange',scheduleRead);
 document.addEventListener('close',scheduleRead,true);
 async function jump(id){
  const scope=msgr.active;
  if(!scope)return;
  if($('#chatSearch').value)$('#chatSearchClose').click();
  const el=log.querySelector('[data-message-id="'+id+'"]');
  if(el){
   log.scrollTop+=el.getBoundingClientRect().top-log.getBoundingClientRect().top-(log.clientHeight-el.offsetHeight)/2;
   el.classList.add('located');setTimeout(()=>el.classList.remove('located'),1800);return;
  }
  try{
   const r=(checked(await queryFor(scope).eq('id',id))||[])[0];
   if(scope!==msgr.active)return;
   if(!r)return show('Сообщение недоступно','Оно удалено или скрыто.');
   show(chatAuthor(r)+' · '+stamp(Number(r.ts)),esc(r.text||r.attachments?.[0]?.name||'Вложение'));
  }catch{messageStatus('Не удалось открыть сообщение.',true,scope)}
 }
 function showPins(){
  const list=marks.filter(m=>m.kind==='pin');
  if(!list.length)return detail.close();
  show('Закреплённые сообщения',list.map(m=>'<div class="pinItem"><button data-jump="'+m.target+'">'+esc(preview(item(m.target)))+'</button>'+(m.actor===myEmail?'<button data-unpin="'+m.target+'">Открепить</button>':'')+'</div>').join(''));
 }
 let busy=false;
 async function toggle(id){
  if(!room||busy)return;
  const scope=room,m=pinFor(id);
  if(m&&m.actor!==myEmail)return showPins();
  busy=true;
  try{
   checked(await (m?SB.from('message_marks').delete().eq('id',m.id):SB.from('message_marks').insert({scope,target:id,kind:'pin'})));
   if(scope===room){await refresh();if(detail.open)showPins()}
  }catch{if(room===scope){messageStatus('Не удалось изменить закрепление.',true,scope);refresh()}}
  finally{busy=false}
 }
 function action(e){
  const b=e.target.closest('button');if(!b)return;
  const id=Number(b.closest('.mm')?.dataset.messageId);
  if(b.hasAttribute('data-answer')){
   if(msgr.sending.has(room))return;
   const bottom=atEnd();drafts.set(room,id);displayReply();$('#msgrT').focus();if(bottom)log.scrollTop=log.scrollHeight;
  }else if(b.hasAttribute('data-pin'))toggle(id);
  else if(b.dataset.unpin)toggle(Number(b.dataset.unpin));
  else if(b.hasAttribute('data-pins'))showPins();
  else if(b.dataset.jump){detail.close();jump(Number(b.dataset.jump))}
  else if(b.hasAttribute('data-readers')){
   const list=readers(id);
   show('Статус сообщения',list.length?'<strong>Прочитали</strong>'+list.map(m=>'<p>'+esc(name(m.actor))+' · '+esc(stamp(m.created_at))+'</p>').join(''):'Отправлено. Отметок о прочтении пока нет.');
  }
 }
 for(const root of [pins,log,detail])root.addEventListener('click',action);
 let markTimer;
 function queueMarks(){clearTimeout(markTimer);markTimer=setTimeout(refresh,160)}

 const center=node('dialog','clubInbox');
 center.className='activityDialog';center.setAttribute('aria-labelledby','inboxTitle');
 center.innerHTML='<header><b id="inboxTitle">Уведомления</b><button type="button" aria-label="Закрыть">×</button></header>'+
 '<div class="inboxActions"><select aria-label="Фильтр уведомлений"><option value="all">Все</option><option value="unread">Непрочитанные</option><option value="chat">Переписка</option><option value="club">В доме</option></select><button data-all>Прочитать все</button></div>'+
 '<div id="inboxScroll"><p role="status"></p><div id="inboxList"></div><button data-next hidden>Показать ещё</button></div>'+
 '<details><summary>Настройки на устройстве</summary></details>';
 document.body.append(center);
 const list=$('#inboxList'), filter=center.querySelector('select'), status=center.querySelector('p');
 const labels={message:'Новое сообщение',reply:'Ответ на сообщение',pin:'Закреплено сообщение',reaction:'Реакция на сообщение',events:'Новая встреча',help:'Просьба о помощи',response:'Отклик на просьбу',photos:'Новое фото',challenges:'Новый челлендж',receipts:'Добавлен чек',fund:'Пополнение фонда'};
 const chatKinds=['message','reply','pin','reaction'];
 const dest={photos:'gallery'};
 let bell,entries=[],total=0,limit=30,version=0,inboxTimer;
 function attach(button,settings){
  bell=button;center.querySelector('details').append(settings);
  bell.onclick=()=>{center.showModal();loadInbox();$('#inboxScroll').scrollTop=0};
  loadInbox();
 }
 function badge(){
  if(!bell)return;
  if(total)bell.dataset.count=total>99?'99+':String(total);else delete bell.dataset.count;
  bell.setAttribute('aria-label','Уведомления'+(total?', непрочитанных '+total:''));
  center.querySelector('[data-all]').disabled=!total;
 }
 function queueInbox(){clearTimeout(inboxTimer);inboxTimer=setTimeout(loadInbox,180)}
 function draw(){
  const focus=document.activeElement?.dataset.notice;
  if(!center.open)return;
  list.innerHTML=entries.map(n=>{
   const dm=n.scope==='all'?'Все друзья':msgr.convs.find(c=>c.id===n.scope)?.who;
   const by=name(n.actor)+(dm?' · '+dm:'');
   return '<div class="notice'+(n.seen?'':' fresh')+'"><button data-notice="'+n.id+'"><strong>'+esc(labels[n.kind]||'В доме')+'</strong><span>'+esc(by)+'</span><small>'+esc(stamp(n.created_at))+'</small></button>'+
    '<button data-toggle="'+n.id+'" aria-label="'+(n.seen?'Отметить непрочитанным':'Отметить прочитанным')+'" title="'+(n.seen?'Отметить непрочитанным':'Отметить прочитанным')+'">'+(n.seen?'○':'✓')+'</button></div>';
  }).join('');
  if(focus)list.querySelector('[data-notice="'+focus+'"]')?.focus({preventScroll:true});
  status.textContent=entries.length?'':filter.value==='unread'?'Все уведомления прочитаны.':'Здесь появятся новые уведомления.';
 }
 async function loadInbox(){
  if(!SB||!bell||document.hidden)return;
  const token=++version;
  try{
   const count=SB.from('club_inbox').select('id',{head:true,count:'exact'}).eq('seen',false);
   let q=SB.from('club_inbox').select('*').order('id',{ascending:false}).limit(limit+1);
   if(filter.value==='unread')q=q.eq('seen',false);
   if(filter.value==='chat')q=q.in('kind',chatKinds);
   if(filter.value==='club')q=q.in('kind',Object.keys(labels).filter(k=>!chatKinds.includes(k)));
   const [res,rows]=await Promise.all([count,center.open?q:null]);
   if(token!==version)return;
   checked(res);total=res.count||0;badge();
   if(rows){
    const data=checked(rows)||[];entries=data.slice(0,limit);
    center.querySelector('[data-next]').hidden=data.length<=limit;draw();
   }
  }catch{if(token===version)status.textContent='Не удалось обновить уведомления. Открой центр повторно.'}
 }
 async function mark(n){
  try{
   let q=SB.from('club_inbox').update({seen:n?!n.seen:true});
   checked(await (n?q.eq('id',n.id):q.eq('seen',false)));
   await loadInbox();
  }catch{status.textContent='Не удалось изменить отметку. Повтори попытку.'}
 }
 filter.onchange=()=>{limit=30;$('#inboxScroll').scrollTop=0;list.replaceChildren();loadInbox()};
 center.addEventListener('close',()=>{list.replaceChildren();entries=[];center.querySelector('details').open=false});
 center.querySelector('header button').onclick=()=>center.close();
 center.querySelector('[data-all]').onclick=()=>mark(null);
 center.querySelector('[data-next]').onclick=()=>{limit+=30;loadInbox()};
 list.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const n=entries.find(x=>x.id===Number(b.dataset.toggle||b.dataset.notice));if(!n)return;
  if(b.dataset.toggle)return mark(n);
  center.close();if(!n.seen)mark(n);
  if(chatKinds.includes(n.kind)){
   openSection('chat');await openConv(n.scope);
   if(msgr.active===n.scope)jump(n.target);
  }else if(labels[n.kind]){
   const section=dest[n.scope]||n.scope;
   openSection(section);
   if(section==='events'||section==='help')await clubPlans.locate(section,n.target);
   if(appNavigation.active!==section)return;
   const body=$('#sectionWindowBody'),id=Number(n.target);
   const target=body.querySelector('#'+section+' :is([data-plan-id="'+id+'"],[data-photo-id="'+id+'"],[data-challenge-id="'+id+'"],[data-id="'+id+'"])');
   if(target){
    target.scrollIntoView({block:'center'});
    target.classList.add('noticeTarget');setTimeout(()=>target.classList.remove('noticeTarget'),2200);
   }else body.scrollTop=0;
  }
 };
 return {reset,rendered,quote,footer,attach,queueInbox,queueMarks,
  pending:id=>drafts.get(id),sent(id,target){if(drafts.get(id)===target)drafts.delete(id);if(id===room)displayReply()}};
})();
