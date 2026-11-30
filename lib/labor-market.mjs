// Bilateral employment matching with private acceptable offers and budgeted
// wage commitments. No wages actually transfer until accepted work settles.
export function matchLaborMarket({workers,employers,offers,maxChecks=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(workers)||workers.length>100000||!Array.isArray(employers)||employers.length>100000||!Array.isArray(offers)||offers.length>1000000||!qty(maxChecks))throw Error("invalid labor market");
 const w=new Map(),e=new Map(),seen=new Set(),contracts=[];
 for(const p of workers){if(!p||typeof p.id!=="string"||!p.id||w.has(p.id)||!qty(p.hours)||!qty(p.minWage)||!Array.isArray(p.skills)||p.skills.length>256||p.skills.some(x=>typeof x!=="string"))throw Error("invalid worker");w.set(p.id,{...p,skills:new Set(p.skills),left:p.hours})}
 for(const p of employers){if(!p||typeof p.id!=="string"||!p.id||e.has(p.id)||!qty(p.budget)||!qty(p.hours))throw Error("invalid employer");e.set(p.id,{...p,left:p.hours,cash:p.budget})}
 for(const o of offers){if(!o||typeof o.id!=="string"||!o.id||seen.has(o.id)||!w.has(o.worker)||!e.has(o.employer)||!qty(o.wage)||!qty(o.hours)||!Array.isArray(o.requires)||o.requires.length>256||o.requires.some(x=>typeof x!=="string")||!Number.isFinite(o.preference??0))throw Error("invalid job offer");seen.add(o.id)}
 let checks=0;
 for(const o of [...offers].sort((a,b)=>(b.preference??0)-(a.preference??0)||b.wage-a.wage||(a.id<b.id?-1:1))){
  if(checks>=maxChecks)break;checks++;
  const worker=w.get(o.worker),employer=e.get(o.employer);
  if(o.wage<worker.minWage||!o.requires.every(s=>worker.skills.has(s)))continue;
  const hours=Math.min(o.hours,worker.left,employer.left,o.wage?Math.floor(employer.cash/o.wage):Number.MAX_SAFE_INTEGER);
  if(!hours)continue;
  worker.left-=hours;employer.left-=hours;const payment=hours*o.wage;employer.cash-=payment;
  contracts.push({id:o.id,worker:o.worker,employer:o.employer,hours,wage:o.wage,payment});
 }
 return {status:checks<offers.length?"budget":"complete",contracts,workers:[...w.values()].map(p=>({id:p.id,hoursLeft:p.left})),employers:[...e.values()].map(p=>({id:p.id,hoursLeft:p.left,budgetLeft:p.cash})),checks};
}
