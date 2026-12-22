// Standalone fixture with the actual application and no network access.
const { chromium, webkit } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const {pathToFileURL} = require('node:url');
(async()=>{
 const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',timezoneId:'America/Los_Angeles'});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route(/^https?:/,route=>route.abort());
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await page.evaluate(async()=>{
    const friend='b@example.invalid';
    myEmail='a@example.invalid';
    msgr.mem=new Map([[myEmail,{name:'Миша'}],[friend,{name:'Диана'}]]);
    const now=homeCalendar().today;
    const tables=window.fixture={
      events:[
        {id:2,by:friend,date:'2096-02-29',place:'Парк; у входа, 4\\7',title:'Прогулка 🌳'.repeat(10)+'\r\nATTENDEE:abc'},
        {id:1,by:myEmail,date:now,title:'Сегодня <img src=x>'},
        {id:3,by:friend,date:'2000-09-10',title:'Прошлое'}
      ],
      help:[
        {id:1,by:myEmail,title:'Моя просьба',text:'Тележка',ts:20},
        {id:2,by:friend,title:'Привезти стол',urgent:true,ts:10}
      ],
      help_resp:[{help_id:1,email:friend}]
    };
    SB={from(table){
      const rows=tables[table],filters=[];
      let mode='read',input;
      const query={
        select(){return query},order(){return query},limit(){return query},
        eq(key,value){filters.push(row=>row[key]===value);return query},
        lt(key,value){filters.push(row=>row[key]<value);return query},
        gte(key,value){filters.push(row=>row[key]>=value);return query},
        delete(){mode='delete';return query},
        insert(row){mode='insert';input=row;return query},
        then(resolve){
          if(window.failOnce){window.failOnce=false;resolve({error:{message:'do not expose'}});return}
          const data=rows.filter(row=>filters.every(filter=>filter(row)));
          if(mode==='insert')rows.push({id:9,...input});
          if(mode==='delete')tables[table]=rows.filter(row=>!data.includes(row));
          resolve({data});
        }
      };
      return query;
    }};
    document.getElementById('gate').hidden=true;
    document.documentElement.classList.remove('auth-open');
    appReady();
    await loadEvents();
    await loadHelp();
    openSection('events');
  });
  const click=selector=>page.locator(selector).click();
  const status=async selector=>page.locator(selector).innerText();
  const fit=async section=>{
    for(const width of [320,390,800,1024,1366]){
      await page.setViewportSize({width,height:844});
      await page.emulateMedia({colorScheme:width%3===0?'dark':'light'});
      assert(await page.locator('#'+section).evaluate(node=>node.scrollWidth<=node.clientWidth+1),section+' overflow at '+width);
    }
    await page.setViewportSize({width:390,height:844});
  };
  assert.deepEqual(await page.locator('#evList h3').allTextContents().then(a=>a.map(s=>s.slice(0,7))),['Сегодня','Прогулк']);
  assert.equal(await page.locator('#evList img').count(),0);
  assert.equal(await page.locator('[data-ev]').count(),1);
  await fit('events');
  const [download]=await Promise.all([page.waitForEvent('download'),click('[data-calendar="2"]')]);
  const ics=await fs.readFile(await download.path(),'utf8');
  assert.match(ics,/DTSTART;VALUE=DATE:20960229\r\nDTEND;VALUE=DATE:20960301/);
  assert(ics.includes('LOCATION:Парк\\; у входа\\, 4\\\\7'));
  assert(!ics.includes('@example.invalid'));
  assert(!ics.includes('\nATTENDEE:'));
  assert(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
  assert(ics.replace(/\r\n /g,'').includes('Прогулка 🌳'.repeat(10)));
  await click('#events [value="past"]');
  assert.equal(await status('#evList h3'),'Прошлое');
  assert.equal(await page.locator('[data-calendar]').count(),0);
  await page.fill('#evT','Встреча');
  await page.fill('#evD','2095-06-02');
  await page.evaluate(()=>window.failOnce=true);
  await click('#evForm button');
  assert.equal(await page.inputValue('#evT'),'Встреча');
  assert.match(await status('#events .plans-note'),/Не удалось/);
  await click('#evForm button');
  assert.match(await status('#evList'),/Встреча/);
  page.once('dialog',dialog=>dialog.dismiss());
  await click('[data-ev="9"]');
  assert.equal(await page.locator('[data-ev="9"]').count(),1);
  page.once('dialog',dialog=>dialog.accept());
  await click('[data-ev="9"]');
  assert.equal(await page.locator('[data-ev="9"]').count(),0);
  await page.evaluate(()=>openSection('help'));
  await fit('help');
  assert.equal(await page.locator('#hpList h3').first().innerText(),'Привезти стол');
  assert(!((await status('#hpList')).includes('@example.invalid')));
  await click('#help [value="own"]');
  assert.match(await status('#hpList'),/Диана/);
  await click('#help [value="urgent"]');
  await click('[data-hp="2"]');
  await click('#help [value="joined"]');
  assert.match(await status('#hpList'),/Отозвать отклик/);
  await click('[data-hp="2"]');
  assert.equal(await page.locator('#hpList h3').count(),0);
  await page.fill('#hpT','Забрать ключи');
  await click('#hpForm button');
  assert.match(await status('#hpList'),/Забрать ключи/);
  assert.deepEqual(errors,[]);
  console.log('PASS meetings, archive, ICS, retry, confirmation, help filters, responses and mobile widths');
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
