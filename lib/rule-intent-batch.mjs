// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function applyIntentBatch({state,intents,handlers,authorize,invariant,maxIntents=1000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!Array.isArray(intents)||!handlers||typeof handlers!=="object"||typeof authorize!=="function"||typeof invariant!=="function"||!Number.isSafeInteger(maxIntents)||maxIntents<0)throw Error("invalid batch");
 if(intents.length>maxIntents)return {status:"budget"};
 let next=structuredClone(state);const receipts=[];
 if(invariant(structuredClone(next))!==true)throw Error("invalid opening state");
 for(let index=0;index<intents.length;index++){
  const i=structuredClone(intents[index]);
  if(!id(i?.op)||!id(i.rule)||!id(i.source?.instance)||!id(i.source.owner)||!id(i.source.definition)||!i.args||typeof i.args!=="object"||Array.isArray(i.args)||Object.values(i.args).some(v=>!["string","number","boolean"].includes(typeof v)||typeof v==="number"&&!Number.isFinite(v)))throw Error("invalid intent");
  if(!Object.hasOwn(handlers,i.op)||typeof handlers[i.op]!=="function")return {status:"unsupported",index};
  if(authorize(structuredClone(next),structuredClone(i))!==true)return {status:"unauthorized",index};
  const r=handlers[i.op](structuredClone(next),structuredClone(i));
  if(!r||typeof r.ok!=="boolean")throw Error("invalid handler receipt");
  if(!r.ok)return {status:"rejected",index};
  if(!Object.hasOwn(r,"state")||invariant(structuredClone(r.state))!==true)return {status:"invariant_failed",index};
  next=structuredClone(r.state);receipts.push({index,source:i.source,rule:i.rule,op:i.op});
 }
 return {status:"complete",state:next,receipts};
}
