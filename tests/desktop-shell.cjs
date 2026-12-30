// Isolated launcher interactions. The mocked service does not touch club data.
const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome',headless:true});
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
 await page.route('https://club.test/**',r=>{if(r.request().resourceType()==='image')return r.abort();
  const path=require('node:path'),root=path.resolve(__dirname,'..');
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(r.request().url()).pathname));
  return file.startsWith(root+path.sep)&&require('node:fs').existsSync(file)?r.fulfill({path:file}):r.abort();
 });

 await page.goto(url,{waitUntil:'commit',timeout:30000});

 await page.waitForSelector('#gate',{state:'hidden',timeout:30000});
 await page.waitForSelector('#desktopHouse',{state:'visible',timeout:15000});
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:width>800?900:844});
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#sectionNav > a:visible').count(),10);
  assert.equal(await page.locator('#sectionNav .desktop-shortcut:visible').count(),2);
  const layout=await page.evaluate(()=>{const grid=$('#sectionNav').getBoundingClientRect(),dock=$('#mainNav').getBoundingClientRect(),links=[...$('#sectionNav').querySelectorAll('a,.desktop-shortcut')];return {grid:[grid.x,grid.y,grid.right,grid.bottom],dock:[dock.x,dock.y,dock.right,dock.bottom],allFit:links.every(x=>x.getBoundingClientRect().right<=innerWidth+1&&x.getBoundingClientRect().bottom<=dock.top+1),houseInert:$('#residence').inert}});
  assert(layout.allFit);assert(layout.houseInert);
  assert.equal(await page.locator('.desktop-resume').isVisible(),false);
  const taskbarFits=await page.evaluate(()=>{const r=$('#mainNav').getBoundingClientRect();const controls=[...$('#mainNav').querySelectorAll('button,a')].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden');return controls.every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1})});assert(taskbarFits,'taskbar fits at '+width);

  for(const link of await page.locator('#sectionNav > a').all()){
   const id=(await link.getAttribute('href')).slice(1);await link.click({timeout:5000});assert.equal(await page.evaluate(()=>appNavigation.active),id);
   assert(await page.isVisible('#sectionWindowTitle'));assert.equal(await page.evaluate(()=>$('#mainNav').inert),false);
   await page.click('#sectionWindowClose',{timeout:5000});await page.waitForSelector('#sectionWindow',{state:'hidden'});
  }
  await page.click('#desktopHouse');assert(await page.evaluate(()=>document.documentElement.classList.contains('df-house-open')&&!$('#residence').inert));await page.click('#wellBack');assert(await page.evaluate(()=>$('#residence').inert));
 }
 await page.click('#sectionNav [href="#chat"]');assert.equal(await page.evaluate(()=>msgr.active),null);
 await page.click('#convList [data-cid="all"]');await page.fill('#msgrT','проверка черновика');
 await page.click('#desktopMinimize');assert(await page.isVisible('.desktop-resume'));await page.click('.desktop-resume');assert.equal(await page.inputValue('#msgrT'),'проверка черновика');
 await page.click('#desktopMaximize');assert(await page.locator('.section-window-card').evaluate(e=>e.classList.contains('desktop-maximized')));await page.click('#desktopMaximize');assert(!(await page.locator('.section-window-card').evaluate(e=>e.classList.contains('desktop-maximized'))));

 await page.click('#sectionWindowClose');await page.click('#desktopWalk');await page.waitForSelector('#floorWalk[open]');await page.keyboard.press('ArrowUp');assert.equal(await page.getAttribute('.walkFocus','data-apt'),'1');await page.keyboard.press('Escape');await page.waitForSelector('#floorWalk',{state:'hidden'});await page.waitForFunction(()=>!document.documentElement.classList.contains('df-house-open'));assert.equal(errors.length,0);console.log('PASS desktop shell: all sections x 3 widths, house, tour, chat minimize, maximize');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
