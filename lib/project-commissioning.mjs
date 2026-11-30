// Convert completed project receipts into uniquely identified capital assets.
// Replay protection uses the persistent commissioned project IDs.
export function commissionProjects({assets,commissioned=[],projects,requests,maxNew=100000}){
 const tag=x=>typeof x==="string"&&x.length>0,qty=x=>Number.isSafeInteger(x)&&x>=0,unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
 if(!Array.isArray(assets)||assets.length>100000||!Array.isArray(commissioned)||commissioned.length>1000000||!Array.isArray(projects)||projects.length>100000||!Array.isArray(requests)||requests.length>100000||!qty(maxNew))throw Error("invalid commissioning");
 const rows=new Map(),ps=new Map(),used=new Set(commissioned),ids=new Set(),receipts=[];
 if(used.size!==commissioned.length||!commissioned.every(tag))throw Error("invalid commissioned history");
 for(const a of assets){if(!a||!tag(a.id)||rows.has(a.id))throw Error("invalid existing asset");rows.set(a.id,{...a})}
 for(const p of projects){if(!p||!tag(p.id)||ps.has(p.id)||!Array.isArray(p.stages)||!p.stages.length||!qty(p.stage)||p.stage>p.stages.length||!qty(p.progress)||p.stage===p.stages.length&&p.progress!==0)throw Error("invalid completed project state");ps.set(p.id,p)}
 let created=0;
 for(const q of requests){if(!q||!tag(q.id)||ids.has(q.id)||!ps.has(q.project)||!q.asset||!tag(q.asset.id)||!tag(q.asset.owner)||!qty(q.asset.capacity)||!unit(q.asset.condition)||typeof q.approved!=="boolean")throw Error("invalid commissioning request");ids.add(q.id);
  const p=ps.get(q.project),status=used.has(p.id)?"already_commissioned":!q.approved?"authority":p.stage!==p.stages.length?"incomplete":rows.has(q.asset.id)?"asset_exists":created>=maxNew?"budget":"commissioned";
  if(status==="commissioned"){rows.set(q.asset.id,{...q.asset,project:p.id});used.add(p.id);created++}receipts.push({id:q.id,status,asset:status==="commissioned"?q.asset.id:null});
 }
 return {assets:[...rows.values()],commissioned:[...used],receipts,created};
}
