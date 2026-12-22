const assert=require('node:assert/strict');

module.exports=async page=>{
 await page.setViewportSize({width:320,height:640});
 await page.click('#quickRoom');
 await page.fill('.searchLine input','копилка');
 await page.keyboard.press('Enter');
 await page.waitForSelector('#fund:not([hidden])');
 assert.equal(await page.textContent('.fundRing span'),'5%');
 await page.click('#sectionWindowClose');
 await page.click('#tourStart');
 await page.waitForTimeout(1400);
 assert.equal(await page.locator('.walkFocus').count(),0,'no automatic movement with reduce');
 await page.keyboard.press('ArrowUp');
 assert.equal(await page.getAttribute('.walkFocus','data-apt'),'1');
 await page.keyboard.press('Escape');
 await page.waitForSelector('#floorWalk',{state:'hidden'});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.click('#tourStart');
 await page.waitForSelector('.walkFocus[data-apt="1"]');
 await page.waitForFunction(()=>document.querySelector('.tower').getBoundingClientRect().width>1000);
 await page.click('.walkControls button:nth-child(2)');
 assert.equal(await page.innerText('.walkControls button:nth-child(2)'),'Продолжить');
 await page.setViewportSize({width:1280,height:800});
 for(const n of [1,3,6,7,9,12,13,15,16,17,18]){
  await page.click('.walkSteps [aria-label^="Квартира '+n+' ·"]');
  await page.waitForSelector('.walkFocus[data-apt="'+n+'"] .walkFx');
  await page.waitForTimeout(1450);
  const visible=await page.evaluate(()=>{
   const {left,right,top,bottom}=document.querySelector('.walkFocus').getBoundingClientRect();
   return left>=0&&right<=innerWidth&&top>0&&bottom<document.querySelector('.walkBox').getBoundingClientRect().top;
  });
  assert(visible,'camera for apartment '+n);
  if(process.env.CAPTURE)await page.screenshot({path:'../review/scene'+n+'.png'});
 }
 await page.click('.walkTop button');
 await page.waitForFunction(()=>!document.querySelector('.touring,.walkFx'));
 assert.equal(await page.evaluate(()=>document.querySelector('.tower').style.transform),'');
 await page.keyboard.press('Control+k');await page.fill('.searchLine input','галерея');
 await page.keyboard.press('Enter');await page.waitForSelector('#gallery:not([hidden])');
 await page.click('.railLink[data-room="events"]');
 assert.equal(await page.getAttribute('#sectionWindowBody','data-open-section'),'events');
 await page.click('#sectionWindowClose');
 console.log('PASS launcher, fund, reduced motion, Anime.js camera, 11 apartments, desktop rail, exit');
};
