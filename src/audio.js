// Tiny synthesized sound effects; no asset files.
export class Sound{
 constructor(){this.muted=false;this.ctx=null}
 unlock(){try{this.ctx||=new (window.AudioContext||window.webkitAudioContext)();this.ctx.resume()}catch{this.ctx=null}}
 tone(freq,end,dur,type,gain,delay=0){
  const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur);
 }
 play(events){
  if(!this.ctx||this.muted)return;
  for(const e of new Set(events)){
   if(e==='fire')this.tone(220,60,.12,'square',.08);
   else if(e==='bounce')this.tone(900,600,.05,'triangle',.07);
   else if(e==='mine')this.tone(400,500,.08,'sine',.1);
   else if(e==='boom'){this.tone(120,30,.4,'sawtooth',.16);this.tone(70,25,.5,'square',.1)}
   else if(e==='life'){[523,659,784].forEach((f,i)=>this.tone(f,f,.15,'triangle',.1,i*.12))}
  }
 }
}
