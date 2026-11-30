// Ordered skill-compatible labor assignment, conserving integer labor hours.
// Each worker pool has explicit productive hours and skills; no implicit workers.
export function allocateWorkforce({pools,jobs,maxChecks=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(pools)||pools.length>100000||!Array.isArray(jobs)||jobs.length>100000||!qty(maxChecks))throw Error("invalid workforce");
 const ids=new Set(),jobIds=new Set(),remaining=[],results=[],assignments=[];
 for(const p of pools){
  if(!p||!tag(p.id)||ids.has(p.id)||!qty(p.hours)||!Array.isArray(p.skills)||p.skills.length>256||!p.skills.every(tag)||new Set(p.skills).size!==p.skills.length)throw Error("invalid labor pool");
  ids.add(p.id);remaining.push({...p,skills:new Set(p.skills),remaining:p.hours});
 }
 for(const j of jobs){if(!j||!tag(j.id)||jobIds.has(j.id)||!qty(j.hours)||!Array.isArray(j.requires)||j.requires.length>256||!j.requires.every(tag)||!Number.isFinite(j.priority??0))throw Error("invalid labor job");jobIds.add(j.id)}
 // Prefer less versatile labor, preserving generalists for other work.
 remaining.sort((a,b)=>a.skills.size-b.skills.size||(a.id<b.id?-1:a.id>b.id?1:0));
 let checks=0,stop=false;
 for(const j of [...jobs].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:a.id>b.id?1:0))){
  let allocated=0;
  for(const p of remaining){
   if(allocated===j.hours||stop)break;
   if(checks>=maxChecks){stop=true;break}checks++;
   if(!p.remaining||!j.requires.every(s=>p.skills.has(s)))continue;
   const hours=Math.min(p.remaining,j.hours-allocated);p.remaining-=hours;allocated+=hours;assignments.push({pool:p.id,job:j.id,hours});
  }
  results.push({id:j.id,allocated,unmet:j.hours-allocated,reason:allocated===j.hours?null:stop?"budget":"skills_or_hours"});
 }
 return {status:stop?"budget":"complete",assignments,results,pools:remaining.map(p=>({id:p.id,remaining:p.remaining})),checks};
}
