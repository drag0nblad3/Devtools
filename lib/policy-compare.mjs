import {runBatch} from "./simulation.mjs";
// Same seeds, same trial settings, explicit inclusion/exclusion counts.
export function comparePolicies(a,b,seeds,metrics,options={}){
 if(!Array.isArray(metrics)||!metrics.length||metrics.some(k=>typeof k!=="string"||!k)||new Set(metrics).size!==metrics.length)throw Error("invalid metrics");
 const left=runBatch(a,seeds,options),right=runBatch(b,seeds,options);
 const pairs=left.results.map((x,i)=>({seed:x.seed,a:x,b:right.results[i]}));
 const complete=pairs.filter(p=>p.a.status==="complete"&&p.b.status==="complete");
 const comparisons={};
 for(const metric of metrics){
  const delta=[];let missing=0,better=0,worse=0,tied=0;
  for(const p of complete){
   if(!Object.hasOwn(p.a.metrics,metric)||!Object.hasOwn(p.b.metrics,metric)){missing++;continue}
   const d=p.b.metrics[metric]-p.a.metrics[metric];if(!Number.isFinite(d))throw Error("nonfinite metric delta");
   delta.push(d);if(d>0)better++;else if(d<0)worse++;else tied++;
  }
  delta.sort((a,b)=>a-b);
  const n=delta.length,q=p=>n?delta[Math.max(0,Math.ceil(n*p)-1)]:null;
  Object.defineProperty(comparisons,metric,{enumerable:true,value:{pairs:n,missing,increased:better,decreased:worse,tied,meanDelta:n?delta.reduce((s,v)=>s+v,0)/n:null,medianDelta:q(.5),p05Delta:q(.05),p95Delta:q(.95)}});
 }
 return {trials:seeds.length,pairedComplete:complete.length,aCounts:left.counts,bCounts:right.counts,comparisons,excluded:pairs.filter(p=>p.a.status!=="complete"||p.b.status!=="complete").map(p=>({seed:p.seed,a:p.a.status,b:p.b.status}))};
}
