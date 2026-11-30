// Allocate independent household member time to necessary and elective tasks.
// Explicit skills and availability; household policy supplies priorities.
export function allocateHouseholdTime({people,tasks,maxChecks=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(people)||people.length>100000||!Array.isArray(tasks)||tasks.length>100000||!q(maxChecks))throw Error("invalid time budget");
 const ps=new Map(),groups=new Map(),ids=new Set(),receipts=[];
 for(const p of people){if(!p||!t(p.id)||ps.has(p.id)||!t(p.household)||!q(p.hours)||!Array.isArray(p.skills)||p.skills.length>256||!p.skills.every(t))throw Error("invalid person");const row={...p,skills:new Set(p.skills)};ps.set(p.id,row);if(!groups.has(p.household))groups.set(p.household,[]);groups.get(p.household).push(row)}
 for(const a of groups.values())a.sort((a,b)=>a.skills.size-b.skills.size||(a.id<b.id?-1:1));
 for(const a of tasks){if(!a||!t(a.id)||ids.has(a.id)||!t(a.household)||!q(a.hours)||!Array.isArray(a.skills)||a.skills.length>256||!a.skills.every(t)||!Number.isFinite(a.priority)||typeof a.atomic!=="boolean")throw Error("invalid task");ids.add(a.id)}
 let checks=0,stop=false;
 for(const a of [...tasks].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1))){
  let left=a.hours;const allocations=[];
  for(const p of groups.get(a.household)??[]){if(!left||stop)break;if(checks>=maxChecks){stop=true;break}checks++;if(!p.hours||!a.skills.every(s=>p.skills.has(s)))continue;const hours=Math.min(left,p.hours);allocations.push({person:p.id,hours});left-=hours}
  if(stop||a.atomic&&left){receipts.push({id:a.id,allocated:0,unmet:a.hours,assignments:[],status:stop?"budget":"blocked"});continue}
  for(const x of allocations)ps.get(x.person).hours-=x.hours;receipts.push({id:a.id,allocated:a.hours-left,unmet:left,assignments:allocations,status:left?"partial":"complete"});
 }
 return {status:stop?"budget":"complete",people:[...ps.values()].map(p=>({...p,skills:[...p.skills]})),receipts,checks};
}
