const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try {
 const page=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,320))});
 await page.route(/^https?:/,r=>r.abort());
 await page.addInitScript(()=>{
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
      if(op==='delete'){selected().forEach(r=>rows.splice(rows.indexOf(r),1));result=[]}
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
  window.mockUploads=uploads;window.audioDownloads=0;window.failAudioOnce=false;
  window.supabase={createClient:()=>({auth:{onAuthStateChange(){},getSession:async()=>{
     if(location.search==='?offline'&&!window.reconnected)throw Error('offline');
     return {data:{session:location.search==='?loggedOut'?null:{user:a}}};
    },signInWithOtp:async()=>window.mockSuccess?(window.sent++,{error:null}):({error:{code:'over_email_send_rate_limit',status:429}}),
    verifyOtp:async({email,token,type})=>email===a.email&&token==='12345678'&&type==='email'?{data:{session:{user:a}}}:{error:{code:'otp_expired'}}},storage:{from:()=>({upload:async(path,f)=>{uploads.set(path,f);return {data:{path}}},download:async path=>{const f=uploads.get(path);if(f?.type.startsWith('audio/')){window.audioDownloads++;if(window.failAudioOnce){window.failAudioOnce=false;return {error:Error('temporary network error')}}await new Promise(r=>setTimeout(r,150))}return {data:f,error:f?null:Error('missing')}}})},from,channel:from,rpc:async(_fn,input)=>{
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

 await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});await page.waitForSelector('#gate',{state:'hidden',timeout:20000});page.setDefaultTimeout(15000);
 await page.waitForFunction(()=>[...document.querySelectorAll('.flat canvas')].length===18&&[...document.querySelectorAll('.flat canvas')].every(c=>c.dataset.painted==='yes'));
 const scenes=[{n:18,file:'room-vitya-v9.webp',label:'Витя'},{n:15,file:'room-vlad-alice-v9.webp',label:'Влад'},{n:13,file:'room-misha-diana-v10.webp',label:'Миша'},{n:12,file:'room-lena-v9.webp',label:'Лена'},{n:1,file:'room-tubas-v9.webp',label:'Тубас'}];
 for(const scene of scenes){
  assert.equal(await page.locator('[data-apt="'+scene.n+'"] canvas').getAttribute('data-room-art'),scene.file);
  await page.evaluate(n=>{document.querySelector('#mainNav .logo').click();document.querySelector('#desktopHouse').click();document.querySelector('[data-apt="'+n+'"]').click();document.querySelector('#visit').click()},scene.n);
  await page.waitForFunction(file=>document.querySelector('#homeVisit canvas')?.dataset.roomArt===file&&document.querySelector('#homeVisit canvas')?.dataset.painted==='yes',scene.file);
  assert.match(await page.locator('#homeVisit .roomStatus').innerText(),new RegExp(scene.label));
  if(scene.n===13){assert.match(await page.locator('#homeVisit .roomStatus').innerText(),/Диана/);assert.doesNotMatch(await page.locator('#homeVisit .roomStatus').innerText(),/Вяжет|Работает за компьютером/)}
  assert(await page.evaluate(()=>occupations.every(o=>!document.querySelector('#homeVisit .roomStatus').textContent.includes(o))));
  const dimensions=await page.locator('#homeVisit canvas').evaluate(c=>[c.width,c.height]);assert(dimensions[0]/dimensions[1]>1.8);
  if(process.env.ERA_SCREENSHOTS)await page.screenshot({path:process.env.ERA_SCREENSHOTS+'/room-'+scene.n+'.png'});
  await page.locator('#homeVisit .leaveRoom').click();
 }
 const portraits=await page.evaluate(async()=>{
  const results=await Promise.all(tenants.map(async t=>{
   const markup=characterPortrait(t),doc=new DOMParser().parseFromString(markup,'image/svg+xml'),path=doc.querySelector('image')?.getAttribute('href');
   if(!path)return false;
   const img=new Image();img.src=path;try{await img.decode()}catch{return false}
   return img.naturalWidth>0&&path.includes('era-')&&CHARS[t]().includes('era-');
  }));return results;
 });
 assert.equal(portraits.filter(Boolean).length,17);assert(await page.evaluate(()=>characterPortrait('lena').includes('era-1.webp')&&CHARS.lena().includes('era-1.webp')));

 // The original help indicator remains, without a duplicate waving resident.
 await page.evaluate(async()=>{
  document.querySelector('#mainNav .logo').click();document.querySelector('#desktopHouse').click();
  tables.help=[{id:501,title:'Нужна помощь',text:'Тестовая просьба',by:'b@example.invalid',ts:new Date().toISOString()}];await loadHelp()
 });
 assert.equal(await page.locator('.help-wave,.wave-palm,.help-wave-visit').count(),0);
 assert.equal(await page.evaluate(()=>typeof window.helpWave),'undefined');
 const help=page.locator('.yardSignal.help');assert.equal(await help.isVisible(),true);await help.click();
 await page.waitForFunction(()=>appNavigation.active==='help');
 assert.match(await page.locator('#hpList').innerText(),/Нужна помощь/);
 await page.locator('#sectionWindowClose').click();
 await page.evaluate(async()=>{tables.help=[];await loadHelp()});
 assert.equal(await help.isVisible(),false);
 console.log('PASS ordinary help indicator, no waving character');
 // Presence is per household: one resident at home is enough to light the room.
 const flat=page.locator('[data-apt="13"]');
 await page.evaluate(()=>{
   window.mockHousePresence=(emails)=>{
     const rows=['a@example.invalid','b@example.invalid'].map(owner=>({owner,touched:new Date(Date.now()-(emails.includes(owner)?0:120000)).toISOString()}));
     tables.club_lights=rows;rows.forEach(row=>clubLife.light(row));
   };
   mockHousePresence([]);
 });
 assert.equal(await flat.evaluate(el=>el.classList.contains('lights-off')),true);
 // Verify each of the 18 exterior window groups maps to the identical apartment.
 // The other 17 groups must not change, even with reduced motion enabled.
 const windowMapping=await page.evaluate(()=>{
   const c=document.querySelector('.shell'),ctx=c.getContext('2d');
   const groups=Array.from({length:18},(_,i)=>({x:i%2===0?66:550,y:66+(8-Math.floor(i/2))*60}));
   const sample=()=>groups.map(({x,y})=>ctx.getImageData(x,y,60,60).data.reduce((h,v)=>Math.imul(h^v,16777619)>>>0,2166136261));
   setHouseWindowPresence(new Set());const dark=sample(),results=[];
   for(let n=1;n<=18;n++){
     setHouseWindowPresence(new Set([n]));const current=sample();
     results.push(current.every((v,i)=>(v!==dark[i])===(i===n-1)));
   }
   setHouseWindowPresence(new Set());return results;
 });
 assert.equal(windowMapping.filter(Boolean).length,18);
 const darkFacade=await page.locator('.shell').evaluate(c=>c.toDataURL());
 const darkElevation=await page.locator('.elevation').evaluate(c=>c.toDataURL());
 assert.match(await flat.locator('canvas').evaluate(el=>getComputedStyle(el).filter),/brightness\(0.34\)/);
 await page.evaluate(()=>{document.querySelector('#mainNav .logo').click();document.querySelector('#desktopHouse').click();document.querySelector('[data-apt="13"]').click();document.querySelector('#visit').click()});
 await page.waitForFunction(()=>document.querySelector('#homeVisit canvas')?.dataset.painted==='yes');
 assert.equal(await page.locator('#homeVisit').evaluate(el=>el.classList.contains('room-lights-off')),true);
 if(process.env.ERA_SCREENSHOTS)await page.screenshot({path:process.env.ERA_SCREENSHOTS+'/room-dark.png'});
 await page.evaluate(()=>mockHousePresence(['a@example.invalid']));
 assert.equal(await page.locator('#homeVisit').evaluate(el=>el.classList.contains('room-lights-off')),false);
 assert.equal(await flat.evaluate(el=>el.classList.contains('lit')&&!el.classList.contains('lights-off')),true);
 const litFacade=await page.locator('.shell').evaluate(c=>c.toDataURL());
 assert.notEqual(litFacade,darkFacade);
 assert.notEqual(await page.locator('.elevation').evaluate(c=>c.toDataURL()),darkElevation);
 await page.evaluate(()=>mockHousePresence(['b@example.invalid']));
 assert.equal(await page.locator('.shell').evaluate(c=>c.toDataURL()),litFacade);
 await page.evaluate(()=>mockHousePresence([]));
 assert.equal(await page.locator('.shell').evaluate(c=>c.toDataURL()),darkFacade);
 assert.equal(await page.locator('.elevation').evaluate(c=>c.toDataURL()),darkElevation);
 await page.evaluate(()=>mockHousePresence(['a@example.invalid']));
 await page.locator('#homeVisit .leaveRoom').click();
 console.log('PASS both residents offline: dark room; one online: lights on, no backend changes');
 // Click the illustrated offline resident, not the apartment door.
 await page.evaluate(()=>{mockHousePresence(['a@example.invalid']);document.querySelector('#mainNav .logo').click();document.querySelector('#desktopHouse').click()});
 await page.locator('.resident[data-person="3"]').click();
 await page.waitForFunction(()=>appNavigation.active==='chat'&&msgr.active==='abc');
 assert.match(await page.locator('#convTitle').innerText(),/Диана/);
 assert(await page.evaluate(()=>tables.conversation_members.some(r=>r.email==='b@example.invalid')));
 await page.locator('#sectionWindowClose').click();await page.locator('#mainNav .logo').click();
 await page.locator('#sectionNav [href="#chat"]').click();
 assert.equal(await page.evaluate(()=>msgr.active),null);assert.equal(await page.locator('#convList .mv.on').count(),0);
 assert.equal(await page.locator('#chat-list-placeholder,.chat-list-placeholder').isVisible(),true);
 await page.locator('[data-cid="all"]').click();await page.waitForFunction(()=>msgr.active==='all');
 await page.locator('#sectionWindowClose').click();
 await page.evaluate(()=>{document.querySelector('#mainNav .logo').click();document.querySelector('#desktopHouse').click();document.querySelector('[data-apt="13"]').click();document.querySelector('#visit').click()});
 await page.locator('#homeVisit [data-character="diana"]').click();
 await page.waitForFunction(()=>appNavigation.active==='chat'&&msgr.active==='abc');
 await page.locator('#sectionWindowClose').click();
 console.log('PASS click offline character from house and room, chat opens list, explicit global selection');


 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{document.querySelector('#mainNav .logo').click();document.querySelector('#desktopHouse').click()});
 await page.waitForTimeout(300);
 assert.equal(await page.locator('.frontDoor').count(),18);assert.equal(await page.locator('.flat').count(),18);
 assert.equal(await page.locator('.yardAnimal').count(),2);assert.equal(await page.locator('.worldBirdFlock').count(),1);assert.equal(await page.locator('.roofSteam').count(),1);
 assert.equal(await page.locator('.yardCat .cat-leg').count(),4);assert.equal(await page.locator('.yardDog .dog-leg').count(),4);
 assert.equal(await page.locator('.yardAnimal').first().evaluate(el=>getComputedStyle(el).pointerEvents),'none');
 assert.equal(await flat.evaluate(el=>getComputedStyle(el,'::before').content),'none');
 assert.equal(await page.locator('.districtMotion').isVisible(),false);
 await page.waitForFunction(()=>document.querySelector('.districtMotion').width===1774);
 await page.evaluate(()=>mockHousePresence(['a@example.invalid']));
 const original=await page.locator('.shell').evaluate(c=>c.toDataURL());
 await page.evaluate(()=>{window.savedRandom=Math.random;Math.random=()=>.2});
 await page.emulateMedia({reducedMotion:'no-preference'});
 assert.equal(await page.locator('.districtMotion').isVisible(),true);
 const districtDigest=await page.locator('.districtMotion').evaluate(c=>Array.from(c.getContext('2d').getImageData(270,170,240,2).data).join(','));
 await page.waitForFunction(before=>Array.from(document.querySelector('.districtMotion').getContext('2d').getImageData(270,170,240,2).data).join(',')!==before,districtDigest,{timeout:12000,polling:300});
 const stationaryTree=await page.locator('.districtMotion').evaluate(c=>Array.from(c.getContext('2d').getImageData(270,400,60,180).data).join(','));
 const backgroundWindow=await page.locator('.districtMotion').evaluate(c=>Array.from(c.getContext('2d').getImageData(58,294,19,18).data).join(','));
 await page.waitForFunction(before=>Array.from(document.querySelector('.districtMotion').getContext('2d').getImageData(58,294,19,18).data).join(',')!==before,backgroundWindow,{timeout:13000,polling:300});
 assert.equal(await page.locator('.districtMotion').evaluate(c=>Array.from(c.getContext('2d').getImageData(270,400,60,180).data).join(',')),stationaryTree);
 assert.equal(await page.locator('.shell').evaluate(c=>c.toDataURL()),original);
 assert.equal(await flat.evaluate(el=>el.classList.contains('lit')&&!el.classList.contains('lights-off')),true);
 if(process.env.ERA_SCREENSHOTS)await page.screenshot({path:process.env.ERA_SCREENSHOTS+'/world-mobile.png'});
 await page.setViewportSize({width:1366,height:850});await page.waitForTimeout(300);
 if(process.env.ERA_SCREENSHOTS)await page.screenshot({path:process.env.ERA_SCREENSHOTS+'/world-desktop.png'});
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{Math.random=window.savedRandom});
 assert.equal(await page.locator('.yardCat').evaluate(el=>getComputedStyle(el).animationName),'cat-stroll');
 assert.equal(await page.locator('.yardDog').evaluate(el=>getComputedStyle(el).animationName),'dog-stroll');
 assert.equal(await page.locator('.worldBirdFlock').evaluate(el=>getComputedStyle(el).animationName),'bird-flight');
 assert.equal(await page.locator('.roofSteam .steam-puff').first().evaluate(el=>getComputedStyle(el).animationName),'roof-vapor');
 const beforeReduce=await page.locator('.shell').evaluate(c=>c.toDataURL());
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await page.locator('.yardCat').evaluate(el=>getComputedStyle(el).animationName),'none');
 assert.equal(await page.locator('.districtMotion').isVisible(),false);
 await page.waitForFunction(before=>document.querySelector('.shell').toDataURL()===before,beforeReduce,{timeout:5000,polling:300});
 console.log('PASS distant windows change, moving clouds, stationary trees, real presence windows and reduced motion');
 assert.equal(await page.locator('.worldBirdFlock').isVisible(),false);assert.equal(await page.locator('.roofSteam').isVisible(),false);
 console.log('PASS detailed courtyard animals and subdued/reduced-motion world animations');
 // User gesture is mandatory. The same sound switch controls the local yard
 // loop, which must stop on section navigation and resume only at home.
 await page.evaluate(()=>{
   window.yardSources={started:0,stopped:0};
   const proto=(window.AudioContext||window.webkitAudioContext).prototype,create=proto.createBufferSource;
   proto.createBufferSource=function(){
     const node=create.call(this),start=node.start.bind(node),stop=node.stop.bind(node);
     node.start=(...args)=>{if(node.loop)yardSources.started++;return start(...args)};
     node.stop=(...args)=>{if(node.loop)yardSources.stopped++;return stop(...args)};
     return node;
   };
 });
 assert.equal(await page.locator('#fx').getAttribute('aria-pressed'),'false');
 assert.equal(await page.evaluate(()=>yardSources.started),0);
 await page.locator('#fx').click();
 await page.waitForFunction(()=>yardSources.started===1);
 assert.equal(await page.locator('#fx').getAttribute('aria-pressed'),'true');
 await page.locator('#mainNav .logo').click();await page.locator('#sectionNav [href="#chat"]').click();
 await page.waitForFunction(()=>yardSources.stopped===1);
 await page.locator('#sectionWindowClose').click();
 await page.waitForFunction(()=>yardSources.started===2);
 await page.locator('#fx').click();await page.waitForFunction(()=>yardSources.stopped===2);
 assert.equal(await page.locator('#fx').getAttribute('aria-pressed'),'false');
 console.log('PASS courtyard audio opt-in, stops in chat, resumes on home, mutes correctly');

 await page.evaluate(()=>{document.querySelector('#desktopHouse').click();document.querySelector('[data-apt="13"]').click();document.querySelector('#visit').click()});
 await page.waitForFunction(()=>document.querySelector('#homeVisit canvas')?.dataset.painted==='yes');
 if(process.env.ERA_SCREENSHOTS)await page.screenshot({path:process.env.ERA_SCREENSHOTS+'/room-mobile.png'});
 assert.deepEqual(errors,[]);console.log('PASS 18 rooms, five new scenes, activities, 17 portrait assets, desktop/mobile');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exit(1)})
