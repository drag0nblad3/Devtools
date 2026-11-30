// Generic voluntary affiliations, religious, philosophical, cultural or civic.
// Explicit preference scores and eligibility; no universal religion assumptions.
export function chooseAffiliations({people,traditions,offers,maxChanges=100000}){
 const tag=v=>typeof v==="string"&&v.length>0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(people)||people.length>100000||!Array.isArray(traditions)||traditions.length>10000||!Array.isArray(offers)||offers.length>1000000||!qty(maxChanges))throw Error("invalid affiliation");
 const rows=new Map(),groups=new Map(),ids=new Set();
 for(const t of traditions){if(!t||!tag(t.id)||groups.has(t.id)||!qty(t.capacity))throw Error("invalid tradition");groups.set(t.id,{...t,count:0})}
 for(const p of people){
  if(!p||!tag(p.id)||rows.has(p.id)||p.affiliation!==null&&!groups.has(p.affiliation)||!unit(p.attachment)||!unit(p.switchCost))throw Error("invalid person");
  rows.set(p.id,{...p});if(p.affiliation!==null)groups.get(p.affiliation).count++;
 }
 for(const o of offers){if(!o||!tag(o.id)||ids.has(o.id)||!rows.has(o.person)||o.tradition!==null&&!groups.has(o.tradition)||!unit(o.preference)||typeof o.eligible!=="boolean"||typeof o.consents!=="boolean")throw Error("invalid affiliation offer");ids.add(o.id)}
 const changes=[],changed=new Set();
 // Opening vacancy prevents dependent same-tick changes and cycles.
 const free=new Map([...groups].map(([id,t])=>[id,Math.max(0,t.capacity-t.count)]));
 const candidates=offers.map(o=>({...o,gain:o.preference-rows.get(o.person).attachment-rows.get(o.person).switchCost})).sort((a,b)=>b.gain-a.gain||(a.id<b.id?-1:1));
 for(const o of candidates){
  if(changes.length>=maxChanges)break;
  const p=rows.get(o.person);
  if(changed.has(p.id)||p.affiliation===o.tradition||!o.consents||!o.eligible||o.gain<=0||o.tradition!==null&&!free.get(o.tradition))continue;
  const from=p.affiliation;if(from!==null)groups.get(from).count--;
  if(o.tradition!==null){free.set(o.tradition,free.get(o.tradition)-1);groups.get(o.tradition).count++}
  p.affiliation=o.tradition;p.attachment=o.preference;changed.add(p.id);changes.push({person:p.id,from,to:o.tradition});
 }
 return {people:[...rows.values()],traditions:[...groups.values()],changes};
}
