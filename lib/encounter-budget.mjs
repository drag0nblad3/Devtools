// Select a diverse bounded encounter from explicitly scored eligible units.
// Budget is a design heuristic, not a proof of gameplay difficulty.
export function composeEncounter({candidates,budget,maxUnits=100,maxChecks=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(candidates)||candidates.length>100000||!q(budget)||!q(maxUnits)||!q(maxChecks))throw Error("invalid encounter");
 const ids=new Set(),pool=[];for(const c of candidates){if(!c||!t(c.id)||ids.has(c.id)||!t(c.role)||!q(c.cost)||!c.cost||!q(c.limit)||!Number.isFinite(c.value)||typeof c.eligible!=="boolean")throw Error("invalid encounter candidate");ids.add(c.id);if(c.eligible)pool.push(c)}
 const counts=new Map(),roles=new Set();let used=0,units=0,checks=0,stop=false;
 while(units<maxUnits&&used<budget){let best=null;for(const c of pool){if(checks>=maxChecks){stop=true;break}checks++;if(c.cost>budget-used||(counts.get(c.id)??0)>=c.limit)continue;const score=(c.value+(roles.has(c.role)?0:1))/c.cost;if(score>0&&(!best||score>best.score||score===best.score&&c.id<best.c.id))best={c,score}}
  if(stop||!best)break;const c=best.c;counts.set(c.id,(counts.get(c.id)??0)+1);roles.add(c.role);used+=c.cost;units++
 }
 return {status:stop?"budget":"complete",used,remaining:budget-used,units,roles:[...roles].sort(),composition:[...counts].map(([id,count])=>({id,count})),checks};
}
