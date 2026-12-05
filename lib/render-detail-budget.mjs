// Portable reference kernel; see docs/advanced-game-systems.md.
export function allocateRenderDetail({objects,budget,switchPenalty=0,maxChecks=100000}){
 const uint=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(objects)||objects.length>10000||!uint(budget)||!Number.isFinite(switchPenalty)||switchPenalty<0||!uint(maxChecks))throw Error("invalid render budget");
 const ids=new Set(),rows=objects.map(o=>{if(typeof o?.id!=="string"||!o.id||ids.has(o.id)||!Array.isArray(o.levels)||!o.levels.length||o.levels.length>32||!uint(o.current)||o.current>=o.levels.length||!Number.isFinite(o.importance)||o.importance<0)throw Error("invalid render object");ids.add(o.id);
  let cost=-1,quality=-1;for(const l of o.levels){if(!uint(l?.cost)||l.cost<=cost||!Number.isFinite(l.quality)||l.quality<0||l.quality<quality)throw Error("invalid detail ladder");cost=l.cost;quality=l.quality}return {o,index:0}});
 let spent=rows.reduce((s,r)=>s+r.o.levels[0].cost,0);if(!uint(spent))throw Error("cost overflow");if(spent>budget)return {status:"minimum_over_budget",minimum:spent,choices:[]};
 let checks=0,status="complete";
 while(true){let best=null;
  for(const r of rows){if(r.index+1>=r.o.levels.length)continue;if(checks===maxChecks){status="budget";break}checks++;const a=r.o.levels[r.index],b=r.o.levels[r.index+1],cost=b.cost-a.cost;if(cost>budget-spent)continue;
   const change=i=>i===r.o.current?0:switchPenalty;const benefit=(b.quality-a.quality)*r.o.importance+change(r.index)-change(r.index+1);if(!Number.isFinite(benefit))throw Error("benefit overflow");const score=benefit/cost;if(score>0&&(!best||score>best.score||score===best.score&&r.o.id<best.r.o.id))best={r,score,cost}
  }if(status==="budget"||!best)break;best.r.index++;spent+=best.cost;
 }
 return {status,spent,checks,choices:rows.map(r=>({id:r.o.id,level:r.index,changed:r.index!==r.o.current}))};
}
