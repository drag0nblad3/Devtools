// Local research projects. Inputs and labor are consumed per work unit;
// prerequisites use opening knowledge; completion grants a technology receipt.
export function advanceResearch({known,projects,inventory,hours,maxUnits=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(known)||!known.every(tag)||new Set(known).size!==known.length||!Array.isArray(projects)||projects.length>10000||!Array.isArray(inventory)||inventory.length>100000||!qty(hours)||!qty(maxUnits))throw Error("invalid research");
 const opening=new Set(known),next=new Set(known),stock=new Map(),ids=new Set(),techs=new Set();
 for(const g of inventory){if(!g||!tag(g.id)||stock.has(g.id)||!qty(g.quantity))throw Error("invalid research stock");stock.set(g.id,g.quantity)}
 for(const p of projects){
  if(!p||!tag(p.id)||ids.has(p.id)||!tag(p.tech)||techs.has(p.tech)||!qty(p.units)||!p.units||!qty(p.progress)||p.progress>p.units||!qty(p.hours)||!p.hours||!Array.isArray(p.requires)||p.requires.length>1000||!p.requires.every(tag)||p.requires.includes(p.tech)||!Array.isArray(p.materials)||p.materials.length>1000||!Number.isFinite(p.priority??0))throw Error("invalid research project");
  ids.add(p.id);techs.add(p.tech);const s=new Set();for(const m of p.materials){if(!m||!tag(m.id)||s.has(m.id)||!qty(m.quantity)||!m.quantity)throw Error("invalid research bill");s.add(m.id)}
 }
 let hoursLeft=hours,used=0;const results=[],completed=[];
 for(const p of [...projects].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(opening.has(p.tech)){results.push({...p,status:"known",worked:0});continue}
  if(p.requires.some(t=>!opening.has(t))){results.push({...p,status:"prerequisite",worked:0});continue}
  let n=Math.min(p.units-p.progress,Math.floor(hoursLeft/p.hours),maxUnits-used);
  for(const m of p.materials)n=Math.min(n,Math.floor((stock.get(m.id)??0)/m.quantity));
  for(const m of p.materials)stock.set(m.id,(stock.get(m.id)??0)-n*m.quantity);
  hoursLeft-=n*p.hours;used+=n;const progress=p.progress+n;
  if(progress===p.units){next.add(p.tech);completed.push(p.tech)}
  results.push({...p,progress,worked:n,status:progress===p.units?"complete":n?"partial":"blocked"});
 }
 return {known:[...next],projects:results,inventory:[...stock].map(([id,quantity])=>({id,quantity})),hoursLeft,used,completed};
}
