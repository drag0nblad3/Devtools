// Explicit formation of new or reformed traditions with parent provenance.
// No automatic judgment of doctrines; no implied conversion of followers.
export function branchTraditions({traditions,proposals,maxNew=1000}){
 const tag=v=>typeof v==="string"&&v.length>0,qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(traditions)||traditions.length>10000||!Array.isArray(proposals)||proposals.length>10000||!qty(maxNew))throw Error("invalid tradition branches");
 const rows=new Map(),opening=new Set(),ids=new Set(),receipts=[];
 function traits(list){if(!Array.isArray(list)||list.length>1000||!list.every(tag)||new Set(list).size!==list.length)throw Error("invalid tradition traits");return [...list]}
 for(const t of traditions){if(!t||!tag(t.id)||rows.has(t.id)||!Array.isArray(t.parents)||t.parents.length>1000||!t.parents.every(tag)||new Set(t.parents).size!==t.parents.length||!qty(t.founded))throw Error("invalid tradition");rows.set(t.id,{...t,parents:[...t.parents],traits:traits(t.traits)});opening.add(t.id)}
 for(const t of rows.values())if(t.parents.some(id=>!opening.has(id)||id===t.id))throw Error("invalid tradition parent");
 // Check that existing provenance is acyclic.
 const indegree=new Map([...rows].map(([id,t])=>[id,t.parents.length])),children=new Map([...rows.keys()].map(id=>[id,[]])),queue=[];
 for(const t of rows.values())for(const p of t.parents)children.get(p).push(t.id);
 for(const [id,n] of indegree)if(!n)queue.push(id);
 for(let i=0;i<queue.length;i++)for(const id of children.get(queue[i])){const n=indegree.get(id)-1;indegree.set(id,n);if(!n)queue.push(id)}
 if(queue.length!==rows.size)throw Error("cyclic tradition provenance");
 let added=0;
 for(const p of proposals){
  if(!p||!tag(p.id)||ids.has(p.id)||!tag(p.newId)||!Array.isArray(p.parents)||p.parents.length>1000||!p.parents.every(id=>opening.has(id))||new Set(p.parents).size!==p.parents.length||!qty(p.founded)||!qty(p.support)||!qty(p.minimum)||!p.minimum||typeof p.approved!=="boolean")throw Error("invalid branch proposal");ids.add(p.id);const ts=traits(p.traits);
  const status=rows.has(p.newId)?"exists":!p.approved?"not_approved":p.support<p.minimum?"support":p.parents.some(id=>rows.get(id).founded>p.founded)?"chronology":added>=maxNew?"budget":"founded";
  if(status==="founded"){rows.set(p.newId,{id:p.newId,parents:[...p.parents],traits:ts,founded:p.founded});added++}receipts.push({id:p.id,status});
 }
 return {traditions:[...rows.values()],receipts,added};
}
