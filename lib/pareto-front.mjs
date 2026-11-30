// Exact bounded non-dominated selection over measured objectives.
// Missing/ineligible measurements must be excluded by the caller.
export function findParetoFront({candidates,objectives,maxChecks=1000000}){
 const t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(candidates)||candidates.length>100000||!Array.isArray(objectives)||!objectives.length||objectives.length>64||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid Pareto request");
 const ids=new Set(),keys=new Set();
 for(const o of objectives){if(!o||!t(o.id)||keys.has(o.id)||!["min","max"].includes(o.direction))throw Error("invalid objective");keys.add(o.id)}
 for(const c of candidates){if(!c||!t(c.id)||ids.has(c.id)||!c.metrics||!objectives.every(o=>Object.hasOwn(c.metrics,o.id)&&Number.isFinite(c.metrics[o.id])))throw Error("invalid candidate");ids.add(c.id)}
 const front=[],dominated=[];let checks=0;
 for(const c of candidates){let witness=null;
  for(const a of candidates){if(a===c)continue;if(checks+objectives.length>maxChecks)return {status:"budget",front:[],dominated:[],checks};checks+=objectives.length;
   let better=false,worse=false;for(const o of objectives){const x=a.metrics[o.id],y=c.metrics[o.id];if(x===y)continue;if(o.direction==="max"?x>y:x<y)better=true;else worse=true}
   if(better&&!worse){witness=a.id;break}
  }
  if(witness===null)front.push(c.id);else dominated.push({id:c.id,by:witness});
 }
 return {status:"complete",front:front.sort(),dominated,checks};
}
