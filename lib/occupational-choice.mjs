// Independent workers rank only locally supplied known occupations. Propose
// transition subject to income, training time and affordability; no job guarantee.
export function planOccupations({people,options,maxChecks=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(people)||people.length>100000||!Array.isArray(options)||options.length>1000000||!q(maxChecks))throw Error("invalid occupations");
 const rows=new Map(),seen=new Set(),best=new Map();
 for(const p of people){if(!p||!t(p.id)||rows.has(p.id)||!t(p.occupation)||!q(p.cash)||!q(p.reserve??0)||!q(p.hours)||!q(p.income)||!Number.isFinite(p.inertia)||p.inertia<0)throw Error("invalid worker");rows.set(p.id,p)}
 let checks=0;
 for(const o of options){if(!o||!t(o.id)||seen.has(o.id)||!rows.has(o.person)||!t(o.occupation)||!q(o.expectedIncome)||!q(o.trainingCash)||!q(o.trainingHours)||!Number.isFinite(o.preference)||typeof o.known!=="boolean"||typeof o.willing!=="boolean")throw Error("invalid occupation option");seen.add(o.id);if(checks>=maxChecks)continue;checks++;
  const p=rows.get(o.person);if(!o.known||!o.willing||o.occupation===p.occupation||o.trainingCash>Math.max(0,p.cash-(p.reserve??0))||o.trainingHours>p.hours)continue;
  const score=o.expectedIncome-p.income+o.preference-p.inertia-o.trainingCash;if(score<=0)continue;const b=best.get(p.id);if(!b||score>b.score||score===b.score&&o.id<b.id)best.set(p.id,{...o,score});
 }
 return {status:checks<options.length?"budget":"complete",proposals:[...best.values()],checks};
}
