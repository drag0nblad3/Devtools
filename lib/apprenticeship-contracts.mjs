// Persistent paid training, explicit actual hours and materials. A person
// has at most one active apprenticeship; no automatic proficiency or job.
export function advanceApprenticeships({people,contracts=[],programs,inventory,teacherHours,actions,maxUnits=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(people)||people.length>100000||!Array.isArray(contracts)||contracts.length>100000||!Array.isArray(programs)||programs.length>100000||!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(actions)||actions.length>100000||!q(teacherHours)||!q(maxUnits))throw Error("invalid training");
 const ps=new Map(),pg=new Map(),book=new Map(),stock=new Map(),active=new Set(),ids=new Set(),receipts=[],graduated=[];
 for(const p of people){if(!p||!t(p.id)||ps.has(p.id)||!q(p.hours)||!Array.isArray(p.skills)||p.skills.length>1000||!p.skills.every(t)||new Set(p.skills).size!==p.skills.length)throw Error("invalid trainee");ps.set(p.id,{...p,skills:p.skills.slice()})}
 for(const p of programs){if(!p||!t(p.id)||pg.has(p.id)||!t(p.skill)||!q(p.units)||!p.units||!q(p.hours)||!p.hours||!q(p.teacher)||!p.teacher||!Array.isArray(p.materials)||p.materials.length>1000)throw Error("invalid program");const seen=new Set();for(const g of p.materials){if(!g||!t(g.id)||seen.has(g.id)||!q(g.quantity)||!g.quantity)throw Error("invalid training material");seen.add(g.id)}pg.set(p.id,p)}
 for(const g of inventory){if(!g||!t(g.id)||stock.has(g.id)||!q(g.quantity))throw Error("invalid stock");stock.set(g.id,g.quantity)}
 for(const c of contracts){if(!c||!t(c.id)||book.has(c.id)||!ps.has(c.person)||!pg.has(c.program)||!q(c.progress)||c.progress>pg.get(c.program).units||!["active","graduated","cancelled"].includes(c.state)||c.state==="active"&&(active.has(c.person)||c.progress===pg.get(c.program).units)||c.state==="graduated"&&c.progress!==pg.get(c.program).units)throw Error("invalid apprenticeship");book.set(c.id,{...c});if(c.state==="active")active.add(c.person)}
 let used=0;
 for(const a of actions){if(!a||!t(a.id)||ids.has(a.id)||!t(a.contract)||!["enroll","study","cancel"].includes(a.kind))throw Error("invalid action");ids.add(a.id);let c=book.get(a.contract),status,units=0;
  if(a.kind==="enroll"){if(!ps.has(a.person)||!pg.has(a.program)||typeof a.consents!=="boolean")throw Error("invalid enrollment");status=c?"exists":!a.consents?"consent":active.has(a.person)?"busy":ps.get(a.person).skills.includes(pg.get(a.program).skill)?"already_skilled":"enrolled";if(status==="enrolled"){c={id:a.contract,person:a.person,program:a.program,progress:0,state:"active"};book.set(c.id,c);active.add(c.person)}}
  else if(a.kind==="cancel"){status=!c?"unknown":c.state!=="active"?"closed":"cancelled";if(status==="cancelled"){c.state=status;active.delete(c.person)}}
  else{if(!q(a.units))throw Error("invalid study units");status=!c?"unknown":c.state!=="active"?"closed":"studied";
   if(status==="studied"){const p=ps.get(c.person),g=pg.get(c.program);units=Math.min(a.units,g.units-c.progress,Math.floor(p.hours/g.hours),Math.floor(teacherHours/g.teacher),maxUnits-used);for(const m of g.materials)units=Math.min(units,Math.floor((stock.get(m.id)??0)/m.quantity));
    p.hours-=units*g.hours;teacherHours-=units*g.teacher;for(const m of g.materials)stock.set(m.id,(stock.get(m.id)??0)-units*m.quantity);used+=units;c.progress+=units;if(c.progress===g.units){c.state="graduated";active.delete(p.id);if(!p.skills.includes(g.skill))p.skills.push(g.skill);graduated.push({person:p.id,skill:g.skill});status="graduated"}else if(!units)status="blocked"
   }
  }
  receipts.push({id:a.id,status,units});
 }
 return {people:[...ps.values()],contracts:[...book.values()],inventory:[...stock].map(([id,quantity])=>({id,quantity})),teacherHours,used,receipts,graduated};
}
