// Rank candidate maintenance/improvement projects with explicit policy weights.
// Scores are comparable only under a common caller-owned unit system.
export function rankMaintenance({projects,weights={service:1,risk:1,growth:1},maxCost=Infinity}){
 if(!Array.isArray(projects)||projects.length>100000||!weights||!["service","risk","growth"].every(k=>Number.isFinite(weights[k])&&weights[k]>=0&&weights[k]<=1e6)||!(maxCost===Infinity||Number.isFinite(maxCost)&&maxCost>=0))throw Error("invalid maintenance ranking");
 const seen=new Set(),ranked=[],excluded=[];
 for(const p of projects){
  if(!p||typeof p.id!=="string"||!p.id||seen.has(p.id)||!["cost","service","risk","growth"].every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1e12)||p.cost===0||typeof(p.feasible??true)!=="boolean"||typeof(p.emergency??false)!=="boolean")throw Error("invalid candidate");
  seen.add(p.id);
  if(p.feasible===false||p.cost>maxCost){excluded.push({id:p.id,reason:p.feasible===false?"infeasible":"cost"});continue}
  const benefit=p.service*weights.service+p.risk*weights.risk+p.growth*weights.growth;
  const score=benefit/p.cost;if(!Number.isFinite(score))throw Error("maintenance score overflow");
  ranked.push({id:p.id,benefit,cost:p.cost,score,emergency:p.emergency??false});
 }
 ranked.sort((a,b)=>Number(b.emergency)-Number(a.emergency)||b.score-a.score||b.benefit-a.benefit||(a.id<b.id?-1:a.id>b.id?1:0));
 return {ranked,excluded};
}
