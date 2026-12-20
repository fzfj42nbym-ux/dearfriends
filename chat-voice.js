/* Capture on explicit action only; reuse the private attachment upload path. */
window.chatVoice=(()=>{
 const mic=$('#chatMic'),row=$('#voiceRecording'),stop=$('#voiceStop'),cancelButton=$('#voiceCancel'),state=$('#voiceState'),timer=$('#voiceTime');
 const MAX_SECONDS=300, formats=['audio/webm;codecs=opus','audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/ogg;codecs=opus','audio/webm'];
 let session=null;
 const supported=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
 const eligible=()=>!!SB&&!msgr.loading&&!msgr.sending.has(msgr.active)&&chatFilesFor().length<CHAT_FILE_COUNT;
 function release(s){clearInterval(s.interval);s.stream?.getTracks().forEach(t=>t.stop());}
 function sync(){
  mic.disabled=!!session||!eligible();
  if(!supported())mic.title='Запись не поддерживается браузером; можно прикрепить аудиофайл';
  else mic.title=chatFilesFor().length>=CHAT_FILE_COUNT?'Можно прикрепить до 5 файлов':'Записать голосовое сообщение';
  row.hidden=!session;
  stop.disabled=!session||session.phase!=='recording';
  if(!session){timer.textContent='0:00';return}
  state.textContent=session.phase==='requesting'?'Разреши доступ к микрофону':session.phase==='stopping'?'Сохраняю запись…':'Идёт запись';
 }
 function clear(s){if(session===s)session=null;release(s);sync();updateComposer()}
 function cancel(){
  const s=session;if(!s)return;
  s.discard=true;
  // Invalidate pending microphone permission before it returns.
  session=null;
  try{if(s.recorder&&s.recorder.state!=='inactive')s.recorder.stop()}catch{}
  release(s);sync();updateComposer();
 }
 function fail(s,message){
  if(session!==s)return;
  cancel();messageStatus(message,true,s.scope);
 }
 function finish(s){
  if(session!==s||s.phase!=='recording')return;
  s.duration=Math.max(1,Math.min(MAX_SECONDS,Math.round((performance.now()-s.started)/1000)));
  s.phase='stopping';sync();
  try{s.recorder.stop();clearInterval(s.interval)}catch{fail(s,'Не удалось завершить запись. Попробуй ещё раз.')}
 }
 async function start(){
  if(session||!eligible())return;
  if(!supported()){messageStatus('Браузер не поддерживает запись. Можно прикрепить готовое аудио.',true);return}
  const s={phase:'requesting',scope:msgr.active,client:SB,chunks:[],bytes:0,discard:false};
  session=s;messageStatus('');updateComposer();
  try{
   s.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:true,noiseSuppression:true},video:false});
   if(session!==s||s.client!==SB||s.scope!==msgr.active){release(s);return}
   const mime=formats.find(t=>MediaRecorder.isTypeSupported(t));
   if(!mime)throw Error('format');
   try{s.recorder=new MediaRecorder(s.stream,{mimeType:mime,audioBitsPerSecond:32000})}
   catch{s.recorder=new MediaRecorder(s.stream,{mimeType:mime})}
   s.recorder.ondataavailable=e=>{
    if(s.discard||!e.data?.size)return;
    s.bytes+=e.data.size;if(s.bytes>CHAT_FILE_MAX){fail(s,'Запись слишком большая. Запиши более короткое сообщение.');return}
    s.chunks.push(e.data);
   };
   s.recorder.onerror=()=>fail(s,'Не удалось записать звук. Проверь микрофон.');
   s.recorder.onstop=()=>{
    if(session!==s||s.discard){release(s);return}
    const duration=s.duration||Math.max(1,Math.min(MAX_SECONDS,Math.round((performance.now()-s.started)/1000)));
    const type=(s.recorder.mimeType||s.chunks[0]?.type||mime).split(';')[0].trim().toLowerCase();
    const ext={'audio/webm':'webm','audio/mp4':'m4a','audio/ogg':'ogg'}[type];
    const files=chatFilesFor(s.scope).slice();
    if(!ext||!s.bytes||files.length>=CHAT_FILE_COUNT){fail(s,'Не удалось сохранить голосовое сообщение.');return}
    const f=new File(s.chunks,'Голосовое-'+Date.now()+'.'+ext,{type});
    f.voiceDuration=duration;files.push(f);msgr.files.set(s.scope,files);
    clear(s);messageStatus('Запись готова. Прослушай или отправь.',false,s.scope);
   };
   s.recorder.start(500);s.started=performance.now();s.phase='recording';sync();
   s.interval=setInterval(()=>{
    if(session!==s)return;
    const seconds=Math.floor((performance.now()-s.started)/1000);
    timer.textContent=voiceClock(seconds);
    if(seconds>=MAX_SECONDS)finish(s);
   },250);
  }catch(e){
   if(session!==s){release(s);return}
   fail(s,e.name==='NotAllowedError'?'Доступ к микрофону не разрешён. Разреши его в настройках браузера.':'Не удалось включить микрофон. Проверь подключение и разрешения.');
  }
 }
 function preview(f){
  const dialog=$('#chatMediaDialog'),content=$('#chatMediaContent');
  if(dialog.open)return;
  ++chatMediaSequence;$('#chatMediaTitle').textContent='Голосовое сообщение · '+voiceClock(f.voiceDuration);
  content.replaceChildren();if(chatMediaUrl)URL.revokeObjectURL(chatMediaUrl);
  chatMediaUrl=URL.createObjectURL(f);
  const audio=document.createElement('audio');audio.controls=true;audio.preload='metadata';audio.src=chatMediaUrl;content.append(audio);
  dialog.showModal();
 }
 mic.onclick=start;stop.onclick=()=>{if(session)finish(session)};cancelButton.onclick=()=>{cancel();messageStatus('Запись отменена.')};
 window.addEventListener('pagehide',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
 return {busy:()=>!!session,sync,cancel,preview};
})();
