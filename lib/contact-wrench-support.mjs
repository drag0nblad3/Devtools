// Caller-authorized contact directions; bounded projected least squares, no dynamic integration.
export function solveContactWrench({center,contacts,force,torque=[0,0,0],tolerance=.01,torqueScale=1,maxIterations=4000,maxChecks=2000000,warmStart=[]}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9),u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!vec(center)||!vec(force)||!vec(torque)||!Array.isArray(contacts)||contacts.length>32||!Number.isFinite(tolerance)||tolerance<=0||!Number.isFinite(torqueScale)||torqueScale<=0||torqueScale>1e6||!u(maxIterations)||maxIterations>20000||!u(maxChecks))throw Error("invalid contact wrench");
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 if(!Array.isArray(warmStart)||warmStart.length>32)throw Error("invalid warm start");
 const seeds=new Map();for(const s of warmStart){if(typeof s?.id!=="string"||seeds.has(s.id)||!Array.isArray(s.coefficients)||s.coefficients.length>16||s.coefficients.some(v=>!Number.isFinite(v)||v<0||v>1e9))throw Error("invalid warm coefficients");seeds.set(s.id,s.coefficients)}
 const columns=[],groups=[],ids=new Set(),target=[...force,...torque.map(v=>v*torqueScale)];
 for(const c of contacts){
  if(typeof c?.id!=="string"||!c.id||ids.has(c.id)||!vec(c.position)||!Number.isFinite(c.maxForce)||c.maxForce<0||c.maxForce>1e9||!Array.isArray(c.directions)||!c.directions.length||c.directions.length>16||c.directions.some(d=>!vec(d)||Math.abs(Math.hypot(...d)-1)>1e-6))throw Error("invalid force contact");
  ids.add(c.id);const offset=c.position.map((v,i)=>v-center[i]),start=columns.length;
  for(const d of c.directions)columns.push([...d,...cross(offset,d).map(v=>v*torqueScale)]);
  groups.push({id:c.id,start,end:columns.length,cap:c.maxForce});
 }
 const residual=x=>{const r=target.map(v=>-v);for(let j=0;j<columns.length;j++)for(let k=0;k<6;k++)r[k]+=columns[j][k]*x[j];return r};
 const cost=columns.length*12;let checks=0,iteration=0,x=Array(columns.length).fill(0);
 const lipschitz=columns.reduce((s,c)=>s+dot(c,c),0);
 if(!Number.isFinite(lipschitz))throw Error("wrench scale overflow");
 // Euclidean projection onto nonnegative simplex with sum <= each contact's cap.
 function project(v,cap){
  const positive=v.map(a=>Math.max(0,a));if(positive.reduce((s,a)=>s+a,0)<=cap)return positive;
  if(cap===0)return v.map(()=>0);
  const sorted=[...v].sort((a,b)=>b-a);let sum=0,theta=0;
  for(let i=0;i<sorted.length;i++){sum+=sorted[i];const candidate=(sum-cap)/(i+1);if(i===sorted.length-1||candidate>=sorted[i+1]){theta=candidate;break}}
  return v.map(a=>Math.max(0,a-theta));
 }
 // Reproject even unchanged IDs: new directions/caps and center are authoritative.
 for(const g of groups){const seed=seeds.get(g.id);if(seed?.length===g.end-g.start){const p=project(seed,g.cap);for(let j=0;j<p.length;j++)x[g.start+j]=p[j]}}
 let r=residual(x),status="unresolved";
 for(;iteration<maxIterations&&Math.hypot(...r)>tolerance&&lipschitz>0;iteration++){
  if(cost>maxChecks-checks){status="budget";break}checks+=cost;
  const v=x.map((a,j)=>a-dot(columns[j],r)/lipschitz);
  for(const g of groups){const p=project(v.slice(g.start,g.end),g.cap);for(let j=0;j<p.length;j++)v[g.start+j]=p[j]}
  x=v;r=residual(x);
 }
 if(Math.hypot(...r)<=tolerance)status="complete";
 return {status,iterations:iteration,checks,forceError:Math.hypot(...r.slice(0,3)),torqueError:Math.hypot(...r.slice(3))/torqueScale,contacts:groups.map(g=>({id:g.id,coefficients:x.slice(g.start,g.end),force:[0,1,2].map(k=>x.slice(g.start,g.end).reduce((s,a,i)=>s+a*columns[g.start+i][k],0))}))};
}
export function contactFrictionRays({normal,friction,grip=false}){
 if(!Array.isArray(normal)||normal.length!==3||normal.some(v=>!Number.isFinite(v))||Math.abs(Math.hypot(...normal)-1)>1e-6||!Number.isFinite(friction)||friction<0||friction>10||typeof grip!=="boolean")throw Error("invalid friction cone");
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n)};
 const t=norm(cross(normal,Math.abs(normal[1])<.9?[0,1,0]:[1,0,0])),b=cross(normal,t),rays=[];
 for(const sign of grip?[1,-1]:[1]){
  const n=normal.map(v=>v*sign);rays.push(n);
  if(friction>0)for(const tangent of [t,b,t.map(v=>-v),b.map(v=>-v)])rays.push(norm(n.map((v,i)=>v+friction*tangent[i])));
 }
 return rays;
}
