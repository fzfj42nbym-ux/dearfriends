const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome',headless:true});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,320))});
 await page.route(/^https?:/,r=>r.abort());
 await page.addInitScript(()=>{
  const a={email:'a@example.invalid',name:'Миша',char:'misha'},b={email:'b@example.invalid',name:'Диана',char:'diana'};
  const c={email:'c@example.invalid',name:'Офлайн друг',char:null};
  const data=window.tables={members:[a,b,c],club_lights:[{owner:b.email,touched:new Date().toISOString()}],club_wishes:[{id:'b',owner:b.email,body:'Книга'}],fund:[{amount:'200.10',by:a.email}],receipts:[{amount:'10.01',from_fund:true,by:b.email},{amount:'50.00',by:a.email}],chat:[],messages:[],conversation_members:[],conversations:[]};
  function from(table){
   let rows=data[table]||[],result=rows;
   const q=new Proxy({}, {get:(_,key)=>{
     if(key==='then')return resolve=>resolve({data:result});
     if(key==='maybeSingle')return ()=>({data:a});
     if(key==='single')return ()=>({data:result[0]});
     if(key==='insert')return row=>{row.id='z';row.owner=a.email;rows.push(row);result=[row];return q};
     if(key==='subscribe')return cb=>{setTimeout(()=>cb('SUBSCRIBED'),100);return q};
     return ()=>q;
   }});return q;
  }
  window.supabase={createClient:()=>({auth:{onAuthStateChange(){},getSession:async()=>{
     if(location.search==='?offline'&&!window.reconnected)throw Error('offline');
     return {data:{session:location.search==='?loggedOut'?null:{user:a}}};
    },signInWithOtp:async()=>window.mockSuccess?(window.sent++,{error:null}):({error:{code:'over_email_send_rate_limit',status:429}}),
    verifyOtp:async({email,token,type})=>email===a.email&&token==='12345678'&&type==='email'?{data:{session:{user:a}}}:{error:{code:'otp_expired'}}},from,channel:from,rpc:async(_fn,input)=>{
   data.conversations=[{id:'abc',kind:'dm'}];data.conversation_members=[a,...[b,c].filter(m=>input?.p_emails?.includes(m.email))].map(m=>({email:m.email,conversation_id:'abc'}));return {data:'abc'};
  }})};
 });
 const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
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
   await page.click('#sectionWindowClose');
  }
 }
 console.log('PASS OTP, cooldown, 10 sections x 3 widths');
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator('#outLabel').isVisible(),false);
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
 assert.equal(await page.locator('.birthdayNote').count(),1);
 assert.equal(await page.locator('.flat.party').count(),1);
 assert.equal(await page.locator('.flat.mail.lit').count(),1);await click('[data-apt="13"]');await click('#visit');
 assert.equal(await page.locator('#homeVisit .dmResident').count(),1);
 await click('#homeVisit .dmResident');await page.waitForTimeout(200);
 assert.equal(await page.evaluate(()=>msgr.active),'abc');await close();
 await click('[href="#wishlists"]');await page.fill('.wish-book:first-child input','Кассета');await click('.wish-book:first-child form button');
 await page.waitForSelector('.sharedList li');
 await page.selectOption('.wish-book:first-child select','b@example.invalid');
 assert.equal(await page.locator('.sharedList button').count(),0);
 await close();
 assert.equal(await page.evaluate(()=>parseSticker('::sticker::mix:misha:2:1')),'mix:misha:2:1');
 assert.equal(await page.evaluate(()=>parseSticker('::sticker::mix:misha:7:1')),null);
 await click('[href="#chat"]');await click('#convBack');await click('#newDm');
 await page.fill('#pickDmSearch','Офлайн');
 const offline=page.locator('#pickDmList [data-em="c@example.invalid"]');
 assert.equal(await offline.count(),1);assert.equal(await offline.isEnabled(),true);
 await offline.click();await page.waitForFunction(()=>msgr.active==='abc');
 assert.equal(await page.evaluate(()=>tables.conversation_members.some(r=>r.email==='c@example.invalid')),true);
 assert.equal(await page.evaluate(()=>composeSticker('mix:misha:2:1').includes('mixSticker')),true);
 await page.fill('#msgrT','Тест для офлайн друга');await click('#msgrSend');
 await page.waitForFunction(()=>tables.messages?.some(m=>m.text==='Тест для офлайн друга'));
 console.log('PASS offline recipient, search, message and existing sticker rendering');
 await close();await click('[href="#fund"]');await click('#spend');
 assert.equal(await page.inputValue('#payment'),'fund');await close();
 await click('#mainNav .logo');await page.setViewportSize({width:1366,height:850});await click('#neighbors');
 await click('[data-home-library-kind]');await page.waitForTimeout(200);
 assert.equal(await page.evaluate(()=>appNavigation.active),'library');
 assert.deepEqual(errors,[]);console.log('PASS auth, fund, messages, wishes, sticker, recommendations');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,550));process.exit(1)})
