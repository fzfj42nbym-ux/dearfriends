const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage();
  await page.addScriptTag({path:path.resolve(__dirname,'../courtyard-audio.js')});
  const result=await page.evaluate(async()=>{
    const originalTimeout=window.setTimeout,originalClear=window.clearTimeout,originalRandom=Math.random;
    const runs=[];
    try{
      for(const choice of [.2,.7,.95]){
        let callback,scheduled=0;
        window.setTimeout=(fn,delay)=>{callback=fn;scheduled=delay;return 1};window.clearTimeout=()=>{};
        const context=new OfflineAudioContext(1,48000*3,48000),world=createCourtyardSound(context);
        const initial=world.active;
        world.setActive(true);const firstDelay=scheduled;
        const suspended=context.suspend(1);
        const rendering=context.startRendering();
        await suspended;
        Math.random=()=>choice;callback();Math.random=originalRandom;
        const nextDelay=scheduled;
        await context.resume();
        const audio=await rendering,data=audio.getChannelData(0);
        let sum=0,peak=0;for(let i=48000;i<data.length;i++){sum+=data[i]*data[i];peak=Math.max(peak,Math.abs(data[i]))}
        runs.push({initial,active:world.active,firstDelay,nextDelay,rms:Math.sqrt(sum/(data.length-48000)),peak});
      }
    }finally{window.setTimeout=originalTimeout;window.clearTimeout=originalClear;Math.random=originalRandom}
    return runs;
  });
  for(const r of result){
    assert.equal(r.initial,false);assert.equal(r.active,true);
    assert(r.firstDelay>=12000&&r.firstDelay<=28000);
    assert(r.nextDelay>=22000&&r.nextDelay<=65000);
    assert(r.rms>.0003&&r.rms<.025,'quiet but audible wind/call: '+r.rms);
    assert(r.peak<.15,'no clipping or loud transient: '+r.peak);
  }
  console.log('PASS rendered bird, dog and cat branches with low levels',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exit(1)});
