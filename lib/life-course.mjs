// Explicit individual aging, births and deaths. No implicit marriage,
// inheritance, fertility policy or identity reuse.
export function advanceLifeCourse({people,births=[],deaths=[],ticks=1,stages}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(people)||people.length>1000000||!Array.isArray(births)||births.length>100000||!Array.isArray(deaths)||deaths.length>100000||!qty(ticks)||!Array.isArray(stages)||!stages.length||stages.length>1000)throw Error("invalid life course");
 const stageIds=new Set();let last=-1;
 for(const s of stages){if(!s||!tag(s.id)||stageIds.has(s.id)||!qty(s.age)||s.age<=last)throw Error("invalid stage");stageIds.add(s.id);last=s.age}
 if(stages[0].age!==0)throw Error("initial stage must start at zero");
 const stage=age=>{let lo=0,hi=stages.length;while(lo+1<hi){const mid=(lo+hi)>>1;if(stages[mid].age<=age)lo=mid;else hi=mid}return stages[lo].id};
 const rows=new Map(),ids=new Set(),receipts=[];
 for(const p of people){if(!p||!tag(p.id)||rows.has(p.id)||!qty(p.age)||!qty(p.age+ticks)||typeof p.alive!=="boolean")throw Error("invalid person");rows.set(p.id,{...p})}
 for(const d of deaths){if(!d||!tag(d.id)||ids.has(d.id)||!rows.has(d.person)||!tag(d.cause))throw Error("invalid death");ids.add(d.id)}
 for(const b of births){if(!b||!tag(b.id)||ids.has(b.id)||!tag(b.person)||rows.has(b.person)||!Array.isArray(b.parents)||b.parents.length>100||new Set(b.parents).size!==b.parents.length||b.parents.some(p=>!rows.has(p))||!tag(b.household))throw Error("invalid birth");ids.add(b.id)}
 for(const d of deaths){const p=rows.get(d.person);if(!p.alive){receipts.push({id:d.id,status:"already_dead"});continue}p.alive=false;receipts.push({id:d.id,status:"died",person:p.id,cause:d.cause})}
 for(const p of rows.values())if(p.alive){const before=stage(p.age);p.age+=ticks;p.stage=stage(p.age);if(before!==p.stage)receipts.push({status:"stage_changed",person:p.id,from:before,to:p.stage})}
 for(const b of births){if(rows.has(b.person)){receipts.push({id:b.id,status:"duplicate_birth"});continue}rows.set(b.person,{id:b.person,age:0,alive:true,stage:stages[0].id,parents:b.parents.slice(),household:b.household});receipts.push({id:b.id,status:"born",person:b.person})}
 return {people:[...rows.values()],receipts};
}
