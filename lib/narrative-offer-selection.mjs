// See docs/advanced-game-systems-stage6.md.
export function selectNarrativeOffers({offers,actor,known,capacity,maxChecks=100000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=512,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(offers)||offers.length>10000||!id(actor)||!Array.isArray(known)||!known.every(id)||!u(capacity)||!u(maxChecks))throw Error("invalid offers");
 const facts=new Set(known),seen=new Set(),eligible=[];let checks=0;
 for(const o of offers){if(!id(o?.id)||seen.has(o.id)||!id(o.recipient)||!id(o.sponsor)||!id(o.conflict)||!u(o.cost)||!Number.isFinite(o.priority)||!Array.isArray(o.evidence)||o.evidence.length>128||!o.evidence.every(id))throw Error("invalid offer");seen.add(o.id);if(o.recipient!==actor)continue;
  let knownAll=true;for(const e of o.evidence){if(++checks>maxChecks)return {status:"budget",selected:[],checks:maxChecks};if(!facts.has(e))knownAll=false}if(knownAll)eligible.push(o);
 }
 eligible.sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1));
 const conflicts=new Set(),selected=[];let spent=0;
 for(const o of eligible){if(conflicts.has(o.conflict)||o.cost>capacity-spent)continue;conflicts.add(o.conflict);spent+=o.cost;selected.push({id:o.id,sponsor:o.sponsor,conflict:o.conflict,cost:o.cost,evidence:[...o.evidence]})}
 return {status:"complete",selected,spent,checks};
}
