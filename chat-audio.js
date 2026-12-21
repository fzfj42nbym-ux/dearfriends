/* One inline player; media is fetched only on explicit play, never on refresh. */
window.chatAudio=(()=>{
 const log=$('#msgrMsgs'),pending=$('#chatPending');
 const draftKeys=new WeakMap();let serial=0,ctx=null,current=null,interval=0;
 const audio=new Audio();audio.preload='none';
 function key(a,mid,i){
  if(mid!=='draft')return msgr.active+':'+mid+':'+i+':'+a.path;
  if(!draftKeys.has(a))draftKeys.set(a,'draft:'+ ++serial);
  return draftKeys.get(a);
 }
 const voice=a=>a.kind==='voice'||!!a.voiceDuration;
 const duration=a=>voice(a)?Math.min(300,Math.max(0,Number(a.duration||a.voiceDuration)||0)):0;
 function markup(a,mid,i){
  const k=key(a,mid,i),d=duration(a),title=voice(a)?'Голосовое сообщение':a.name;
  return '<div class="chat-attachment chat-audio" data-audio-key="'+esc(k)+'" data-audio-duration="'+d+'"><button class="mini audio-play" type="button" data-audio-play data-audio-message="'+esc(mid)+'" data-audio-index="'+i+'" aria-label="Воспроизвести '+esc(title)+'" title="Воспроизвести">▶︎</button><div class="audio-detail"><b>'+esc(title)+'</b><div class="audio-track"><input type="range" min="0" max="'+(d||1)+'" step="0.1" value="0" data-audio-seek aria-label="Позиция воспроизведения" disabled><small data-audio-time>'+voiceClock(d)+'</small></div><small data-audio-status>'+fileSize(Number(a.size)||0)+'</small></div>'+(mid!=='draft'?'<button class="mini audio-download" type="button" data-audio-download data-audio-message="'+esc(mid)+'" data-audio-index="'+i+'" aria-label="Скачать аудио" title="Скачать аудио">↓</button>':'')+'</div>';
 }
 function lookup(button){
  const i=Number(button.dataset.audioIndex),mid=button.dataset.audioMessage,isDraft=mid==='draft';
  const a=isDraft?chatFilesFor()[i]:msgr.rows.find(r=>String(r.id)===mid)?.attachments?.[i];
  if(window.chatVoice?.busy()||!a||!safeMedia(a.type)||!a.type.startsWith('audio/'))return null;
  return {a,mid,k:key(a,mid,i),scope:msgr.active,client:SB,isDraft,duration:duration(a),phase:'loading',offset:0};
 }
 function position(s){
  if(!s)return 0;
  if(s.mode==='native')return Number.isFinite(audio.currentTime)?audio.currentTime:s.offset;
  return s.phase==='playing'&&ctx?s.offset+ctx.currentTime-s.started:s.offset;
 }
 function render(){
  const s=current;
  for(const node of [...log.querySelectorAll('[data-audio-key]'),...pending.querySelectorAll('[data-audio-key]')]){
   if(!s||node.dataset.audioKey!==s.k){
    const button=node.querySelector('[data-audio-play]');if(button.dataset.active){delete button.dataset.active;button.textContent='▶︎';button.disabled=false;button.setAttribute('aria-label','Воспроизвести аудио');const range=node.querySelector('[data-audio-seek]');range.disabled=true;range.max=Number(node.dataset.audioDuration)||1;range.value=0;node.querySelector('[data-audio-time]').textContent=voiceClock(Number(node.dataset.audioDuration)||0);node.querySelector('[data-audio-status]').textContent=node.dataset.bytes||''}
    continue;
   }
   const p=Math.min(s.duration||Infinity,position(s)),btn=node.querySelector('[data-audio-play]'),r=node.querySelector('[data-audio-seek]');
   if(!node.dataset.bytes)node.dataset.bytes=node.querySelector('[data-audio-status]').textContent;
   btn.dataset.active='1';btn.disabled=s.phase==='loading';btn.textContent=s.phase==='playing'?'Ⅱ':s.phase==='loading'?'…':'▶︎';
   btn.setAttribute('aria-label',s.phase==='playing'?'Пауза':s.phase==='loading'?'Загрузка':'Воспроизвести аудио');
   r.max=s.duration||1;r.value=Math.min(Number(r.max),p);r.disabled=!s.ready||!s.duration;
   node.querySelector('[data-audio-time]').textContent=voiceClock(p)+' / '+voiceClock(s.duration);
   node.querySelector('[data-audio-status]').textContent=s.error|| (s.phase==='loading'?'Загружаю…':s.phase==='playing'?'Воспроизведение':fileSize(Number(s.a.size)||0));
  }
 }
 function stopSource(s){if(s?.source){s.source.onended=null;try{s.source.stop()}catch{}s.source.disconnect();s.source=null}}
 function pause(){
  const s=current;if(s?.phase==='loading'){reset();return}if(!s||s.phase!=='playing')return;
  s.offset=position(s);s.phase='ready';if(s.mode==='native')audio.pause();else stopSource(s);
  render();
 }
 function reset(){
  const s=current;current=null;clearInterval(interval);interval=0;
  if(s){stopSource(s);audio.pause();audio.removeAttribute('src');audio.load();if(s.url)URL.revokeObjectURL(s.url)}
  render();
 }
 function sync(){if(current&&![...log.querySelectorAll('[data-audio-key]'),...pending.querySelectorAll('[data-audio-key]')].some(n=>n.dataset.audioKey===current.k))reset();else render()}
 function valid(s){return current===s&&s.scope===msgr.active&&s.client===SB}
 async function fetchBlob(s){
  if(s.isDraft)return s.a;
  for(let n=0;n<2;n++){
   try{const b=checked(await s.client.storage.from('chat-files').download(s.a.path));if(!b?.size)throw Error('empty');return b}
   catch(e){if(n||!valid(s))throw e;await new Promise(r=>setTimeout(r,350))}
  }
 }
 function unlock(){
  try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx??=new AC();const ready=ctx.resume();ready.catch(()=>{});return ready}catch{return null}
 }
 function ended(s){if(!valid(s))return;stopSource(s);s.offset=0;s.phase='ready';if(s.mode==='native')audio.currentTime=0;render()}
 function playBuffer(s){
  if(!valid(s))return;
  stopSource(s);if(s.offset>=s.duration)s.offset=0;
  const source=ctx.createBufferSource();source.buffer=s.buffer;source.connect(ctx.destination);
  s.source=source;s.started=ctx.currentTime;s.phase='playing';s.error='';source.onended=()=>ended(s);source.start(0,s.offset);render();
 }
 async function playNative(s){
  if(!valid(s))return;
  try{
   if(s.stream&&Date.now()-s.signedAt>240000){const resumeAt=audio.currentTime||0;const url=await signedChatURL(s.a,{client:s.client});if(!valid(s))return;s.signedAt=Date.now();audio.src=url;audio.addEventListener('loadedmetadata',()=>{if(valid(s)&&resumeAt>0)try{audio.currentTime=resumeAt}catch{}},{once:true})}
   await audio.play();if(!valid(s))return;s.phase='playing';s.error='';render()}
  catch(e){if(!valid(s))return;s.phase='ready';s.error=e.name==='NotAllowedError'?'Нажми ▶ ещё раз: браузер ограничил запуск':'Не удалось воспроизвести. Попробуй скачать файл.';render()}
 }
 async function toggle(s){
  if(current?.k===s.k){
   s=current;if(s.phase==='loading')return;if(s.phase==='playing'){pause();return}
   if(s.ready){if(s.mode==='buffer'){unlock();playBuffer(s)}else await playNative(s);return}
  }
  reset();current=s;interval=setInterval(render,200);
  // Resume audio inside the original click, before a slow authenticated download.
  const resume=voice(s.a)?unlock():null;render();
  try{
   if(!s.isDraft&&!voice(s.a)&&Number(s.a.size)>6*1024*1024){
    const url=await signedChatURL(s.a,{client:s.client});if(!valid(s))return;
    s.mode='native';s.stream=true;s.signedAt=Date.now();s.ready=true;audio.src=url;await playNative(s);return;
   }
   const blob=await fetchBlob(s);if(!valid(s))return;s.blob=blob;
   if(resume&&voice(s.a)&&blob.size<=5*1024*1024){
    try{
     await Promise.race([resume,new Promise((_,reject)=>setTimeout(()=>reject(Error('audio unlock timeout')),3000))]);if(!valid(s))return;
     const buffer=await ctx.decodeAudioData(await blob.arrayBuffer());if(!valid(s))return;
     s.buffer=buffer;s.duration=buffer.duration;s.mode='buffer';s.ready=true;playBuffer(s);return;
    }catch{if(!valid(s))return}
   }
   s.mode='native';s.url=URL.createObjectURL(new Blob([blob],{type:s.a.type}));audio.src=s.url;s.ready=true;
   await playNative(s);
  }catch{if(valid(s)){s.phase='error';s.error='Не удалось загрузить. Нажми ▶, чтобы повторить.';render()}}
 }
 audio.addEventListener('loadedmetadata',()=>{if(current?.mode==='native'){if(Number.isFinite(audio.duration))current.duration=audio.duration;render()}});
 audio.addEventListener('durationchange',()=>{if(current?.mode==='native'&&Number.isFinite(audio.duration))current.duration=audio.duration});
 audio.addEventListener('ended',()=>{if(current?.mode==='native')ended(current)});
 audio.addEventListener('error',()=>{const s=current;if(s?.mode==='native'){s.phase='ready';if(s.stream){s.ready=false;s.error='Ссылка недоступна. Нажми ▶, чтобы обновить.'}else s.error='Не удалось воспроизвести. Попробуй скачать файл.';render()}});
 async function download(s){
  if(!(current?.k===s.k&&current.blob)){await downloadChatAttachment(s.a);return}
  try{const blob=current.blob;
   if(s.scope!==msgr.active||s.client!==SB||!blob?.size)return;
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=s.a.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{messageStatus('Не удалось скачать аудио.',true,s.scope)}
 }
 function click(e){
  const button=e.target.closest('[data-audio-play],[data-audio-download]');if(!button)return;
  const s=lookup(button);if(!s)return;
  if(button.hasAttribute('data-audio-download'))download(s);else toggle(s);
 }
 function seek(e){
  const r=e.target.closest('[data-audio-seek]'),s=current;
  if(!r||!s?.ready||r.closest('[data-audio-key]').dataset.audioKey!==s.k)return;
  const pos=Math.min(Number(r.value),s.duration);if(!Number.isFinite(pos))return;
  if(s.mode==='native'){audio.currentTime=pos;s.offset=pos}
  else {const playing=s.phase==='playing';s.offset=pos;if(playing)playBuffer(s)}
  render();
 }
 for(const target of [log,pending]){target.addEventListener('click',click);target.addEventListener('input',seek)}
 window.addEventListener('pagehide',reset);
 return {markup,sync,reset,pause,resetDraft:()=>{if(current?.isDraft)reset()},removeDraft:f=>{if(current?.a===f)reset()}};
})();
