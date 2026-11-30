// Persistent sparse per-region event ledger. Explicit events, bounded storage,
// immutable append, chronological and spatial queries. No hidden global state.
export function appendGeologicalEvents(history,events,{maxEvents=100000}={}){
 if(!Array.isArray(history)||!Array.isArray(events)||!Number.isSafeInteger(maxEvents)||maxEvents<0||maxEvents>1000000||history.length>maxEvents||events.length>1000000)throw Error("invalid history");
 const id=v=>typeof v==="string"&&v.length>0&&v.length<=160;
 let last=-Infinity;const seen=new Set();
 function validate(e){
  if(!e||!id(e.id)||seen.has(e.id)||!id(e.kind)||!Number.isFinite(e.time)||e.time<last||!Array.isArray(e.bounds)||e.bounds.length!==2||e.bounds.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v)||Math.abs(v)>1e9))||e.bounds[0].some((v,i)=>v>e.bounds[1][i])||!Number.isFinite(e.magnitude??0)||!Array.isArray(e.parents??[])||(e.parents??[]).some(p=>!seen.has(p)))throw Error("invalid geological event");
  seen.add(e.id);last=e.time;
 }
 for(const e of history)validate(e);for(const e of events)validate(e);
 if(history.length+events.length>maxEvents)return {status:"budget",history,added:0};
 return {status:"complete",history:[...history,...events].map(e=>({...e,bounds:e.bounds.map(p=>p.slice()),parents:(e.parents??[]).slice()})),added:events.length};
}
export function queryGeologicalEvents(history,{bounds,from=-Infinity,to=Infinity,kinds=null,maxResults=10000}){
 if(!Array.isArray(history)||!Array.isArray(bounds)||bounds.length!==2||bounds.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v)))||bounds[0].some((v,i)=>v>bounds[1][i])||typeof from!=="number"||Number.isNaN(from)||typeof to!=="number"||Number.isNaN(to)||from>to||kinds!==null&&!Array.isArray(kinds)||!Number.isSafeInteger(maxResults)||maxResults<0)throw Error("invalid history query");
 const filter=kinds===null?null:new Set(kinds),matches=[];let checked=0;
 for(const e of history){if(e.time>to)break;checked++;if(e.time<from||filter&&!filter.has(e.kind)||bounds[0].some((v,i)=>v>e.bounds[1][i]||bounds[1][i]<e.bounds[0][i]))continue;if(matches.length>=maxResults)return {status:"budget",matches,checked};matches.push(e)}
 return {status:"complete",matches,checked};
}
