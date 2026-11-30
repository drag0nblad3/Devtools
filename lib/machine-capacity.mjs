// Derive effective machine slots from actual condition and installed
// capabilities. No automatic repair, labor or recipe execution.
export function deriveMachineCapacity({machines,requirements,maxChecks=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0,unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(machines)||machines.length>100000||!Array.isArray(requirements)||requirements.length>1000000||!qty(maxChecks))throw Error("invalid machine capacity");
 const rows=new Map(),ids=new Set();
 for(const m of machines){if(!m||!tag(m.id)||rows.has(m.id)||!qty(m.hours)||!unit(m.condition)||!unit(m.failure)||!unit(m.full)||m.failure>=m.full||!Array.isArray(m.tech)||m.tech.length>1000||!m.tech.every(tag))throw Error("invalid machine");const fraction=Math.max(0,Math.min(1,(m.condition-m.failure)/(m.full-m.failure)));rows.set(m.id,{id:m.id,hours:Math.floor(m.hours*fraction),fraction,tech:new Set(m.tech)})}
 const eligible=[];let checks=0;
 for(const r of requirements){if(!r||!tag(r.id)||ids.has(r.id)||!rows.has(r.machine)||!qty(r.hours)||!r.hours||!Array.isArray(r.tech)||r.tech.length>1000||!r.tech.every(tag))throw Error("invalid machine requirement");ids.add(r.id);if(checks>=maxChecks)continue;checks++;const m=rows.get(r.machine);eligible.push({id:r.id,machine:r.machine,eligible:m.hours>=r.hours&&r.tech.every(t=>m.tech.has(t)),hours:m.hours})}
 return {status:checks<requirements.length?"budget":"complete",stations:[...rows.values()].map(({tech,...m})=>m),requirements:eligible,checks};
}
