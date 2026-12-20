const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=process.env.WEBKIT?await webkit.launch():await chromium.launch({channel:'chrome',headless:true});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)'});
 page.setDefaultTimeout(3500);
 const start=async installed=>{
  await page.setContent('<button id="out"></button><button id="neighbors"></button><dialog id="doorphone"><header></header></dialog>');
  await page.evaluate(installed=>{
   document.querySelector('#neighbors').onclick=()=>document.querySelector('#doorphone').showModal();
   Object.defineProperty(navigator,'standalone',{value:installed,configurable:true});
   const sub={endpoint:"https://web.push.apple.com/test",toJSON:()=>({keys:{auth:"test",p256dh:"test"},endpoint:sub.endpoint}),unsubscribe:async()=>true};
   const reg={pushManager:{getSubscription:async()=>null,subscribe:async options=>{
    if(window.event?.type!=='click'||options.applicationServerKey.length!==65)throw Error('missing gesture or key');
    return sub;
   }}};
   Object.defineProperty(navigator,'serviceWorker',{value:{ready:Promise.resolve(reg),register:async()=>reg,addEventListener(){}},configurable:true});
   Object.defineProperty(window,'Notification',{value:{permission:'default'},configurable:true});
   window.fetch=async()=>({ok:true,json:async()=>({publicKey:'A'.repeat(87)})});
   window.SB_URL='https://example.invalid';
   window.ops=[];
   window.SB={from:()=>({insert:async row=>{ops.push('insert');return {error:null}},delete:()=>({eq:()=>ops.push('delete')})}),rpc:async name=>{ops.push(name);return {error:null}}};
  },installed);
  await page.addScriptTag({path:path.join(__dirname,'../push.js')});
  await page.click('#pushBell');
 };
 await start(false);
 assert.match(await page.innerText('#pushPanel'),/экран «Домой»/);
 await start(true);
 await page.getByText('Включить уведомления',{exact:true}).click();
 await page.getByText('Проверить',{exact:true}).click();
 await page.getByText('Отключить уведомления',{exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>ops),['insert','test_my_push','delete']);
 await page.evaluate(()=>Notification.permission='denied');
 await page.getByText('Включить уведомления',{exact:true}).click();
 assert.match(await page.innerText('#pushPanel'),/Настройки/);
 console.log('PASS iPhone web app, gesture, subscribe/test/remove and denied (mock)');
 }finally{await browser.close()}
})()
