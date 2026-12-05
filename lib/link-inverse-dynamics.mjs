// See docs/locomotion-performance.md.
export function inverseLinkDynamics({links,gravity=[0,-9.8,0],maxChecks=100000}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e8);
 if(!Array.isArray(links)||!links.length||links.length>256||!v(gravity)||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid dynamics");
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const rows=new Map(),order=[];let checks=0;
 for(const l of links){
  if(typeof l?.id!=="string"||!l.id||rows.has(l.id)||l.parent!==null&&!rows.has(l.parent)||![l.center,l.joint,l.acceleration,l.angularVelocity,l.angularAcceleration].every(v)||!Number.isFinite(l.mass)||l.mass<=0||l.mass>1e6||!Array.isArray(l.inertia)||l.inertia.length!==3||!l.inertia.every(v)||!Array.isArray(l.loads)||l.loads.length>128)throw Error("invalid link or parent order");
  const I=l.inertia;if(I[0][0]<=0||I[1][1]<=0||I[2][2]<=0||I.some((r,i)=>r.some((x,j)=>Math.abs(x-I[j][i])>1e-8))||I[0][0]*I[1][1]-I[0][1]**2<=0||dot(I[0],cross(I[1],I[2]))<=0)throw Error("inertia must be symmetric positive definite");
  if(l.parent!==null&&(!v(l.axis)||Math.abs(Math.hypot(...l.axis)-1)>1e-6||!Number.isFinite(l.maxTorque)||l.maxTorque<0))throw Error("invalid hinge");
  if(checks+l.loads.length+1>maxChecks)return {status:"budget",joints:[],roots:[],checks};checks+=l.loads.length+1;
  const mv=x=>I.map(r=>dot(r,x));let force=mul(sub(l.acceleration,gravity),l.mass),moment=add(mv(l.angularAcceleration),cross(l.angularVelocity,mv(l.angularVelocity)));
  for(const a of l.loads){if(!v(a?.position)||!v(a.force)||!v(a.torque??[0,0,0]))throw Error("invalid external wrench");force=sub(force,a.force);moment=sub(moment,add(cross(sub(a.position,l.center),a.force),a.torque??[0,0,0]))}
  rows.set(l.id,{l,force,moment:add(moment,cross(sub(l.center,l.joint),force))});order.push(l.id);
 }
 const joints=[],roots=[];
 for(const id of [...order].reverse()){const r=rows.get(id),l=r.l;if(!r.force.every(Number.isFinite)||!r.moment.every(Number.isFinite))throw Error("dynamics overflow");
  if(l.parent===null)roots.push({id,force:r.force,moment:r.moment});
  else{const torque=dot(l.axis,r.moment),p=rows.get(l.parent);joints.push({id,torque,withinLimit:Math.abs(torque)<=l.maxTorque,force:r.force,moment:r.moment});p.force=add(p.force,r.force);p.moment=add(p.moment,add(r.moment,cross(sub(l.joint,p.l.joint),r.force)))}
 }
 return {status:"complete",withinLimits:joints.every(j=>j.withinLimit),joints:joints.reverse(),roots:roots.reverse(),checks};
}
