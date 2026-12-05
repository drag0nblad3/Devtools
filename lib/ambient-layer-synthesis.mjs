// Original bounded cyclic ambient layers with deterministic filtered noise
// and integer-cycle tones. Returns interleaved stereo float PCM.
export function synthesizeAmbientLayers({layers,seed=1,sampleRate=24000,seconds=4,maxSamples=4000000,maxOps=40000000}){
 const q=Number.isSafeInteger,u=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(layers)||layers.length>64||!q(seed)||!q(sampleRate)||sampleRate<8000||sampleRate>48000||!Number.isFinite(seconds)||seconds<=0||seconds>120||!q(maxSamples)||maxSamples<0||!q(maxOps)||maxOps<0)throw Error("invalid ambience");
 const frames=Math.max(2,Math.round(seconds*sampleRate));if(frames*2>maxSamples||frames*layers.length*2>maxOps)return {status:"budget",samples:null,frames:0};const out=new Float32Array(frames*2);let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 for(const l of layers){if(!l||!u(l.gain)||!u(l.noiseMix)||!u(l.smoothing)||l.smoothing>=1||!Number.isFinite(l.pan)||Math.abs(l.pan)>1||!q(l.cycles)||l.cycles<0||l.cycles>=frames/2||!q(l.modulationCycles??0)||(l.modulationCycles??0)<0||(l.modulationCycles??0)>=frames/2)throw Error("invalid ambient layer");
  const noise=new Float32Array(frames);let value=0;for(let i=0;i<frames;i++){value=l.smoothing*value+(1-l.smoothing)*(random()*2-1);noise[i]=value}
  // Correct the initial filter transient using the cyclic steady state.
  let correction=value/(1-Math.pow(l.smoothing,frames));const left=Math.sqrt((1-l.pan)/2),right=Math.sqrt((1+l.pan)/2),phase=random()*2*Math.PI;
  for(let i=0;i<frames;i++){correction*=l.smoothing;const n=noise[i]+correction,tone=Math.sin(2*Math.PI*l.cycles*i/frames+phase),mod=.75+.25*Math.cos(2*Math.PI*(l.modulationCycles??0)*i/frames),x=l.gain*mod*((1-l.noiseMix)*tone+l.noiseMix*n);out[i*2]+=x*left;out[i*2+1]+=x*right}
 }
 let peak=0;for(const x of out)peak=Math.max(peak,Math.abs(x));const gain=peak>.95?.95/peak:1;if(gain<1)for(let i=0;i<out.length;i++)out[i]*=gain;return {status:"complete",samples:out,frames,channels:2,sampleRate,peak:peak*gain};
}
