// Incremental asset build planning using explicit input and tool revisions.
// Outputs are proposed jobs only, not file writes or cache admission.
const tag=v=>typeof v==="string"&&v.length>0&&v.length<=160,cmp=(a,b)=>a<b?-1:a>b?1:0;
export function planAssetBuild({jobs,previous=[],maxJobs=10000,maxEdges=100000}){
 if(!Array.isArray(jobs)||!Array.isArray(previous)||!Number.isSafeInteger(maxJobs)||maxJobs<0||maxJobs>100000||jobs.length>maxJobs||previous.length>maxJobs||!Number.isSafeInteger(maxEdges)||maxEdges<0||maxEdges>1000000)throw Error("invalid asset build");
 const by=new Map(),dependents=new Map(),indegree=new Map(),old=new Map();let edges=0;
 for(const r of previous){if(!r||!tag(r.id)||old.has(r.id)||!tag(r.inputRevision)||!tag(r.toolRevision)||!Array.isArray(r.dependencies)||!r.dependencies.every(tag)||new Set(r.dependencies).size!==r.dependencies.length||typeof r.outputPresent!=="boolean")throw Error("invalid build receipt");old.set(r.id,r)}
 for(const j of jobs){if(!j||!tag(j.id)||by.has(j.id)||!tag(j.inputRevision)||!tag(j.toolRevision)||!Array.isArray(j.dependencies??[])||!(j.dependencies??[]).every(tag)||new Set(j.dependencies??[]).size!==(j.dependencies??[]).length)throw Error("invalid build job");const deps=[...(j.dependencies??[])].sort(cmp);edges+=deps.length;if(edges>maxEdges)return {status:"budget"};by.set(j.id,{...j,dependencies:deps});indegree.set(j.id,deps.length);dependents.set(j.id,[])}
 for(const j of by.values())for(const d of j.dependencies){if(!by.has(d)||d===j.id)throw Error("unknown build dependency");dependents.get(d).push(j.id)}
 const queue=[...by.keys()].filter(k=>!indegree.get(k)).sort(cmp),dirty=new Set(),build=[],reuse=[];
 for(let i=0;i<queue.length;i++){
  const k=queue[i],j=by.get(k),r=old.get(k),reasons=[];
  if(!r||!r.outputPresent)reasons.push("missing_output");
  if(r&&r.inputRevision!==j.inputRevision)reasons.push("input_changed");
  if(r&&r.toolRevision!==j.toolRevision)reasons.push("tool_changed");
  if(r&&JSON.stringify([...r.dependencies].sort(cmp))!==JSON.stringify(j.dependencies))reasons.push("dependencies_changed");
  if(j.dependencies.some(d=>dirty.has(d)))reasons.push("upstream_changed");
  if(reasons.length){dirty.add(k);build.push({id:k,reasons})}else reuse.push(k);
  for(const d of dependents.get(k).sort(cmp)){indegree.set(d,indegree.get(d)-1);if(!indegree.get(d))queue.push(d)}
 }
 if(queue.length!==by.size)return {status:"cycle",unresolved:[...by.keys()].filter(k=>indegree.get(k)>0).sort(cmp)};
 return {status:"planned",build,reuse,removed:[...old.keys()].filter(k=>!by.has(k)).sort(cmp)};
}
