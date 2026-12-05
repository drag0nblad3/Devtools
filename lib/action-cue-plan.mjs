// Compile an already committed action receipt into a bounded presentation
// timeline. Parallel channels, explicit time anchors and deterministic ties.
// No game rule callbacks; no damage, target selection, or hidden information.
const tag=v=>typeof v==="string"&&v.length>0&&v.length<=160,qty=v=>Number.isFinite(v)&&v>=0;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function planActionCues({receipt,templates,maxCues=256,maxDuration=60}){
 if(!receipt||!tag(receipt.id)||!tag(receipt.outcome)||!qty(receipt.impactAt)||!Array.isArray(templates)||templates.length>10000||!Number.isSafeInteger(maxCues)||maxCues<0||maxCues>10000||!qty(maxDuration))throw Error("invalid cue plan");
 const ids=new Set(),cues=[];let duration=0;
 for(const c of templates){
  if(!c||!tag(c.id)||ids.has(c.id)||!tag(c.channel)||!["start","impact"].includes(c.anchor)||!Number.isFinite(c.offset)||!qty(c.duration)||c.outcomes!==undefined&&(!Array.isArray(c.outcomes)||c.outcomes.length>64||!c.outcomes.every(tag))||c.required!==undefined&&typeof c.required!=="boolean")throw Error("invalid cue template");ids.add(c.id);
  if(c.outcomes&&!c.outcomes.includes(receipt.outcome))continue;
  const start=Math.max(0,(c.anchor==="impact"?receipt.impactAt:0)+c.offset),end=start+c.duration;
  if(!Number.isFinite(end)||end>maxDuration||cues.length>=maxCues)return {status:"budget",cues:[]};
  cues.push({id:c.id,action:receipt.id,channel:c.channel,start,end,required:!!c.required,payload:structuredClone(c.payload??null)});duration=Math.max(duration,end);
 }
 cues.sort((a,b)=>a.start-b.start||Number(b.required)-Number(a.required)||cmp(a.id,b.id));
 return {status:"complete",action:receipt.id,cues,duration};
}
// Clock crossing emits starts and finishes once, including zero-duration
// cues. Initial frame includes t=0 only when from is explicitly null.
export function crossActionCues({plan,from=null,to,maxEvents=512}){
 if(plan?.status!=="complete"||!Array.isArray(plan.cues)||plan.cues.length>10000||!qty(to)||from!==null&&(!qty(from)||from>to)||!Number.isSafeInteger(maxEvents)||maxEvents<0||maxEvents>20000)throw Error("invalid cue crossing");
 const events=[],inRange=t=>(from===null||t>from)&&t<=to;
 for(const c of plan.cues){if(inRange(c.start))events.push({kind:"start",time:c.start,cue:c.id,channel:c.channel,payload:structuredClone(c.payload),required:c.required});if(inRange(c.end))events.push({kind:"finish",time:c.end,cue:c.id,channel:c.channel});if(events.length>maxEvents)return {status:"budget",events:[]}}
 events.sort((a,b)=>a.time-b.time||Number(a.kind==="finish")-Number(b.kind==="finish")||cmp(a.cue,b.cue));
 return {status:"complete",events};
}
