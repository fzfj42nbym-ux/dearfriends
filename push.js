(() => {
 const panel=document.querySelector('#doorphone');
 if(!panel || !SB)return;
 const box=document.createElement('div');
 box.id='pushPanel';
 box.innerHTML='<button type="button" class="mini" disabled>Уведомления</button> <button type="button" class="mini" hidden>Проверить</button><p role="status"></p>';
 panel.querySelector('header').after(box);
 const [toggle,test]=box.querySelectorAll('button'),note=box.querySelector('p');
 const unsupported='На iPhone с iOS 16.4 или новее открой сайт в Safari → Поделиться → На экран «Домой». Запусти с иконки и открой Домофон.';
 const hint='Сообщения, встречи и просьбы о помощи. Текст переписки останется в доме.';
 if(!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)){
  toggle.hidden=true;
  note.textContent=/iPhone|iPad|iPod/.test(navigator.userAgent)?unsupported:'Этот браузер не поддерживает уведомления.';
  return;
 }
 let registration,subscription,key,active=false;
 const status=()=>{
  toggle.textContent=active?'Отключить уведомления':'Включить уведомления';
  test.hidden=!active;toggle.disabled=false;
 };
 const remove=async()=>{
  if(!subscription)return;
  const endpoint=subscription.endpoint;
  const ok=await subscription.unsubscribe();
  if(!ok && await registration.pushManager.getSubscription())throw Error();
  subscription=null;active=false;
  await SB.from('push_devices').delete().eq('endpoint',endpoint);
 };
 window.stopHousePush=async()=>{
  await ready;
  await remove();
  const notices=await registration?.getNotifications();
  notices?.forEach(n=>n.close());
 };
 const ready=(async()=>{
  try{
   await navigator.serviceWorker.register('/push-worker.js');
   registration=await navigator.serviceWorker.ready;
   subscription=await registration.pushManager.getSubscription();
   if(subscription){
    const {data,error}=await SB.from('push_devices').select('endpoint').eq('endpoint',subscription.endpoint).maybeSingle();
    if(error)throw error;
    active=!!data;
   }
   status();note.textContent=hint;
  }catch{note.textContent='Не удалось подключить уведомления. Обнови страницу.'}
 })();
 navigator.serviceWorker.addEventListener('message',e=>{
  if(['chat','events','help'].includes(e.data?.openRoom))openSection(e.data.openRoom);
 });
 toggle.onclick=async()=>{
  toggle.disabled=true;
  try{
   if(active){
    await remove();note.textContent='Уведомления на этом устройстве выключены.';return;
   }
   const permission=await Notification.requestPermission();
   if(permission!=='granted'){
    note.textContent=permission==='denied'?'Разреши уведомления для Dear Friends в настройках устройства.':'Уведомления не включены.';return;
   }
   note.textContent='Подключаем уведомления…';
   if(subscription)await remove();
   if(!key){
    const res=await fetch(SB_URL+'/functions/v1/club-push');
    if(!res.ok)throw Error();
    key=(await res.json()).publicKey;
   }
   const applicationServerKey=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey});
   const {keys,endpoint}=subscription.toJSON();
   const {error}=await SB.from('push_devices').insert({endpoint,p256dh:keys.p256dh,auth_key:keys.auth});
   if(error)throw error;
   active=true;note.textContent='Готово. Для проверки нажми «Проверить» и сверни приложение.';
  }catch{note.textContent='Не удалось изменить подписку. Проверь разрешения и интернет.'}
  finally{status()}
 };
 test.onclick=async()=>{
  test.disabled=true;
  try{
   const {error}=await SB.rpc('test_my_push');
   note.textContent=error?'Не удалось запустить проверку.':'Проверка отправлена на твои подключённые устройства.';
  }finally{setTimeout(()=>test.disabled=false,10000)}
 };
})();
