// Original deterministic short effects: swept tone + filtered noise,
// attack/release envelope, per-variant variation, mono float PCM.
export function synthesizeSoundVariants({seed=1,count=4,sampleRate=24000,duration=.25,startHz=180,endHz=60,noiseMix=.5,variation=.15,maxSamples=2000000}){
 const q=Number.isSafeInteger,u=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!q(seed)||!q(count)||count<1||count>1000||!q(sampleRate)||sampleRate<8000||sampleRate>48000||!Number.isFinite(duration)||duration<=0||duration>10||![startHz,endHz].every(x=>Number.isFinite(x)&&x>0&&x<sampleRate/2)||!u(noiseMix)||!u(variation)||variation>.5||!q(maxSamples)||maxSamples<0)throw Error("invalid effect");
 const frames=Math.max(2,Math.round(sampleRate*duration));if(frames*count>maxSamples)return {status:"budget",variants:[],samples:0};const variants=[];
 for(let i=0;i<count;i++){let rng=(seed^Math.imul(i+1,2654435761))>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};const rate=1+(random()*2-1)*variation,f0=Math.min(sampleRate*.49,startHz*rate),f1=Math.min(sampleRate*.49,endHz*rate),data=new Float32Array(frames);let phase=0,noise=0;
  for(let j=0;j<frames;j++){const t=j/(frames-1),f=f0+(f1-f0)*t;phase+=2*Math.PI*f/sampleRate;noise=.65*noise+.35*(random()*2-1);const envelope=Math.min(1,t*30)*(1-t)**2;data[j]=.9*envelope*((1-noiseMix)*Math.sin(phase)+noiseMix*noise)}
  variants.push({id:"variant-"+i,sampleRate,samples:data});
 }
 return {status:"complete",variants,samples:frames*count};
}
