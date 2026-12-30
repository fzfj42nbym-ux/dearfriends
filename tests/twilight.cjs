const assert=require('node:assert/strict');

module.exports=async page=>{
 await page.setViewportSize({width:320,height:640});
 await page.click('#quickRoom');
 await page.fill('.searchLine input','копилка');
 await page.keyboard.press('Enter');
 await page.waitForSelector('#fund:not([hidden])');
 assert.equal(await page.textContent('.fundRing span'),'5%');
 await page.click('#sectionWindowClose');
 // The camera must never scroll the foundation independently of the yard.
 await page.click('#desktopHouse');
 await page.click('.enter');
 const offsets=await page.evaluate(()=>{
  const well=document.querySelector('.well');
  const get=()=>['.tower','.districtMotion','.courtyardScene'].map(selector=>document.querySelector(selector).getBoundingClientRect().top);
  const scene=document.querySelector('.courtyardScene');
  const atBottom=get();well.scrollTop=0;
  return {atBottom,atTop:get(),nested:scene.contains(document.querySelector('.districtMotion'))&&scene.contains(document.querySelector('.yardSide'))};
 });
 assert(offsets.nested);
 assert(offsets.atBottom[0]<offsets.atTop[0]);
 assert.equal(offsets.atTop[0]-offsets.atBottom[0],offsets.atTop[2]-offsets.atBottom[2]);
 assert.equal(offsets.atTop[1]-offsets.atBottom[1],offsets.atTop[2]-offsets.atBottom[2]);
 await page.click('#mainNav .logo');
 await page.click('#desktopWalk');
 await page.waitForTimeout(1400);
 assert.equal(await page.locator('.walkFocus').count(),0,'no automatic movement with reduce');
 await page.keyboard.press('ArrowUp');
 assert.equal(await page.getAttribute('.walkFocus','data-apt'),'1');
 await page.keyboard.press('Escape');
 await page.waitForSelector('#floorWalk',{state:'hidden'});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.click('#desktopWalk');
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
 const cast=await page.evaluate(async()=>{
  await evening.atlas.decode();
  const moved=[];
  for(const [number,actors] of Object.entries(evening.cast)){
   const flat=document.querySelector('[data-apt="'+number+'"]');
   window.paintTourRoom(flat,true);
   const target=document.createElement('canvas'),render=evening.mount(+number,flat.querySelector('canvas'),target);
   const ctx=target.getContext('2d',{willReadFrequently:true});
   const sample=id=>{
    const [x,y,w,h]=characterHitboxes[tenants.indexOf(id)];
    return ctx.getImageData(x*target.width/100,y*target.height/100,w*target.width/100,h*target.height/200).data;
   };
   render(0);
   const initial=actors.map(sample);
   render(1.82);
   actors.forEach((id,i)=>{
    const after=sample(id);
    if(initial[i].reduce((n,v,k)=>n+(Math.abs(after[k]-v)>20),0)>200)moved.push(id);
   });
   window.paintTourRoom(flat,false);
  }
  return {all:tenants.slice().sort(),moving:moved.sort(),updated:['misha','vova'].every(id=>characterPortrait(id).includes('era-evening')&&CHARS[id]().includes('era-evening'))};
 });
 assert.deepEqual(cast.moving,cast.all);assert.equal(cast.moving.length,17);assert(cast.updated);
 await page.keyboard.press('End');
 await page.waitForSelector('.walkPhoto:not([hidden])');
 assert(await page.locator('.walkPhoto img').evaluateAll(async images=>{
  await Promise.all(images.map(i=>i.decode()));
  return images.length===2&&images.every(i=>i.naturalWidth===1536&&i.naturalHeight===1024);
 }));
 assert.equal(await page.getAttribute('.walkPhoto','href'),'assets/pixel/july-06.webp');
 await page.click('.walkControls button:nth-child(2)');
 assert.equal(await page.innerText('.walkBox strong'),'Обычный вечер в нашем доме');
 await page.click('.walkTop button');
 await page.waitForFunction(()=>!document.querySelector('.touring,.walkFx'));
 assert.equal(await page.evaluate(()=>document.querySelector('.courtyardScene').style.transform),'');
 await page.keyboard.press('Control+k');await page.fill('.searchLine input','галерея');
 await page.keyboard.press('Enter');await page.waitForSelector('#gallery:not([hidden])');
 await page.keyboard.press('Control+k');await page.fill('.searchLine input','события');
 await page.keyboard.press('Enter');
 assert.equal(await page.getAttribute('#sectionWindowBody','data-open-section'),'events');
 assert.equal(await page.locator('.districtCard').count(),0,'no duplicate section banners');
 await page.click('#sectionWindowClose');
 console.log('PASS launcher, fund, reduced motion, Anime.js camera, 11 apartments, desktop shortcuts, exit');
};
