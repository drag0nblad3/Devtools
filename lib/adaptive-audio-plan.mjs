// Produce layer mix targets and beat/bar-aligned transition intentions.
// Playback, music, samples, DSP and audio-thread scheduling are external.
export function planAdaptiveAudio({layers,intensity,tick,beatTicks,beatsPerBar=4}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0,u=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(layers)||layers.length>10000||!u(intensity)||!q(tick)||!q(beatTicks)||!beatTicks||!q(beatsPerBar)||!beatsPerBar||!q(beatTicks*beatsPerBar))throw Error("invalid audio plan");
 const ids=new Set(),bar=beatTicks*beatsPerBar,next=Math.ceil(tick/bar)*bar;if(!q(next))throw Error("audio tick overflow");
 return layers.map(l=>{if(!l||!t(l.id)||ids.has(l.id)||!u(l.low)||!u(l.high)||l.low>l.high||!u(l.gain)||!u(l.current)||!q(l.fadeTicks))throw Error("invalid layer");ids.add(l.id);const fraction=l.high===l.low?Number(intensity>=l.low):Math.max(0,Math.min(1,(intensity-l.low)/(l.high-l.low))),target=l.gain*fraction;if(!q(next+l.fadeTicks))throw Error("audio tick overflow");return {id:l.id,from:l.current,target,start:next,end:next+l.fadeTicks}});
}
