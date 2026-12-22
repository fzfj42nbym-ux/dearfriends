const assert=require('node:assert/strict');
module.exports=async function testActivity(page){
 const click=s=>page.locator(s).first().click();
 await page.evaluate(()=>{
  const now=Date.now(),a=tables.members[0].email,b=tables.members[1].email;
  const old=SB.from,marks=window.testMarks=[],notifications=window.testInbox=[];
  tables.chat=Array.from({length:18},(_,i)=>({id:i+1,name:'Диана',author_email:b,text:'Встречаемся у дома '+(i+1),ts:now-18000+i*1000}));
  notifications.push({id:1,scope:'all',kind:'message',actor:b,target:18,created_at:now,seen:false},
    {id:2,scope:'events',kind:'events',actor:b,target:2,created_at:now,seen:false});
  let id=30;
  SB.from=table=>{
   if(!['message_marks','club_inbox'].includes(table))return old(table);
   const rows=table==='message_marks'?marks:notifications;
   let match=()=>true,act='select',change;
   const q={
    select(){return q},order(){return q},limit(){return q},
    eq(k,v){const prev=match;match=r=>prev(r)&&r[k]===v;return q},
    in(k,v){const prev=match;match=r=>prev(r)&&v.includes(r[k]);return q},
    update(row){act='update';change=row;return q},
    delete(){act='delete';return q},
    insert(row){act='insert';change=[row];return q},
    upsert(batch){act='insert';change=batch;return q},
    then(resolve){
     const filtered=rows.filter(match);
     if(act==='update')filtered.forEach(r=>Object.assign(r,change));
     if(act==='delete')filtered.forEach(r=>rows.splice(rows.indexOf(r),1));
     if(act==='insert')for(const r of change)rows.push({...r,id:++id,actor:a,created_at:Date.now()});
     resolve({data:filtered,count:filtered.length});
    }
   };return q;
  };
  clubActivity.queueInbox();
 });
 await page.waitForSelector('#pushBell[data-count="2"]');
 await click('#pushBell');await page.waitForSelector('.notice.fresh');
 assert.equal(await page.locator('.notice').count(),2);
 if(process.env.CAPTURE)await page.screenshot({path:'../review/inbox.png'});
 await page.selectOption('#clubInbox select','chat');await page.waitForFunction(()=>document.querySelectorAll('.notice').length===1);
 await click('[data-notice="1"]');await page.waitForSelector('.mm.located');
 await page.waitForFunction(()=>testMarks.some(r=>r.kind==='seen'&&r.target===18));
 assert.equal(await page.evaluate(()=>testMarks.some(r=>r.target===1)),false);
 const last='[data-message-id="18"] ';
 await click(last+'[data-pin]');await page.waitForSelector('#pinBar:not([hidden])');
 await click(last+'[data-answer]');
 await page.fill('#msgrT','Да, буду в семь');await click('#msgrSend');
 await page.waitForSelector('.quoted');assert.equal(await page.evaluate(()=>tables.chat.at(-1).reply_id),18);
 await page.evaluate(()=>{
  testMarks.push({kind:'seen',actor:tables.members[1].email,target:tables.chat.at(-1).id,scope:'all',created_at:Date.now()});
  clubActivity.queueMarks();
 });
 await page.waitForSelector('[data-readers].seen');
 await click('[data-readers].seen');assert.match(await page.innerText('#messageDetail'),/Диана/);
 await page.keyboard.press('Escape');
 await click('.quoted');await page.waitForSelector(last.trim()+'.located');
 await click(last+'[data-answer]');await page.waitForSelector('#replyBar:not([hidden])');
 if(process.env.CAPTURE)await page.screenshot({path:'../review/reply.png'});
 await click('#replyBar button');await click('[data-pins]');await click('[data-unpin]');
 await page.waitForSelector('#pinBar',{state:'hidden'});
 await click('#sectionWindowClose');await click('#pushBell');
 await page.selectOption('#clubInbox select','unread');await page.waitForSelector('[data-notice="2"]');
 await click('[data-all]');await page.waitForFunction(()=>testInbox.every(r=>r.seen));
 await page.waitForSelector('#pushBell:not([data-count])');
 await page.keyboard.press('Escape');
 console.log('PASS inbox, unread badge, filtered feed, visibility-based reads, quote, pin, unpin, cancel, reader details');
};
