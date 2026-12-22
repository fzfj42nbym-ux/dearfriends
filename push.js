(() => {
 const panel=document.querySelector('#doorphone');
 if(!panel || !SB || document.querySelector('#pushPanel'))return;
 const box=document.createElement('div');
 box.id='pushPanel';
 box.innerHTML='<strong>Уведомления на этом устройстве</strong><p role="status">Проверяем подключение…</p><button type="button" class="mini" hidden>Включить уведомления</button> <button type="button" class="mini" hidden>Проверить</button>';
 panel.querySelector('header').after(box);
 const [toggle,test]=box.querySelectorAll('button'),note=box.querySelector('p');
 const bell=document.createElement('button');
 bell.type='button';bell.id='pushBell';bell.setAttribute('aria-haspopup','dialog');
 bell.innerHTML='<svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true"><path fill="#172f52" d="M7 1h2v2h3v2h1v5h2v3h-5v2H6v-2H1v-3h2V5h1V3h3z"/><path fill="#ffd678" d="M7 2h2v2h2v2h1v5h2v1H2v-1h2V6h1V4h2zM7 13h2v1H7z"/><path fill="#fff5c3" d="M6 5h2v2H6v3H5V7h1z"/></svg>';
 bell.title='Уведомления';bell.setAttribute('aria-label',bell.title);
 document.querySelector('#out')?.before(bell);
 bell.onclick=()=>{
  document.querySelector('#neighbors').click();
  panel.scrollTop=0;
 };
 window.clubActivity?.attach(bell,box);
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
 if(apple&&!installed){
  note.textContent='Открой dearfriends.ru в Safari → Поделиться → На экран «Домой». Если есть пункт «Открывать как веб-приложение», включи его. Запусти с иконки без панели Safari и нажми колокольчик.';
  return;
 }
 if(!('serviceWorker' in navigator && 'Notification' in window)){
  note.textContent=apple?'Для уведомлений нужна iOS 16.4 или новее и запуск с экрана «Домой».':'Этот браузер не поддерживает уведомления.';
  return;
 }
 const denied=apple?'Разреши уведомления в Настройки → Уведомления → Dear Friends и вернись сюда.':'Разреши уведомления для dearfriends.ru в настройках браузера.';
 let registration,subscription,key,active=false,busy=false,stopped=false;
 function status(message){
  toggle.hidden=false;toggle.disabled=false;test.hidden=!active;
  toggle.textContent=active?'Отключить уведомления':key?'Включить уведомления':'Повторить подключение';
  bell.dataset.active=String(active);
  bell.title=active?'Уведомления включены':'Настроить уведомления';
  bell.setAttribute('aria-label',bell.title);
  note.textContent=message||(active?'Включены на этом устройстве. Текст переписки останется в доме.':Notification.permission==='denied'?denied:'Для каждого устройства нужно отдельное разрешение. Включи уведомления о сообщениях, встречах и просьбах о помощи.');
 }
 async function remove(){
  if(!subscription)return;
  const endpoint=subscription.endpoint;
  const ok=await subscription.unsubscribe();
  if(!ok && await registration.pushManager.getSubscription())throw Error();
  subscription=null;active=false;
  await SB.from('push_devices').delete().eq('endpoint',endpoint);
 }
 async function prepare(){
  if(busy||stopped)return;
  busy=true;toggle.disabled=true;
  let stage='регистрация приложения';
  try{
   await navigator.serviceWorker.register('/push-worker.js');
   registration=await navigator.serviceWorker.ready;
   if(!registration.pushManager)throw Error();
   stage='проверка подписки';
   subscription=await registration.pushManager.getSubscription();
   active=false;
   if(subscription && Notification.permission==='granted'){
    const {data,error}=await SB.from('push_devices').select('endpoint').eq('endpoint',subscription.endpoint).maybeSingle();
    if(error)throw error;
    active=!!data;
   }
   if(!active&&!key){
    stage='загрузка ключа';
    const res=await fetch(SB_URL+'/functions/v1/club-push');
    if(!res.ok)throw Error();
    const raw=(await res.json()).publicKey.replace(/-/g,'+').replace(/_/g,'/');
    const bytes=Uint8Array.from(atob(raw.padEnd(Math.ceil(raw.length/4)*4,'=')),c=>c.charCodeAt(0));
    if(bytes.length!==65)throw Error();
    key=bytes;
   }
   status();
  }catch{key=null;status('Ошибка на этапе «'+stage+'». Проверь интернет и повтори подключение.')}
  finally{busy=false}
 }
 window.stopHousePush=async()=>{
  stopped=true;
  await ready;
  await remove();
  const notices=await registration?.getNotifications();
  notices?.forEach(n=>n.close());
 };
 const ready=prepare();
 navigator.serviceWorker.addEventListener('message',e=>{
  if(['chat','events','help'].includes(e.data?.openRoom)){
   if(panel.open)panel.close();
   openSection(e.data.openRoom);
  }
 });
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden && (panel.open||Notification.permission==='granted'))prepare();
 });
 toggle.onclick=async()=>{
  if(busy||stopped)return;
  if(!active&&!key)return prepare();
  if(!active&&Notification.permission==='denied'){status(denied);return}
  busy=true;toggle.disabled=true;
  let stage='разрешение на устройстве';
  try{
   if(active){
    stage='отключение';
    await remove();
    if(!key){busy=false;await prepare()}
    status('Уведомления на этом устройстве выключены.');return;
   }
   // WebKit requires a direct user gesture. No network request before subscribe().
   note.textContent='Подключаем уведомления…';
   subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
   if(stopped){await remove();return}
   stage='сохранение подписки';
   const {keys,endpoint}=subscription.toJSON();
   const {error}=await SB.from('push_devices').insert({endpoint,p256dh:keys.p256dh,auth_key:keys.auth});
   if(error){
    if(error.code!=='23505')throw error;
    const {data}=await SB.from('push_devices').select('endpoint').eq('endpoint',endpoint).maybeSingle();
    if(!data){await subscription.unsubscribe();subscription=null;status('Подписка принадлежала другому аккаунту. Нажми «Включить уведомления» ещё раз.');return}
   }
   active=true;status('Включены на этом устройстве. Нажми «Проверить», чтобы получить тестовое уведомление.');
  }catch(err){
   const code=String(err?.code||err?.name||'').slice(0,32);
   status(Notification.permission==='denied'?denied:'Не удалось подключить уведомления ('+stage+', '+code+'). Повтори попытку.');
  }finally{busy=false;toggle.disabled=false}
 };
 test.onclick=async()=>{
  test.disabled=true;
  try{
   const {error}=await SB.rpc('test_my_push');
   if(error)throw error;
   note.textContent='Запрос отправлен на твои устройства. Если баннера нет, проверь Центр уведомлений и режим «Фокусирование».';
  }catch{note.textContent='Не удалось запустить проверку. Проверь интернет и повтори попытку.'}
  finally{setTimeout(()=>test.disabled=false,10000)}
 };
})();
