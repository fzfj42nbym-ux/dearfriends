const {chromium,webkit} = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

(async()=>{
  const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,320))});
    await page.route(/^https?:/,r=>r.abort());
    await page.addInitScript(()=>{
      const a={email:'a@example.invalid',name:'Миша',char:'misha'};
      const b={email:'b@example.invalid',name:'Диана',char:'diana'};
      const now=Date.now();
      window.rows=Array.from({length:50},(_,i)=>({
        id:i+1,ts:now-i*60000,author_email:(i%2?a:b).email,name:(i%2?a:b).name,
        text: i%7===0?'Билеты на концерт [12] <img src=x onerror=alert()>':i===1?'Фото со вчерашней прогулки':'Сообщение '+i,
        attachments:i===1?[{name:'вчера.jpg',path:'mock',size:1,type:'image/jpeg'}]:[]
      }));
      window.originalRows=rows.slice();
      function from(table){
        const result=table==='members'?[a,b]:table==='chat'?window.rows.slice():[];
        const q=new Proxy({}, {get:(_,key)=>{
          if(key==='then')return resolve=>resolve({data:result});
          if(key==='maybeSingle')return ()=>({data:a});
          return ()=>q;
        }});
        return q;
      }
      window.supabase={createClient:()=>({auth:{onAuthStateChange(){},getSession:async()=>({data:{session:{user:a}}})},from,channel:from})};
    });
    let html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
    if(!html.includes('chat-tools.js')){
     html=html.replace('</head>','<link rel="stylesheet" href="chat-tools.css"></head>')
       .replace('<script>boot()', '<script src="chat-tools.js"></script><script>boot()')
       .replace('box.scrollTop=follow?box.scrollHeight:scrollTop;', 'box.scrollTop=follow?box.scrollHeight:scrollTop;window.chatTools?.render(filtered,follow);')
       .replace('window.clubLife?.greet();return}', 'window.clubLife?.greet();window.chatTools?.render(filtered,follow);return}')
       .replaceAll('window.chatVoice?.cancel();window.chatAudio?.reset();','window.chatVoice?.cancel();window.chatAudio?.reset();window.chatTools?.reset();')
       .replace('<div class="mm ${me?\'me\':\'\'}">','<div class="mm ${me?\'me\':\'\'}" data-message-id="${esc(r.id)}">');
    }
    await page.route('**/index.html',r=>r.fulfill({contentType:'text/html',body:html}));
    const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href;
    await page.goto(url);
    await page.waitForFunction(()=>window.chatTools && document.querySelector('#gate').hidden && msgr.mem.size>=2);
    const messages=page.locator('#msgrMsgs .mm');
    const jump=page.locator('.chat-jump .chat-arrow');
    const selected=page.locator('#msgrMsgs .mm[aria-current="true"]');
    for (const width of [320,390,1366]) {
      await page.setViewportSize({width,height:844});
      await page.evaluate(async()=>{openSection('chat');await openConv('all')});
      assert.equal(await messages.count(),50);
      await page.click('#chatFind');
      await page.fill('#chatSearch','[12]');
      assert.equal(await page.locator('#msgrMsgs .mm-body mark').count(),8);
      assert.equal(await page.locator('#msgrMsgs .mm-body img').count(),0);
      assert.equal(await page.innerText('#chatMatchCount'),'8/8');
      assert(await jump.isHidden());
      if(process.env.SCREENSHOT==width)console.log((await page.screenshot()).toString('base64'));
      assert(await page.locator('#chatSearchRow').evaluate(el=>el.clientWidth>=el.scrollWidth));
      await page.click('#chatSearchRow .up');
      assert.equal(await page.innerText('#chatMatchCount'),'7/8');
      await page.press('#chatSearch','Enter');
      assert.equal(await page.innerText('#chatMatchCount'),'6/8');
      const id=await selected.getAttribute('data-message-id');
      assert(id);
      await page.evaluate(()=>refreshActive());
      assert.equal(await selected.getAttribute('data-message-id'),id);
      await selected.locator('.chat-show-context').click();
      assert.equal(await messages.count(),50);
      assert.equal(await page.locator('.chat-context').getAttribute('data-message-id'),id);
      await jump.waitFor({state:'visible'});
      await page.evaluate(()=>{rows.pop();rows.unshift({id:Math.random(),author_email:'b@example.invalid',text:'Новое',ts:Date.now()});return refreshActive()});
      assert.equal(await jump.locator('span').innerText(),'1');
      await jump.click();
      assert(await page.locator('#msgrMsgs').evaluate(el=>Math.abs(el.scrollHeight-el.scrollTop-el.clientHeight)<2));
      await page.click('#chatFind');
      await page.fill('#chatSearch','ВЧЕРА.JPG');
      assert.equal(await page.locator('.chat-attachment mark').count(),1);
      await page.fill('#chatSearch','нет результата');
      assert.equal(await messages.count(),0);
      assert.equal(await page.innerText('#chatMatchCount'),'');
      await page.press('#chatSearch','Escape');
      assert.equal(await messages.count(),50);
      assert(await page.isVisible('#chat'));
      await page.evaluate(()=>closeSection({history:false}));
      await page.evaluate(()=>{window.rows=originalRows.slice()});
      console.log('PASS transcript controls', width);
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
