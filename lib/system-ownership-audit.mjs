// Explicit ownership declarations, not speculative inference from names.
export function auditSystemOwnership({systems,resources,maxEdges=100000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!Array.isArray(systems)||systems.length>10000||!Array.isArray(resources)||resources.length>100000||!Number.isSafeInteger(maxEdges)||maxEdges<0)throw Error("invalid ownership audit");
 const by=new Map(),writers=new Map(),rows=new Map(),issues=[];let edges=0;
 for(const r of resources){if(!id(r?.id)||by.has(r.id)||!["owned","external"].includes(r.kind))throw Error("invalid resource");by.set(r.id,r);writers.set(r.id,[])}
 for(const s of systems){if(!id(s?.id)||rows.has(s.id)||!Array.isArray(s.reads)||!Array.isArray(s.writes)||!Array.isArray(s.depends)||[s.reads,s.writes,s.depends].some(a=>new Set(a).size!==a.length||a.some(k=>!id(k))))throw Error("invalid system declaration");rows.set(s.id,s)}
 for(const s of rows.values()){
  for(const k of [...s.reads,...s.writes,...s.depends])if(++edges>maxEdges)return {status:"budget",issues:[],edges:maxEdges};
  for(const k of s.writes){if(!by.has(k))issues.push({kind:"unknown_write",system:s.id,resource:k});else writers.get(k).push(s.id)}
  for(const k of s.reads)if(!by.has(k))issues.push({kind:"unknown_read",system:s.id,resource:k});
 }
 const degree=new Map([...rows.keys()].map(k=>[k,0])),children=new Map([...rows.keys()].map(k=>[k,[]]));
 for(const s of rows.values())for(const k of s.depends){if(!rows.has(k)){issues.push({kind:"unknown_dependency",system:s.id,dependency:k});continue}degree.set(s.id,degree.get(s.id)+1);children.get(k).push(s.id)}
 for(const [k,r] of by){const w=writers.get(k);if(r.kind==="owned"&&w.length!==1||r.kind==="external"&&w.length!==0)issues.push({kind:r.kind==="external"?"external_write":w.length===0?"missing_owner":"multiple_owners",resource:k,writers:[...w].sort()})}
 const ready=[...rows.keys()].filter(k=>degree.get(k)===0).sort();for(let i=0;i<ready.length;i++)for(const child of children.get(ready[i]).sort()){const n=degree.get(child)-1;degree.set(child,n);if(n===0)ready.push(child)}
 if(ready.length!==rows.size)issues.push({kind:"cycle_or_blocked_by_cycle",systems:[...rows.keys()].filter(k=>degree.get(k)>0).sort()});
 return {status:"complete",ok:issues.length===0,issues,order:ready,edges,owners:Object.fromEntries([...writers].map(([k,w])=>[k,w.length===1?w[0]:null]))};
}
