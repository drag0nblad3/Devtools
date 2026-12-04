// Portable reference kernel; see docs/advanced-game-systems-stage3.md.
export function bindOwnedRuleIntents({sources,owner,event,contextFor,evaluate,maxIntents=1000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!Array.isArray(sources)||sources.length>1000||!id(owner)||!id(event)||typeof contextFor!=="function"||typeof evaluate!=="function"||!Number.isSafeInteger(maxIntents)||maxIntents<0)throw Error("invalid rule binding");
 const seen=new Set();
 for(const s of sources){if(!id(s?.instance)||seen.has(s.instance)||!id(s.definition)||!id(s.owner)||typeof s.active!=="boolean"||!Number.isSafeInteger(s.priority??0))throw Error("invalid source");seen.add(s.instance)}
 const active=sources.filter(s=>s.active&&s.owner===owner).sort((a,b)=>(a.priority??0)-(b.priority??0)||(a.instance<b.instance?-1:1)),intents=[];
 for(const s of active){
  const binding={instance:s.instance,definition:s.definition,owner:s.owner};
  const context=contextFor({...binding},event);
  if(context===null)return {status:"unbound",source:s.instance,intents:[]};
  if(!context||typeof context!=="object"||Array.isArray(context))throw Error("invalid bound context");
  const result=evaluate(s.definition,event,context,{maxIntents:maxIntents-intents.length});
  if(!result||typeof result.status!=="string"||!Array.isArray(result.intents))throw Error("invalid evaluation receipt");
  if(result.status!=="complete")return {status:result.status,source:s.instance,intents:[]};
  if(result.intents.length>maxIntents-intents.length)return {status:"budget",source:s.instance,intents:[]};
  for(const i of result.intents){if(!id(i?.rule)||!id(i.op)||!i.args||typeof i.args!=="object"||Array.isArray(i.args)||Object.values(i.args).some(v=>!["string","boolean","number"].includes(typeof v)||typeof v==="number"&&!Number.isFinite(v)))throw Error("invalid intent");intents.push({source:{...binding},rule:i.rule,op:i.op,args:{...i.args}})}
 }
 return {status:"complete",intents};
}
