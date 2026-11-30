// Original monophonic note rendering to PCM16 WAV bytes. Explicit sample
// rate/tempo and bounded duration; no external samples or music libraries.
export function synthesizeNotePlan({notes,stepsPerBeat=4,bpm=120,sampleRate=24000,maxSamples=4000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(notes)||notes.length>10000||!q(stepsPerBeat)||!stepsPerBeat||stepsPerBeat>32||!Number.isFinite(bpm)||bpm<20||bpm>400||!q(sampleRate)||sampleRate<8000||sampleRate>48000||!q(maxSamples)||maxSamples>16000000)throw Error("invalid note synthesis");
 let end=0;const stepSamples=sampleRate*60/bpm/stepsPerBeat;
 for(const n of notes){if(!n||!q(n.start)||!q(n.duration)||!n.duration||n.start<end||!q(n.start+n.duration)||!q(n.pitch)||n.pitch>127||!q(n.velocity)||n.velocity>127)throw Error("invalid monophonic note");end=n.start+n.duration}
 const count=Math.ceil(end*stepSamples);if(!q(count)||count>maxSamples)return {status:"budget",samples:0,wav:null};
 const wav=new Uint8Array(44+count*2),v=new DataView(wav.buffer);
 const tag=(i,s)=>{for(let j=0;j<s.length;j++)wav[i+j]=s.charCodeAt(j)};
 tag(0,"RIFF");v.setUint32(4,wav.length-8,true);tag(8,"WAVE");tag(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sampleRate,true);v.setUint32(28,sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,"data");v.setUint32(40,count*2,true);
 for(const n of notes){const start=Math.round(n.start*stepSamples),finish=Math.round((n.start+n.duration)*stepSamples),length=finish-start,frequency=440*2**((n.pitch-69)/12),ramp=Math.min(Math.floor(length/2),Math.max(1,Math.round(.008*sampleRate)));
  if(frequency>=sampleRate/2)continue;
  for(let i=0;i<length;i++){const env=ramp?Math.min(1,i/ramp,(length-1-i)/ramp):0,phase=2*Math.PI*frequency*i/sampleRate,x=Math.sin(phase)*env*n.velocity/127*.65;v.setInt16(44+(start+i)*2,Math.round(x*32767),true)}
 }
 return {status:"complete",samples:count,sampleRate,wav};
}
