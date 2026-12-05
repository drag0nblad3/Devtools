// See docs/advanced-game-systems-stage6.md.
export function renderNoteTimeline({notes,ticksPerBeat,bpm,instruments,sampleRate=24000,peak=.85,maxSeconds=60,maxSampleWork=20000000,synthesize}){
 const u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(notes)||!notes.length||notes.length>10000||!u(ticksPerBeat)||ticksPerBeat<1||!Number.isFinite(bpm)||bpm<20||bpm>400||!instruments||typeof instruments!=="object"||Array.isArray(instruments)||!u(sampleRate)||sampleRate<8000||sampleRate>48000||!Number.isFinite(peak)||peak<=0||peak>1||!Number.isFinite(maxSeconds)||maxSeconds<.02||maxSeconds>120||!u(maxSampleWork)||typeof synthesize!=="function")throw Error("invalid score");
 const seconds=60/bpm/ticksPerBeat,rows=[];let frames=0,work=0;
 for(const n of notes){
  if(typeof n?.layer!=="string"||!Object.hasOwn(instruments,n.layer)||!u(n.tick)||!u(n.duration)||n.duration===0||!u(n.tick+n.duration)||!u(n.pitch)||n.pitch>127||!Number.isFinite(n.velocity)||n.velocity<0||n.velocity>1)throw Error("invalid note");
  const i=instruments[n.layer];if(!i||!["sine","triangle","square","saw"].includes(i.wave)||!Number.isFinite(i.gain)||i.gain<0||i.gain>1||![i.attack,i.release].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||i.attack+i.release>1)throw Error("invalid instrument");
  const start=Math.round(n.tick*seconds*sampleRate),end=Math.round((n.tick+n.duration)*seconds*sampleRate),count=end-start;
  const frequency=440*2**((n.pitch-69)/12);
  if(!u(start)||!u(end)||end>Math.round(maxSeconds*sampleRate)||count<Math.ceil(.002*sampleRate)||count>10*sampleRate||frequency>=sampleRate*.48)return {status:"note_range",samples:null};
  const renderFrames=Math.max(Math.ceil(.02*sampleRate),count);
  if(renderFrames>maxSampleWork-work)return {status:"budget",samples:null};work+=renderFrames;frames=Math.max(frames,end);
  const duration=count/sampleRate;rows.push({start,count,renderFrames,layer:{wave:i.wave,start:0,duration,gain:i.gain*n.velocity,frequency,attack:duration*i.attack,release:duration*i.release}});
 }
 const mix=new Float64Array(frames);
 for(const r of rows){
  const rendered=synthesize({sampleRate,duration:r.renderFrames/sampleRate,peak:1,layers:[r.layer]});
  if(!(rendered?.samples instanceof Float32Array)||rendered.samples.length!==r.renderFrames)throw Error("invalid synth receipt");
  for(let j=0;j<r.count;j++){const v=rendered.samples[j];if(!Number.isFinite(v)||Math.abs(v)>1.000001)throw Error("invalid synth sample");mix[r.start+j]+=v}
 }
 let before=0;for(const v of mix)before=Math.max(before,Math.abs(v));
 const scale=before>peak?peak/before:1,samples=new Float32Array(frames);let actual=0;
 for(let j=0;j<frames;j++){samples[j]=mix[j]*scale;actual=Math.max(actual,Math.abs(samples[j]))}
 return {status:"complete",samples,sampleRate,frames,work,peak:actual,gainReduction:scale};
}
