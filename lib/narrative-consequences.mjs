// See docs/advanced-game-systems-stage7.md.
export function planNarrativeConsequences({event,templates,known,alreadyApplied=[],maxIntents=1000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=512,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!event||!id(event.id)||!id(event.kind)||!id(event.actor)||!id(event.outcome)||!Array.isArray(templates)||templates.length>1000||!Array.isArray(known)||!known.every(id)||!Array.isArray(alreadyApplied)||!alreadyApplied.every(id)||!u(maxIntents))throw Error("invalid consequence input");
 const facts=new Set(known),used=new Set(alreadyApplied),ids=new Set(),out=[],receipts=[];
 for(const t of templates){if(!id(t?.id)||ids.has(t.id)||!id(t.kind)||!id(t.outcome)||!Array.isArray(t.evidence)||t.evidence.length>128||!t.evidence.every(id)||!Number.isSafeInteger(t.priority)||!Array.isArray(t.effects)||t.effects.length>128)throw Error("invalid consequence template");ids.add(t.id);for(const e of t.effects){if(!id(e?.op)||!e.args||typeof e.args!=="object"||Array.isArray(e.args)||Object.values(e.args).some(v=>!["string","number","boolean"].includes(typeof v)||typeof v==="number"&&!Number.isFinite(v)))throw Error("invalid effect")}}
 for(const t of [...templates].sort((a,b)=>a.priority-b.priority||(a.id<b.id?-1:1))){
  if(t.kind!==event.kind||t.outcome!==event.outcome||!t.evidence.every(e=>facts.has(e)))continue;
  const receipt=JSON.stringify([event.id,t.id]);if(receipt.length>512)throw Error("receipt too long");if(used.has(receipt))continue;
  if(t.effects.length>maxIntents-out.length)return {status:"budget",intents:[],receipts:[]};
  used.add(receipt);receipts.push(receipt);for(const e of t.effects)out.push({receipt,event:event.id,actor:event.actor,template:t.id,op:e.op,args:{...e.args}});
 }
 return {status:"complete",intents:out,receipts};
}
