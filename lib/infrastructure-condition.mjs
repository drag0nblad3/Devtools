// Derive actual logistics links from nominal design and asset conditions.
// Capacity degrades; crossing the failure threshold closes a link.
export function conditionInfrastructure({edges,conditions}){
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(edges)||edges.length>1000000||!Array.isArray(conditions)||conditions.length>1000000)throw Error("invalid infrastructure");
 const byId=new Map(),seen=new Set(),results=[],closed=[];
 for(const c of conditions){if(!c||typeof c.id!=="string"||!c.id||byId.has(c.id)||!unit(c.condition))throw Error("invalid condition");byId.set(c.id,c.condition)}
 for(const e of edges){
  if(!e||typeof e.id!=="string"||!e.id||seen.has(e.id)||!Array.isArray(e.assets)||!e.assets.length||e.assets.length>1024||e.assets.some(id=>!byId.has(id))||!qty(e.capacity)||!qty(e.ticks)||e.ticks===0||!Number.isFinite(e.cost)||e.cost<=0||e.cost>1e12||!unit(e.failureThreshold)||!unit(e.fullThreshold)||e.fullThreshold<=e.failureThreshold||!Number.isFinite(e.maxPenalty)||e.maxPenalty<1||e.maxPenalty>1000)throw Error("invalid infrastructure edge");
  seen.add(e.id);let condition=1;for(const id of e.assets)condition=Math.min(condition,byId.get(id));
  const availability=condition<=e.failureThreshold?0:Math.min(1,(condition-e.failureThreshold)/(e.fullThreshold-e.failureThreshold));
  const penalty=1+(1-availability)*(e.maxPenalty-1),capacity=Math.min(e.capacity,Math.floor(e.capacity*availability+Math.min(1e-7,Number.EPSILON*e.capacity*4))),ticks=Math.ceil(e.ticks*penalty),cost=e.cost*penalty;
  if(!qty(ticks)||ticks>1e9||!Number.isFinite(cost)||cost>1e12)throw Error("edge penalty overflow");
  if(!capacity)closed.push(e.id);
  results.push({...e,capacity,ticks,cost,condition,availability});
 }
 return {edges:results,closed};
}
