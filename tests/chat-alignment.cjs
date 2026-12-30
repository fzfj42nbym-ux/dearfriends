const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try {
 const page=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,320))});
 await page.route(/^https?:/,r=>r.abort());
 await page.route('https://dlvjdnligiizwnpibwin.supabase.co/storage/v1/object/sign/**',r=>{
  const u=new URL(r.request().url());
  if(u.searchParams.has('download'))return r.fulfill({status:200,headers:{'content-type':'application/octet-stream','content-disposition':'attachment; filename="fixture.txt"'},body:'fixture'});
  return r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aOZkAAAAASUVORK5CYII=','base64')})
 });
 await page.addInitScript(()=>{
  const a={email:'a@example.invalid',name:'Миша',char:'misha'},b={email:'b@example.invalid',name:'Диана',char:'diana'};
  const c={email:'c@example.invalid',name:'Офлайн друг',char:null},demo={email:'demo@example.invalid',name:'Creator'},primer={email:'primer@example.com',name:'Пример'};
  const data=window.tables={members:[a,b,c,demo,primer],message_hides:[],message_reactions:[],club_lights:[{owner:b.email,touched:new Date().toISOString()}],club_wishes:[{id:'b',owner:b.email,body:'Книга'}],fund:[{amount:'200.10',by:a.email}],receipts:[{amount:'10.01',from_fund:true,by:b.email},{amount:'50.00',by:a.email}],chat:[],messages:[],conversation_members:[],conversations:[]};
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
 const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;


 await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});await page.waitForSelector('#gate',{state:'hidden',timeout:20000});page.setDefaultTimeout(15000);
 await page.waitForFunction(()=>msgr.mem.size>=2&&document.querySelectorAll('.flat canvas').length===18);
 await page.evaluate(async()=>{
  const now=Date.now();
  tables.chat=[
   {id:101,name:'Миша',text:'Старое моё',ts:now-6000},
   {id:102,name:'Диана',text:'Старое чужое',ts:now-5000},
   {id:103,name:'Диана',author_email:'A@example.invalid',text:'Новое моё',ts:now-4000},
   {id:104,name:'Миша',author_email:'b@example.invalid',text:'Новое чужое',ts:now-3000}
  ];
  openSection('chat');await openConv('all');
 });
 const own=page.locator('#msgrMsgs .mm.me'),others=page.locator('#msgrMsgs .mm:not(.me)');
 assert.equal(await own.count(),2);assert.equal(await others.count(),2);
 assert.match(await own.allTextContents().then(x=>x.join(' ')),/Старое моё.*Новое моё/);
 assert.match(await others.allTextContents().then(x=>x.join(' ')),/Старое чужое.*Новое чужое/);
 async function checkLayout(){
  const bounds=await page.evaluate(()=>{
   const box=document.querySelector('#msgrMsgs').getBoundingClientRect();
   const own=[...document.querySelectorAll('#msgrMsgs .mm.me')].map(n=>({rect:n.getBoundingClientRect().toJSON(),align:getComputedStyle(n).alignSelf}));
   const other=[...document.querySelectorAll('#msgrMsgs .mm:not(.me)')].map(n=>({rect:n.getBoundingClientRect().toJSON(),align:getComputedStyle(n).alignSelf}));
   return {box:box.toJSON(),own,other}
  });
  assert(bounds.own.every(n=>['flex-end','flow-end','end'].includes(n.align)&&bounds.box.right-n.rect.right<25));
  assert(bounds.other.every(n=>['flex-start','flow-start','start'].includes(n.align)&&n.rect.left-bounds.box.left<25));
 }
 await checkLayout();
 // A presentation fallback is never an ownership/permission claim.
 assert.equal(await page.evaluate(()=>ownMessage(tables.chat[0])),false);
 assert.equal(await page.locator('.mm').filter({hasText:'Старое моё'}).locator('[data-delete-message]').count(),0);assert.equal(await others.locator('[data-delete-message]').count(),0);
 await page.evaluate(()=>{msgr.mem.set('extra@example.invalid',{email:'extra@example.invalid',name:'Миша'});renderMsgs(msgr.rows)});
 assert.equal(await page.locator('.mm.me').count(),1);
 await page.evaluate(()=>{msgr.mem.delete('extra@example.invalid');renderMsgs(msgr.rows)});
 assert.equal(await own.count(),2);
 await page.fill('#msgrT','Новое отправленное');await page.click('#msgrSend');
 await page.waitForFunction(()=>tables.chat.some(r=>r.text==='Новое отправленное'&&r.author_email==='a@example.invalid'));
 await page.waitForSelector('.mm.me:has-text("Новое отправленное")');
 await page.setViewportSize({width:390,height:844});await checkLayout();
 if(process.env.ALIGN_SCREENSHOTS)await page.screenshot({path:process.env.ALIGN_SCREENSHOTS+'/global-chat.png',timeout:30000});

 // Default emoji bar is gone; reactions appear only after choosing the menu.
 await page.evaluate(async()=>{
  await startDm('b@example.invalid');tables.messages=[{id:909,conversation_id:'abc',author_email:'b@example.invalid',author_name:'Диана',text:'Проверка реакции',ts:Date.now()},{id:910,conversation_id:'abc',author_email:'a@example.invalid',author_name:'Миша',text:'Моя запись',ts:Date.now()+1}];await refreshActive()
 });
 assert.equal(await page.locator('#msgrMsgs .rxbar,#msgrMsgs [data-sendrx]').count(),0);
 assert.equal(await page.locator('#msgrMsgs [data-react-message]').count(),2);
 const trash=page.locator('#msgrMsgs .mm.me [data-delete-message]');assert.equal(await page.locator('#msgrMsgs .mm:not(.me) [data-delete-message]').count(),0);
 assert.equal(await trash.evaluate(el=>getComputedStyle(el).color),'rgb(172, 50, 43)');
 await page.locator('#msgrMsgs .mm:not(.me) [data-react-message]').click();
 assert.equal(await page.locator('#chatReactionChoices button').count(),5);
 assert.equal(await page.locator('#chatDeleteSelf').isVisible(),false);
 await page.locator('#chatReactionChoices button').first().click();
 await page.waitForFunction(()=>tables.message_reactions.some(r=>r.message_id===909&&r.emoji==='❤️'));
 await page.waitForSelector('#msgrMsgs .rx [data-rx]');assert.equal(await page.locator('#chatDeleteDialog').isVisible(),false);
 await trash.click();assert.equal(await page.locator('#chatReactionMenu').isVisible(),false);
 assert.equal(await page.locator('#chatDeleteSelf').isVisible(),true);assert.equal(await page.locator('#chatDeleteAll').isVisible(),true);
 await page.locator('#chatDeleteDialog [data-chat-close]').click();
 // Signed URLs avoid full-buffer download and keep original filename.
 await page.evaluate(async()=>{tables.messages.push({id:911,conversation_id:'abc',author_email:'a@example.invalid',author_name:'Миша',text:'',ts:Date.now()+2,attachments:[{path:'fake-large-file',name:'Большой.txt',type:'text/plain',size:10*1024*1024}]});await refreshActive()});
 const download=page.waitForEvent('download',{timeout:15000});
 await page.locator('[data-chat-file]').click();await download;
 assert(await page.evaluate(()=>signedRequests.some(r=>r.path==='fake-large-file'&&r.opts.download==='Большой.txt')));
 assert.equal(await page.locator('#chatMediaDialog').isVisible(),false);

 await page.locator('#sectionWindowClose').click();
 await page.evaluate(()=>{document.querySelector('#mainNav .logo').click();document.querySelector('#desktopHouse').click();document.querySelector('[data-apt="13"]').click();document.querySelector('#visit').click()});
 await page.waitForFunction(()=>document.querySelector('#homeVisit canvas')?.dataset.painted==='yes');
 const room=page.locator('#homeVisit .roomStatus');
 assert.match(await room.innerText(),/Миша/);assert.match(await room.innerText(),/Диана/);
 assert.doesNotMatch(await room.innerText(),/Вяжет|Работает за компьютером/);
 assert.equal(await room.locator('[data-light]').count(),2);assert.equal(await room.locator('.dmResident').count(),1);
 if(process.env.ALIGN_SCREENSHOTS)await page.screenshot({path:process.env.ALIGN_SCREENSHOTS+'/room-without-captions.png',timeout:30000});
 await page.setViewportSize({width:1366,height:850});assert.doesNotMatch(await room.innerText(),/Вяжет|Работает за компьютером/);
 await page.locator('#homeVisit [data-character="diana"]').hover();
 const hover=await page.locator('#homeVisit [data-character="diana"]').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderTopColor,ring:getComputedStyle(el,':after').borderTopWidth}));
 assert.equal(hover.bg,'rgba(0, 0, 0, 0)');assert.equal(hover.border,'rgba(0, 0, 0, 0)');assert.equal(hover.ring,'1px');
 await page.locator('#homeVisit .leaveRoom').click();
 assert.equal(await page.locator('[data-apt="13"]').evaluate(el=>getComputedStyle(el).outlineWidth),'1px');
 assert.equal(await page.locator('.yardDog g.dog-leg').count(),4);
 assert.equal(await page.locator('.yardDog g.dog-leg').evaluateAll(nodes=>nodes.every(g=>g.querySelectorAll('path').length>=2)),true);
 // Shared gallery: only uploader sees a trash control, then confirm physical removal + metadata.
 await page.evaluate(async()=>{
  tables.photos=[{id:701,path:'own.png',by:'a@example.invalid'},{id:702,path:'other.png',by:'b@example.invalid'}];await loadPhotos();openSection('gallery')
 });
 assert.equal(await page.locator('#gal .gal-card').count(),2);assert.equal(await page.locator('#gal .gallery-delete').count(),1);
 assert.equal(await page.locator('#gal .gallery-delete').getAttribute('data-photo-delete'),'701');
 await page.locator('#gal .gallery-delete').click();await page.locator('#photoDeleteDialog [data-chat-close]').click();assert.equal(await page.evaluate(()=>tables.photos.length),2);
 await page.locator('#gal .gallery-delete').click();await page.locator('#photoDeleteConfirm').click();
 await page.waitForFunction(()=>tables.photos.length===1&&tables.photos[0].id===702);
 await page.waitForFunction(()=>document.querySelectorAll('#gal .gal-card').length===1);
 assert.equal(await page.locator('#gal .gallery-delete').count(),0);assert.deepEqual(await page.evaluate(()=>galleryRemoved),['own.png']);
 assert.deepEqual(errors,[]);console.log('PASS legacy and identified global messages, spoof/collision protection, own delete restriction, actual send, desktop/mobile alignment, hidden reaction bar, red trash confirmation, subtle outlines, four dog legs, room labels, signed direct download and own-only gallery removal');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exit(1)})
