// Synchronous engine-neutral interaction runner. Adapter owns actual hit
// testing, dispatch, snapshots and time advancement. No screenshot claims.
const tag=v=>typeof v==="string"&&v.length>0&&v.length<=160;
export function runUIInteraction({adapter,script,maxSteps=10000,maxTrace=256}){
 if(!adapter||!["create","dispatch","observe"].every(k=>typeof adapter[k]==="function")||!Array.isArray(script)||!Number.isSafeInteger(maxSteps)||maxSteps<0||maxSteps>100000||script.length>maxSteps||!Number.isSafeInteger(maxTrace)||maxTrace<0||maxTrace>10000)throw Error("invalid UI interaction");
 const trace=[];let state,step=0,phase="create";
 try{
  state=adapter.create();
  for(;step<script.length;step++){
   const s=script[step];phase="dispatch";if(!s||!tag(s.kind)||s.expect!==undefined&&(!s.expect||typeof s.expect!=="object"||Array.isArray(s.expect)))throw Error("invalid UI step");
   state=adapter.dispatch(state,structuredClone(s));
   phase="observe";const view=adapter.observe(state);if(!view||typeof view!=="object"||Array.isArray(view))throw Error("invalid UI observation");
   const sample={step:step+1,kind:s.kind,view:structuredClone(view)};if(maxTrace){if(trace.length===maxTrace)trace.shift();trace.push(sample)}
   phase="expect";for(const [k,v] of Object.entries(s.expect??{})){if(!Object.hasOwn(view,k)||!Object.is(view[k],v))return {status:"failed",step:step+1,phase,key:k,expected:v,actual:view[k]??null,trace}}
  }
  return {status:"complete",steps:step,trace};
 }catch(e){return {status:"failed",step:step+1,phase,error:String(e?.message??e).slice(0,500),trace}}
}
