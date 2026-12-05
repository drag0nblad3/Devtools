// See docs/advanced-game-systems-stage8.md.
export function scoreObservedMotives({motives,offers,relationships,actor,known,maxChecks=100000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,unit=v=>Number.isFinite(v)&&v>=-1&&v<=1,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!id(actor)||!Array.isArray(motives)||motives.length>128||!Array.isArray(offers)||offers.length>10000||!Array.isArray(relationships)||relationships.length>100000||!Array.isArray(known)||!known.every(id)||!u(maxChecks))throw Error("invalid motives");
 const weights=new Map(),trust=new Map(),evidence=new Set(known),seen=new Set(),ranked=[];let checks=0;
 for(const m of motives){if(!id(m?.id)||weights.has(m.id)||!unit(m.weight))throw Error("invalid motive");weights.set(m.id,m.weight)}
 for(const r of relationships){if(!id(r?.from)||!id(r.to)||!unit(r.trust)||!unit(r.affinity))throw Error("invalid relationship");if(r.from===actor){if(trust.has(r.to))throw Error("duplicate relationship");trust.set(r.to,r)}}
 for(const o of offers){if(!id(o?.id)||seen.has(o.id)||!id(o.recipient)||!id(o.sponsor)||!Array.isArray(o.evidence)||o.evidence.length>128||!o.evidence.every(id)||!o.impacts||typeof o.impacts!=="object"||Array.isArray(o.impacts)||Object.entries(o.impacts).some(([k,v])=>!weights.has(k)||!unit(v))||!unit(o.base)||!unit(o.trustWeight)||!unit(o.affinityWeight))throw Error("invalid offer");seen.add(o.id);
  if(o.recipient!==actor)continue;
  const cost=o.evidence.length+Object.keys(o.impacts).length+1;if(cost>maxChecks-checks)return {status:"budget",offers:[],checks};checks+=cost;
  if(!o.evidence.every(k=>evidence.has(k)))continue;
  const r=trust.get(o.sponsor),score=o.base+(r?.trust??0)*o.trustWeight+(r?.affinity??0)*o.affinityWeight+Object.entries(o.impacts).reduce((s,[k,v])=>s+v*weights.get(k),0);
  ranked.push({id:o.id,score});
 }
 ranked.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:1));return {status:"complete",offers:ranked,checks};
}
