const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,320))});
 await page.route(/^https?:/,r=>r.abort());
 await page.route('https://dlvjdnligiizwnpibwin.supabase.co/storage/v1/object/sign/**',r=>{
  const u=new URL(r.request().url());
  if(u.searchParams.has('download'))return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/octet-stream','content-disposition':'attachment; filename="fixture.txt"'},body:'fixture'});
  return r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aOZkAAAAASUVORK5CYII=','base64')})
 });
 await page.addInitScript(()=>{
  // club.test is a route fixture without a real worker origin. Push has its own integration suite.
  Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>({}),ready:Promise.resolve({}),addEventListener(){}}});
  const a={email:'a@example.invalid',name:'Миша',char:'misha'},b={email:'b@example.invalid',name:'Диана',char:'diana'};
  const c={email:'c@example.invalid',name:'Офлайн друг',char:null},demo={email:'demo@example.invalid',name:'Creator'},primer={email:'primer@example.com',name:'Пример'};
  const data=window.tables={members:[a,b,c,demo,primer],message_hides:[],club_lights:[{owner:b.email,touched:new Date().toISOString()}],club_wishes:[{id:'b',owner:b.email,body:'Книга'}],fund:[{amount:'200.10',by:a.email}],receipts:[{amount:'10.01',from_fund:true,by:b.email},{amount:'50.00',by:a.email}],chat:[],messages:[],conversation_members:[],conversations:[]};
  let serial=1000;const uploads=new Map();
  function from(table){
   let rows=data[table]||[],result=rows,filters=[],op='read',patch;
   const selected=()=>rows.filter(r=>filters.every(([k,v])=>r[k]===v));
   const q=new Proxy({}, {get:(_,key)=>{
     if(key==='then')return resolve=>{
      if(op==='update'){selected().forEach(r=>Object.assign(r,patch));result=selected()}
      if(op==='delete'){result=selected();result.forEach(r=>rows.splice(rows.indexOf(r),1))}
      if(op==='read'&&['chat','messages'].includes(table)){result=selected().filter(r=>!data.message_hides.some(h=>h.message_id===r.id&&h.scope===(table==='chat'?'all':r.conversation_id))).sort((a,b)=>b.ts-a.ts)}
      return resolve({data:result})};
     if(key==='maybeSingle')return ()=>({data:a});
     if(key==='single')return ()=>{if(op==='update')selected().forEach(r=>Object.assign(r,patch));return {data:selected()[0]}};
     if(key==='eq')return (k,v)=>{filters.push([k,v]);return q};
     if(key==='update')return row=>{op='update';patch=row;return q};
     if(key==='delete')return ()=>{op='delete';return q};
     if(key==='insert')return row=>{op='insert';row.id??=++serial;row.ts??=Date.now();row.owner=a.email;rows.push(row);result=[row];return q};
     if(key==='subscribe')return cb=>{setTimeout(()=>cb('SUBSCRIBED'),100);return q};
     return ()=>q;
   }});return q;
  }
  window.mockUploads=uploads;window.signedRequests=[];window.galleryRemoved=[];window.audioDownloads=0;window.failAudioOnce=false;
  window.supabase={createClient:()=>({auth:{onAuthStateChange(){},getSession:async()=>{
     if(location.search==='?offline'&&!window.reconnected)throw Error('offline');
     return {data:{session:location.search==='?loggedOut'?null:{user:a}}};
    },signInWithOtp:async()=>window.mockSuccess?(window.sent++,{error:null}):({error:{code:'over_email_send_rate_limit',status:429}}),
    verifyOtp:async({email,token,type})=>email===a.email&&token==='12345678'&&type==='email'?{data:{session:{user:a}}}:{error:{code:'otp_expired'}}},storage:{from:bucket=>({createSignedUrl:async(path,ttl,opts)=>{window.signedRequests.push({bucket,path,ttl,opts});return {data:{signedUrl:'https://dlvjdnligiizwnpibwin.supabase.co/storage/v1/object/sign/'+bucket+'/'+encodeURIComponent(path)+'?token=mock'+(opts?.download?'&download='+encodeURIComponent(opts.download):'')}}},remove:async paths=>{window.galleryRemoved.push(...paths);return {data:paths.map(name=>({name}))}},upload:async(path,f)=>{uploads.set(path,f);return {data:{path}}},download:async path=>{const f=uploads.get(path);if(f?.type.startsWith('audio/')){window.audioDownloads++;if(window.failAudioOnce){window.failAudioOnce=false;return {error:Error('temporary network error')}}await new Promise(r=>setTimeout(r,150))}return {data:f,error:f?null:Error('missing')}}})},from,channel:from,rpc:async(_fn,input)=>{
   data.conversations=[{id:'abc',kind:'dm'}];data.conversation_members=[a,...[b,c].filter(m=>input?.p_emails?.includes(m.email))].map(m=>({email:m.email,conversation_id:'abc'}));return {data:'abc'};
  }})};
 });
 // Serve fixture assets under one origin so canvas pixel reads work in both engines.
 const url='https://club.test/index.html';
 await page.route('https://club.test/**',r=>{
  const path=require('node:path'),root=path.resolve(__dirname,'..');
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(r.request().url()).pathname));
  return file.startsWith(root+path.sep)&&require('node:fs').existsSync(file)?r.fulfill({path:file}):r.abort();
 });
 await page.goto(url+'?offline');
 await page.waitForSelector('#resumeLogin',{timeout:4500});
 assert.equal(await page.isVisible('#gtForm'),false);
 await page.evaluate(()=>{window.reconnected=true;window.dispatchEvent(new Event('online'))});
 await page.waitForSelector('#gate',{state:'hidden',timeout:4500});
 assert.equal(await page.innerText('#user'),'Миша');
 console.log('PASS saved login after network recovery');
 await page.goto(url+'?loggedOut');await page.fill('#gtE','a@example.invalid');await page.click('#gtForm button',{timeout:3000});
 assert.match(await page.innerText('#gtMsg'),/лимит/);
 page.setDefaultTimeout(4500);
 await page.evaluate(()=>{window.mockSuccess=true;window.sent=0});
 await page.click('#gtForm button');
 await page.click('#changeEmail');await page.click('#gtForm button');
 assert.equal(await page.evaluate(()=>window.sent),1);
 await page.fill('#otpCode','123456');await page.click('#otpForm button[type=submit]');
 assert.match(await page.innerText('#gtMsg'),/устарел/);
 await page.fill('#otpCode','12345678');await page.click('#otpForm button[type=submit]');
 await page.waitForSelector('#gate',{state:'hidden'});
 await page.goto(url);await page.waitForTimeout(1400);
 for(const width of [320,390,1366]){
  await page.setViewportSize({width,height:844});
  const links=page.locator('#sectionNav a[href^="#"]');
  assert.equal(await links.count(),10);assert.equal(await page.locator('.lift,[data-level],#sticker-studio,#whole,#closer,#exterior').count(),0);
  assert.equal(await page.locator('#club-room,#clubRoomFrame,[href="#club-room"]').count(),0);
  assert.equal(await page.locator('#sectionNav > a:visible').count(),5);
  await page.click('#clubStart');
  assert.equal(await page.locator('#clubStartPanel a:visible').count(),5);
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#clubStartPanel'),false);
  assert.equal(await page.locator('#clubStart').evaluate(el=>document.activeElement===el),true);
  for(const link of await links.all()){
   if(!await link.isVisible())await page.click('#clubStart');
   const section=(await link.getAttribute('href')).slice(1);
   await link.click();
   assert.equal(await page.evaluate(()=>appNavigation.active),section);
   assert.equal(await page.locator('#sectionWindowTitle').isVisible(),true);
   assert.equal(await page.locator('.districtCard').count(),0);
   if(section==='fund'||section==='receipts')assert.equal(await page.locator('#'+section+' [data-club-finance-action="refresh"]').isVisible(),true);
   await page.click('#sectionWindowClose');
  }
 }
 console.log('PASS OTP, cooldown, 10 sections x 3 widths');
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator('#outLabel').isVisible(),false);
 assert.equal(await page.locator('.frontDoor').count(),18);
 assert.equal(await page.locator('.frontDoor span').count(),0);
 assert.match(await page.locator('[data-door="13"]').getAttribute('aria-label'),/13/);
 assert.equal(await page.locator('.yardAnimal').count(),2);
 assert.equal(await page.locator('.yardLamp').count(),2);
 assert.equal(await page.locator('.shootingStar').count(),1);
 assert.equal(await page.locator('.shootingStar').isVisible(),false);
 await page.emulateMedia({reducedMotion:'no-preference'});
 assert.equal(await page.locator('.shootingStar').evaluate(el=>getComputedStyle(el).animationName),'star-pass');
 assert.equal(await page.locator('.yardLamp .lamp-light').first().evaluate(el=>getComputedStyle(el).animationName),'lamp-dip');
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await page.locator('.yardAnimal').first().evaluate(el=>getComputedStyle(el).pointerEvents),'none');
 assert.doesNotMatch(await page.locator('.flat canvas').first().evaluate(el=>getComputedStyle(el).filter),/saturate\(0.48\)/);
 console.log('PASS 18 labelled doors and decorative animals; original room colors retained');
 assert.equal(await page.locator('#who').textContent(),'');
 assert.equal(await page.locator('#who').isVisible(),false);
 const bounds=await page.evaluate(()=>({body:document.querySelector('.buildingBody').getBoundingClientRect().bottom,bar:document.querySelector('.buildingBar').getBoundingClientRect().top,dock:document.querySelector('#sectionNav').getBoundingClientRect().top,end:document.querySelector('.buildingBar').getBoundingClientRect().bottom}));
 assert(bounds.bar>=bounds.body-1&&bounds.end<=bounds.dock+1);
 await page.click('[data-apt="13"]');assert.equal(await page.locator('#residence').evaluate(el=>el.classList.contains('overview')),false);
 await page.click('#mainNav .logo');assert.equal(await page.locator('#residence').evaluate(el=>el.classList.contains('overview')),true);
 const counter=await page.evaluate(()=>({parent:document.querySelector('#neighbors').parentElement.className,left:document.querySelector('#neighbors').getBoundingClientRect().left,bar:document.querySelector('.buildingBar').getBoundingClientRect().left}));
 assert.equal(counter.parent,'buildingBar');assert(counter.left-counter.bar<16);
 await page.click('#neighbors');assert.equal(await page.locator('#doorphone').evaluate(el=>el.open),true);await page.click('#doorphone header button');
 console.log('PASS status bar, icon-only signout, home reset and presence button');
 page.setDefaultTimeout(2800);
 const click=async s=>{const target=page.locator(s).first();if(s.startsWith('[href=')&&!await target.isVisible())await page.click('#clubStart');return target.click()},close=()=>click('#sectionWindowClose');
 await click('[href="#chat"]');
 await page.evaluate(async()=>{
  tables.chat=Array.from({length:50},(_,i)=>({id:i,name:'Миша',text:'Сообщение '+i,ts:Date.now()-i}));
  await openConv('all');
 });
 const viewport=async(height,offsetTop,event='resize')=>page.evaluate(async({height,offsetTop,event})=>{
  Object.defineProperties(visualViewport,{height:{configurable:true,value:height},offsetTop:{configurable:true,value:offsetTop}});
  visualViewport.dispatchEvent(new Event(event));
  for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
  const el=id=>document.getElementById(id),log=el('msgrMsgs');
  return {top:el('sectionWindow').getBoundingClientRect().top,bottom:el('msgrForm').getBoundingClientRect().bottom,
   gap:log.scrollHeight-log.scrollTop-log.clientHeight,scroll:log.scrollTop,height:log.clientHeight};
 },{height,offsetTop,event});
 await page.fill('#msgrT','а'.repeat(470));
 assert.equal(await page.locator('#msgrCount').isVisible(),true);
 assert.equal(await page.locator('#msgrCount').textContent(),'470/500');
 await page.fill('#msgrT','');assert.equal(await page.locator('#msgrCount').isVisible(),false);
 await page.focus('#msgrT');
 const raised=await viewport(408,176);
 console.log('chat keyboard',raised);
 assert.equal(raised.top,176);assert(raised.bottom<=584&&raised.gap<2&&raised.height>60);
 await page.fill('#msgrT','проверка\n'.repeat(5));
 const moved=await viewport(408,220,'scroll');
 assert.equal(moved.top,220);assert(moved.gap<2&&moved.bottom<=628);
 await page.click('#msgrSend');
 await page.waitForFunction(()=>!document.querySelector('#msgrT').value);
 assert((await viewport(408,220)).gap<2);
 await page.evaluate(()=>document.querySelector('#msgrMsgs').scrollTop=140);
 assert.equal((await viewport(375,232)).scroll,140);
 await page.evaluate(()=>refreshActive());
 assert.equal((await viewport(375,232)).scroll,140);
 await page.evaluate(()=>{document.activeElement.blur();delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'));tables.chat=[]});
 await close();
 console.log('PASS mobile keyboard, multiline, send and reading position');
 console.log('finance',await page.locator('#fundTotal').getAttribute('data-cents'),await page.locator('#rcSettle').getAttribute('data-total-cents'));
 assert.equal(await page.locator('#fundTotal').getAttribute('data-cents'),'19009');
 assert.equal(await page.locator('#rcSettle').getAttribute('data-total-cents'),'5000');
 await page.evaluate(()=>{clubLife.message({eventType:'INSERT',new:{name:'Диана'}},true);clubLife.birthdays([tables.members[1]])});

 await click('#neighbors');
 await click('#doorphone header button');
 assert.equal(await page.getAttribute('#sectionNav [href="#chat"]','data-unread'),'1');
 assert.equal(await page.locator('.flat.party').count(),1);
 assert.equal(await page.locator('.flat.mail.lit').count(),1);
 await click('[href="#chat"]');await page.evaluate(()=>openConv('all'));
 assert.equal(await page.locator('.birthdayNote').count(),1);
 assert.equal(await page.getAttribute('#sectionNav [href="#chat"]','data-unread'),null);
 await close();
 await click('[href="#gallery"]');
 await page.evaluate(async()=>{
  const storage=SB.storage;
  try{
   SB.storage={from:()=>({createSignedUrls:async paths=>({data:paths.map(()=>({signedUrl:'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='}))})})};
   await renderGal([1,2].map(id=>({id,path:id+'.gif',by:tables.members[0].email,ts:Date.now()})));
  }finally{SB.storage=storage}
 });
 await click('.gal-shot');await page.keyboard.press('ArrowRight');
 assert.match(await page.innerText('#albumBar span'),/^2 из 2/);
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>document.activeElement===document.querySelectorAll('.gal-shot')[1]),true);
 await close();
 await click('[data-apt="13"]');await click('#visit');
 assert.equal(await page.locator('#homeVisit .dmResident').count(),1);
 await click('#homeVisit .dmResident');await page.waitForTimeout(200);
 assert.equal(await page.evaluate(()=>msgr.active),'abc');await close();
 await click('[href="#wishlists"]');await page.fill('#wishlists>.wish-book input','Кассета');await click('#wishlists>.wish-book form button');
 await page.waitForSelector('.sharedList li');
 await page.selectOption('#wishlists>.wish-book select','b@example.invalid');
 assert.equal(await page.locator('.sharedList button').count(),0);
 await close();
 assert.equal(await page.locator('#stkBtn,#stkPanel').count(),0);
 await click('[href="#chat"]');assert.equal(await page.evaluate(()=>msgr.active),null);await click('#newDm');
 await page.fill('#pickDmSearch','Офлайн');
 const offline=page.locator('#pickDmList [data-em="c@example.invalid"]');
 assert.equal(await offline.count(),1);assert.equal(await offline.isEnabled(),true);
 await offline.click();await page.waitForFunction(()=>msgr.active==='abc');
 assert.equal(await page.evaluate(()=>tables.conversation_members.some(r=>r.email==='c@example.invalid')),true);
 assert.equal(await page.evaluate(()=>typeof characterPortrait('misha')==='string'&&characterPortrait('misha').includes('<svg')),true);
 await page.fill('#msgrT','Тест для офлайн друга');await click('#msgrSend');
 await page.waitForFunction(()=>tables.messages?.some(m=>m.text==='Тест для офлайн друга'));
 console.log('PASS offline recipient, search and message');
 await click('#convBack');await click('#chatProfile');await page.fill('#chatNick','Сосед');await click('#chatNickForm button[type=submit]');
 await page.waitForFunction(()=>tables.members[0].nickname==='Сосед');await page.waitForFunction(()=>!document.querySelector('#chatNickDialog').open);
 await click('#newDm');assert.equal(await page.locator('#pickDmList [data-em="demo@example.invalid"],#pickDmList [data-em="primer@example.com"]').count(),0);await click('#pickDmClose');
 await click('[data-cid="abc"]');await page.locator('#chatFiles').setInputFiles({name:'заметка.txt',mimeType:'text/plain',buffer:Buffer.from('attachment test')});
 assert.equal(await page.locator('.chat-pending-item').count(),1);await click('#msgrSend');
 await page.waitForFunction(()=>tables.messages.some(m=>m.attachments?.length));
 await page.waitForSelector('.chat-attachment');const fileDownload=page.waitForEvent('download',{timeout:10000});await click('[data-chat-file]');await fileDownload;assert(await page.evaluate(()=>signedRequests.some(r=>r.opts?.download==='заметка.txt')));assert.equal(await page.locator('#chatMediaDialog').isVisible(),false);
 await click('#chatFind');await page.fill('#chatSearch','заметка');assert.equal(await page.locator('#msgrMsgs .mm').count(),1);await click('#chatSearchClose');
 await page.locator('.mm:has(.chat-attachment) [data-delete-message]').click();await click('#chatDeleteAll');await page.waitForFunction(()=>!tables.messages.some(m=>m.attachments?.length));
 await page.evaluate(async()=>{tables.messages.push({id:9000,conversation_id:'abc',author_email:'c@example.invalid',author_name:'Офлайн друг',text:'Входящее',ts:Date.now()});await refreshActive()});
 assert.equal(await page.locator('.mm').filter({hasText:'Входящее'}).locator('[data-delete-message]').count(),0);await page.evaluate(async()=>{tables.messages.push({id:9001,conversation_id:'abc',author_email:'a@example.invalid',author_name:'Миша',text:'Моё скрываемое',ts:Date.now()});await refreshActive()});await page.locator('.mm').filter({hasText:'Моё скрываемое'}).locator('[data-delete-message]').click();await click('#chatDeleteSelf');await page.waitForFunction(()=>tables.message_hides.some(h=>h.message_id===9001));assert(await page.evaluate(()=>tables.messages.some(m=>m.id===9001)));
 console.log('PASS nickname, excluded demo users, upload/download, search, delete for self/everyone');
 if(!process.env.WEBKIT){
  await click('#chatMic');await page.waitForFunction(()=>document.querySelector('#voiceStop').disabled===false,null,{timeout:10000});
  assert.equal(await page.locator('#msgrSend').isEnabled(),false);await page.waitForTimeout(1200);
  await click('#voiceStop');await page.waitForSelector('#chatPending [data-audio-play]',{timeout:10000});
  assert(await page.evaluate(()=>chatFilesFor()[0].voiceDuration>=1&&chatFilesFor()[0].size>0&&chatFilesFor()[0].type.startsWith('audio/')));
  assert.equal(await page.evaluate(()=>tables.messages.some(m=>m.attachments?.some(a=>a.kind==='voice'))),false);
  await click('#chatPending [data-audio-play]');await page.waitForSelector('#chatPending [data-audio-play][aria-label="Пауза"]');assert.equal(await page.locator('#chatMediaDialog').isVisible(),false);
  await page.waitForFunction(()=>Number(document.querySelector('#chatPending [data-audio-seek]').value)>0);
  await click('#chatPending [data-audio-play]');
  await click('#msgrSend');await page.waitForFunction(()=>tables.messages.some(m=>m.attachments?.some(a=>a.kind==='voice')));
  await page.waitForSelector('#msgrMsgs .chat-audio:has-text("Голосовое сообщение")');
  assert.equal(await page.evaluate(()=>window.audioDownloads),0);
  await page.evaluate(()=>{window.failAudioOnce=true});
  await click('#msgrMsgs [data-audio-play]');await page.waitForSelector('#msgrMsgs [data-audio-play][aria-label="Пауза"]', {timeout:10000});
  assert.equal(await page.evaluate(()=>window.audioDownloads),2);
  assert.equal(await page.locator('#chatMediaDialog').isVisible(),false);
  await page.waitForFunction(()=>Number(document.querySelector('#msgrMsgs [data-audio-seek]').value)>0);
  await page.evaluate(()=>refreshActive());await page.waitForSelector('#msgrMsgs [data-audio-play][aria-label="Пауза"]');
  await click('#msgrMsgs [data-audio-play]');await page.waitForSelector('#msgrMsgs [data-audio-play][aria-label="Воспроизвести аудио"]');
  await click('#msgrMsgs [data-audio-play]');await page.waitForSelector('#msgrMsgs [data-audio-play][aria-label="Пауза"]');assert.equal(await page.evaluate(()=>window.audioDownloads),2);
  await click('#chatMic');await page.waitForFunction(()=>!document.querySelector('#voiceStop').disabled);
  await click('#voiceCancel');assert.equal(await page.locator('#voiceRecording').isVisible(),false);assert.equal(await page.evaluate(()=>chatFilesFor().length),0);
  await click('#chatMic');await page.waitForFunction(()=>!document.querySelector('#voiceStop').disabled);
  await click('#convBack');assert.equal(await page.evaluate(()=>chatVoice.busy()),false);await click('[data-cid="abc"]');
  console.log('PASS native microphone, inline first playback with transient error retry, refresh, pause/resume and cancellation');
 }

 await close();await click('[href="#fund"]');await click('#spend');
 assert.equal(await page.inputValue('#payment'),'fund');await close();
 await click('#mainNav .logo');await page.setViewportSize({width:1366,height:850});await click('#neighbors');
 await click('[data-home-library-kind]');await page.waitForTimeout(200);
 assert.equal(await page.evaluate(()=>appNavigation.active),'library');
 await close();await page.setViewportSize({width:390,height:844});page.setDefaultTimeout(6500);
 await require('./activity.cjs')(page);
 await require('./twilight.cjs')(page);
 assert.deepEqual(errors,[]);console.log('PASS auth, fund, messages, wishes, recommendations');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,800));process.exit(1)})
