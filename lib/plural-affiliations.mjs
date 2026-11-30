// Independent overlapping memberships in compatible traditions and groups.
// Explicit individual intentions and opening group capacity; no forced exit.
export function updateMemberships({people,groups,requests,maxChanges=100000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(people)||people.length>100000||!Array.isArray(groups)||groups.length>100000||!Array.isArray(requests)||requests.length>100000||!qty(maxChanges))throw Error("invalid membership");
 const ps=new Map(),gs=new Map(),ids=new Set(),receipts=[];
 for(const g of groups){if(!g||!tag(g.id)||gs.has(g.id)||!qty(g.capacity)||!Array.isArray(g.excludes)||!g.excludes.every(tag)||g.excludes.includes(g.id)||new Set(g.excludes).size!==g.excludes.length)throw Error("invalid group");gs.set(g.id,{...g,excludes:new Set(g.excludes),count:0})}
 for(const g of gs.values())if([...g.excludes].some(id=>!gs.has(id)))throw Error("unknown exclusion");
 for(const p of people){if(!p||!tag(p.id)||ps.has(p.id)||!qty(p.limit)||!Array.isArray(p.groups)||p.groups.some(id=>!gs.has(id))||new Set(p.groups).size!==p.groups.length)throw Error("invalid member");const set=new Set(p.groups);for(const id of set)gs.get(id).count++;ps.set(p.id,{...p,groups:set})}
 const vacancy=new Map([...gs].map(([id,g])=>[id,Math.max(0,g.capacity-g.count)]));let changes=0;
 for(const q of requests){
  if(!q||!tag(q.id)||ids.has(q.id)||!ps.has(q.person)||!gs.has(q.group)||!["join","leave"].includes(q.kind)||typeof q.consent!=="boolean")throw Error("invalid membership request");ids.add(q.id);
  const p=ps.get(q.person),g=gs.get(q.group),has=p.groups.has(g.id);
  let status=!q.consent?"not_consented":q.kind==="join"&&has||q.kind==="leave"&&!has?"unchanged":changes>=maxChanges?"budget":null;
  if(!status&&q.kind==="join")status=p.groups.size>=p.limit?"person_capacity":!vacancy.get(g.id)?"group_capacity":[...p.groups].some(id=>g.excludes.has(id)||gs.get(id).excludes.has(g.id))?"incompatible":null;
  if(!status){if(q.kind==="join"){p.groups.add(g.id);g.count++;vacancy.set(g.id,vacancy.get(g.id)-1)}else{p.groups.delete(g.id);g.count--}changes++;status="changed"}
  receipts.push({id:q.id,status});
 }
 return {people:[...ps.values()].map(p=>({...p,groups:[...p.groups]})),groups:[...gs.values()].map(g=>({...g,excludes:[...g.excludes]})),receipts,changes};
}
