// Single sample clock, phase-aligned looping PCM, deterministic blocks.
export function createSampleCueMixer({cues,initial,sampleRate,peak=1,maxBlock=8192}){
 const u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(cues)||!cues.length||cues.length>32||!u(sampleRate)||sampleRate<8000||sampleRate>48000||!Number.isFinite(peak)||peak<=0||peak>1||!u(maxBlock)||maxBlock<1||maxBlock>65536)throw Error("invalid cue mixer");
 const bank=new Map();let total=0;
 for(const c of cues){if(typeof c?.id!=="string"||!c.id||bank.has(c.id)||!(c.samples instanceof Float32Array)||!c.samples.length||c.samples.length>sampleRate*120)throw Error("invalid cue");total+=c.samples.length;if(total>sampleRate*240||c.samples.some(x=>!Number.isFinite(x)||Math.abs(x)>1))throw Error("invalid PCM");bank.set(c.id,c.samples.slice())}
 if(!bank.has(initial))throw Error("unknown initial cue");
 let cursor=0,current=initial,pending=null,clipped=0;
 const at=(id,frame)=>{const p=bank.get(id);return p[frame%p.length]};
 return {
  schedule({cue,frame,fadeFrames}){if(!bank.has(cue)||!u(frame)||!u(fadeFrames)||!u(frame+fadeFrames)||fadeFrames>sampleRate*60)return {status:"invalid"};if(frame<cursor)return {status:"late",cursor};if(pending!==null)return {status:"busy"};if(cue===current)return {status:"unchanged"};pending={cue,frame,fadeFrames};return {status:"scheduled",frame}},
  render(count){if(!u(count)||count>maxBlock||!u(cursor+count))throw Error("invalid block");const samples=new Float32Array(count),start=cursor;
   for(let i=0;i<count;i++,cursor++){
    if(pending&&cursor>=pending.frame+pending.fadeFrames){current=pending.cue;pending=null}
    let value=at(current,cursor);
    if(pending&&cursor>=pending.frame){const p=(cursor-pending.frame)/pending.fadeFrames;value=value*Math.cos(p*Math.PI/2)+at(pending.cue,cursor)*Math.sin(p*Math.PI/2)}
    if(Math.abs(value)>peak){clipped++;value=Math.max(-peak,Math.min(peak,value))}samples[i]=value;
   }
   return {start,end:cursor,samples};
  },
  view(){return {cursor,current,pending:pending?{...pending}:null,clipped}}
 };
}
