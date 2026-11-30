import {evaluateThroughput} from "./industrial-throughput.mjs";
// Compare single capacity/feedstock investments under identical assumptions.
// Measure final output, not upstream utilization.
export function rankIndustrialInvestments({sources,stages,target,projects,budget=Number.MAX_SAFE_INTEGER,maxChecks=1000000,maxProjects=1000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!t(target)||!Array.isArray(projects)||projects.length>100000||!q(budget)||!q(maxChecks)||!q(maxProjects))throw Error("invalid investment");
 const ids=new Set();
 const base=evaluateThroughput({sources,stages,maxChecks});if(base.status!=="complete")return {status:base.status,baseline:null,ranked:[],checks:base.checks};
 const get=r=>r.stock.find(g=>g.id===target)?.quantity??0,baseline=get(base);let checks=base.checks;const ranked=[],excluded=[];
 const sourceIds=new Set(sources.map(s=>s.id)),stageIds=new Set(stages.map(s=>s.id));
 for(const p of projects){if(!p||!t(p.id)||ids.has(p.id)||!q(p.cost)||!p.cost||!q(p.gain)||!p.gain||!["source","stage"].includes(p.kind)||!(p.kind==="source"?sourceIds:stageIds).has(p.target))throw Error("invalid project");ids.add(p.id)}
 let stopped=false;
 for(const p of projects){if(p.cost>budget){excluded.push({id:p.id,reason:"cash"});continue}if(ranked.length>=maxProjects){stopped=true;break}
  const s=p.kind==="source"?sources.map(x=>x.id===p.target?{...x,quantity:x.quantity+p.gain}:x):sources;
  const a=p.kind==="stage"?stages.map(x=>x.id===p.target?{...x,capacity:x.capacity+p.gain}:x):stages;
  const r=evaluateThroughput({sources:s,stages:a,maxChecks:maxChecks-checks});checks+=r.checks;if(r.status!=="complete"){stopped=true;break}
  const output=get(r),gain=output-baseline;ranked.push({id:p.id,cost:p.cost,output,gain,gainPerCost:gain/p.cost});
 }
 ranked.sort((a,b)=>b.gainPerCost-a.gainPerCost||b.gain-a.gain||a.cost-b.cost||(a.id<b.id?-1:1));
 return {status:stopped?"budget":"complete",baseline,ranked,excluded,checks};
}
