// Train existing people into different skill cohorts, constrained by
// available students, teacher-hours and training materials.
export function trainCohorts({cohorts,programs,teacherHours,inventory,maxStudents=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(cohorts)||cohorts.length>100000||!Array.isArray(programs)||programs.length>100000||!Array.isArray(inventory)||inventory.length>100000||!qty(teacherHours)||!qty(maxStudents))throw Error("invalid training");
 const counts=new Map(),opening=new Map(),stock=new Map(),ids=new Set();
 for(const c of cohorts){if(!c||typeof c.id!=="string"||!c.id||counts.has(c.id)||!qty(c.count))throw Error("invalid cohort");counts.set(c.id,c.count);opening.set(c.id,c.count)}
 for(const g of inventory){if(!g||typeof g.id!=="string"||!g.id||stock.has(g.id)||!qty(g.quantity))throw Error("invalid training stock");stock.set(g.id,g.quantity)}
 for(const p of programs){
  if(!p||typeof p.id!=="string"||!p.id||ids.has(p.id)||!counts.has(p.from)||!counts.has(p.to)||p.from===p.to||!qty(p.seats)||!qty(p.hours)||p.hours===0||!Array.isArray(p.materials)||p.materials.length>10000)throw Error("invalid program");ids.add(p.id);
  const seen=new Set();for(const m of p.materials){if(!m||typeof m.id!=="string"||!m.id||seen.has(m.id)||!qty(m.quantity)||m.quantity===0)throw Error("invalid training bill");seen.add(m.id)}
 }
 let hoursLeft=teacherHours,trained=0;const receipts=[];
 for(const p of programs){
  let count=Math.min(opening.get(p.from),p.seats,Math.floor(hoursLeft/p.hours),maxStudents-trained);
  for(const m of p.materials)count=Math.min(count,Math.floor((stock.get(m.id)??0)/m.quantity));
  const next=counts.get(p.to)+count;if(!qty(next))throw Error("cohort overflow");
  opening.set(p.from,opening.get(p.from)-count);counts.set(p.from,counts.get(p.from)-count);counts.set(p.to,next);
  const materials=p.materials.map(m=>({id:m.id,quantity:count*m.quantity}));
  for(const m of materials)stock.set(m.id,(stock.get(m.id)??0)-m.quantity);
  const hours=count*p.hours;hoursLeft-=hours;trained+=count;receipts.push({id:p.id,trained:count,unfilled:p.seats-count,hours,materials});
 }
 return {cohorts:[...counts].map(([id,count])=>({id,count})),inventory:[...stock].map(([id,quantity])=>({id,quantity})),receipts,hoursLeft,trained};
}
