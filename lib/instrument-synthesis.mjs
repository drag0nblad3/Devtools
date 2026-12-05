// Original additive instrument rendering with per-note ADSR, stereo pan
// and sample/operation budgets. Returns interleaved float PCM.
export function synthesizeInstruments({voices,sampleRate=24000,maxFrames=4000000,maxOps=40000000}){
 const q=Number.isSafeInteger,n=x=>Number.isFinite(x)&&x>=0,u=x=>n(x)&&x<=1;
 if(!Array.isArray(voices)||voices.length>128||!q(sampleRate)||sampleRate<8000||sampleRate>48000||!q(maxFrames)||maxFrames<0||maxFrames>8000000||!q(maxOps)||maxOps<0)throw Error("invalid instruments");
 const events=[];let frames=0,ops=0;
 for(const v of voices){if(!v||!u(v.gain)||!Number.isFinite(v.pan)||Math.abs(v.pan)>1||!Array.isArray(v.harmonics)||!v.harmonics.length||v.harmonics.length>16||!v.harmonics.every(u)||!v.harmonics.some(x=>x>0)||!v.envelope||![v.envelope.attack,v.envelope.decay,v.envelope.release].every(n)||!u(v.envelope.sustain)||!Array.isArray(v.notes)||v.notes.length>10000)throw Error("invalid voice");
  const e=v.envelope,total=v.harmonics.reduce((s,x)=>s+x,0);
  for(const note of v.notes){if(!note||!n(note.start)||!n(note.duration)||note.duration<=0||!q(note.pitch)||note.pitch<0||note.pitch>127||!u(note.velocity))throw Error("invalid note");const start=Math.round(note.start*sampleRate),length=Math.max(1,Math.round(note.duration*sampleRate)),release=Math.round(e.release*sampleRate),finish=start+length+release;
   if(!q(finish)||finish>maxFrames)return {status:"budget",samples:null,frames:0,ops};const frequency=440*2**((note.pitch-69)/12),partials=v.harmonics.flatMap((a,i)=>a&&frequency*(i+1)<sampleRate/2?[{hz:frequency*(i+1),gain:a/total}]:[]);frames=Math.max(frames,finish);if(!partials.length)continue;
   const count=(length+release)*(partials.length+1);if(!q(ops+count)||ops+count>maxOps)return {status:"budget",samples:null,frames:0,ops};ops+=count;events.push({start,length,release,partials,e,gain:v.gain*note.velocity,left:Math.sqrt((1-v.pan)/2),right:Math.sqrt((1+v.pan)/2)})
  }
 }
 const mix=new Float64Array(frames*2);
 for(const a of events){const e=a.e,held=t=>e.attack>0&&t<e.attack?t/e.attack:e.decay>0&&t<e.attack+e.decay?1-(1-e.sustain)*(t-e.attack)/e.decay:e.sustain,peak=held(a.length/sampleRate);
  for(let i=0;i<a.length+a.release;i++){const env=i<a.length?held(i/sampleRate):peak*(1-(i-a.length)/a.release);let x=0;for(const p of a.partials)x+=Math.sin(2*Math.PI*p.hz*i/sampleRate)*p.gain;x*=env*a.gain;mix[(a.start+i)*2]+=x*a.left;mix[(a.start+i)*2+1]+=x*a.right}
 }
 let peak=0;for(const x of mix)peak=Math.max(peak,Math.abs(x));const masterGain=peak>.95?.95/peak:1;return {status:"complete",samples:Float32Array.from(mix,x=>x*masterGain),frames,channels:2,sampleRate,peak:peak*masterGain,masterGain,ops};
}
