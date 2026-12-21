// A quiet, local Web Audio scene. No network requests, recordings or autoplay.
// All animal calls are short, procedural and intentionally distant.
function createCourtyardSound(context){
 const random=(a,b)=>a+Math.random()*(b-a);
 let scene=null,windBuffer=null;
 function noise(){
   if(windBuffer)return windBuffer;
   const rate=context.sampleRate,buffer=context.createBuffer(1,rate*6,rate),data=buffer.getChannelData(0);
   let smooth=0;
   for(let i=0;i<data.length;i++){smooth=.96*smooth+.04*(Math.random()*2-1);data[i]=smooth*.9+(Math.random()*2-1)*.025}
   // Blend both ends at a very low level for an inaudible loop seam.
   const fade=Math.floor(rate*.025);
   for(let i=0;i<fade;i++){data[i]*=i/fade;data[data.length-1-i]*=i/fade}
   windBuffer=buffer;return buffer;
 }
 function gain(value){const g=context.createGain();g.gain.value=value;return g}
 function filter(type,frequency,q=.7){const f=context.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=q;return f}
 function tone(s,t,duration,points,volume,type='sine'){
   const o=context.createOscillator(),a=gain(0),f=filter('lowpass',1800);
   o.type=type;
   for(const [offset,hz] of points){if(!offset)o.frequency.setValueAtTime(hz,t);else o.frequency.linearRampToValueAtTime(hz,t+offset)}
   a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(volume,t+Math.min(.035,duration/4));a.gain.exponentialRampToValueAtTime(.0001,t+duration-.025);a.gain.linearRampToValueAtTime(0,t+duration);
   o.connect(f);f.connect(a);a.connect(s.bus);o.start(t);o.stop(t+duration+.01);
 }
 function bark(s,t){
   // Muffled double bark: pitch drop plus broad, filtered breath.
   for(const offset of [0,.28]){
     const at=t+offset,duration=.19,n=context.createBufferSource(),bp=filter('bandpass',380,1.05),a=gain(0);
     n.buffer=noise();a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(.075,at+.025);a.gain.exponentialRampToValueAtTime(.0001,at+duration);
     n.connect(bp);bp.connect(a);a.connect(s.bus);n.start(at,random(0,4));n.stop(at+duration);
     tone(s,at,.16,[[0,190],[.05,142],[.15,105]],.022,'triangle');
   }
 }
 function call(s){
   if(scene!==s)return;
   const t=context.currentTime+.05,kind=Math.random();
   if(kind<.55){
     // A sparrow's brief pair of curved calls, well behind the foreground.
     const count=Math.random()<.6?2:3;
     for(let i=0;i<count;i++)tone(s,t+i*.17,.12,[[0,1300],[.045,2050],[.105,1470]],.012);
   }else if(kind<.88)bark(s,t);
   else{
     // One distant cat call; a bent pitch with a softer second harmonic.
     tone(s,t,.55,[[0,410],[.15,620],[.35,535],[.52,310]],.014,'triangle');
     tone(s,t,.55,[[0,820],[.15,1240],[.35,1070],[.52,620]],.003);
   }
   schedule(s);
 }
 function schedule(s,first=false){s.timer=setTimeout(()=>call(s),random(first?12:22,first?28:65)*1000)}
 function start(){
   if(scene)return;
   const bus=gain(0),source=context.createBufferSource(),high=filter('highpass',48),low=filter('lowpass',430),wind=gain(.22),lfo=context.createOscillator(),depth=gain(.06);
   source.buffer=noise();source.loop=true;lfo.frequency.value=.11;
   source.connect(high);high.connect(low);low.connect(wind);wind.connect(bus);lfo.connect(depth);depth.connect(wind.gain);bus.connect(context.destination);
   const now=context.currentTime;bus.gain.setValueAtTime(0,now);bus.gain.linearRampToValueAtTime(.32,now+.8);
   source.start(now,random(0,5));lfo.start(now);
   scene={bus,source,lfo,timer:null};schedule(scene,true);
 }
 function stop(){
   if(!scene)return;
   const s=scene;scene=null;clearTimeout(s.timer);
   const now=context.currentTime;
   // Cancel both the wind and any already scheduled animal call through
   // the per-scene bus. A quick on/off cannot revive an old sound.
   s.bus.gain.cancelScheduledValues(now);s.bus.gain.setTargetAtTime(0,now,.035);
   s.source.stop(now+.16);s.lfo.stop(now+.16);
   s.source.onended=()=>s.bus.disconnect();
 }
 return {setActive(active){if(active)start();else stop()},get active(){return !!scene}};
}
