// See docs/articulated-locomotion.md.
export function limitJointContactLoads({contacts,joints}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6);
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
 if(!Array.isArray(contacts)||contacts.length>32||!Array.isArray(joints)||joints.length>128)throw Error("invalid joint load model");
 const by=new Map(),caps=new Map(),rows=[];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 for(const c of contacts){
  if(!id(c?.id)||by.has(c.id)||!vec(c.position)||!Number.isFinite(c.maxForce)||c.maxForce<0||c.maxForce>1e9||!Array.isArray(c.directions)||!c.directions.length||c.directions.length>16||c.directions.some(d=>!vec(d)||Math.abs(Math.hypot(...d)-1)>1e-6))throw Error("invalid contact");
  by.set(c.id,c);caps.set(c.id,c.maxForce);
 }
 const ids=new Set();
 for(const j of joints){
  if(!id(j?.id)||ids.has(j.id)||!vec(j.position)||!vec(j.axis)||Math.abs(Math.hypot(...j.axis)-1)>1e-6||!Number.isFinite(j.maxTorque)||j.maxTorque<0||j.maxTorque>1e9||!Number.isFinite(j.reserve)||j.reserve<0||j.reserve>j.maxTorque||!Array.isArray(j.contacts)||j.contacts.length>32||new Set(j.contacts).size!==j.contacts.length||j.contacts.some(k=>!by.has(k)))throw Error("invalid joint");
  ids.add(j.id);const coefficients=j.contacts.map(k=>{const c=by.get(k),r=c.position.map((v,i)=>v-j.position[i]);return {id:k,lever:Math.max(...c.directions.map(d=>Math.abs(dot(j.axis,cross(r,d)))))}});
  const active=coefficients.filter(c=>c.lever>0),available=j.maxTorque-j.reserve;
  for(const c of active)caps.set(c.id,Math.min(caps.get(c.id),available/active.length/c.lever));
  rows.push({id:j.id,available,coefficients});
 }
 return {contacts:contacts.map(c=>({...c,maxForce:caps.get(c.id)})),joints:rows};
}
export function auditJointContactLoads({loads,joints,tolerance=1e-8}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 if(!Array.isArray(loads)||loads.length>32||!Array.isArray(joints)||joints.length>128||!Number.isFinite(tolerance)||tolerance<0)throw Error("invalid audit");
 const by=new Map();for(const l of loads){if(typeof l?.id!=="string"||by.has(l.id)||!vec(l.position)||!vec(l.force))throw Error("invalid load");by.set(l.id,l)}
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const rows=joints.map(j=>{if(!vec(j.position)||!vec(j.axis)||Math.abs(Math.hypot(...j.axis)-1)>1e-6||!Array.isArray(j.contacts)||new Set(j.contacts).size!==j.contacts.length||!Number.isFinite(j.maxTorque)||!Number.isFinite(j.reserve)||j.reserve<0||j.reserve>j.maxTorque||j.contacts.some(k=>!by.has(k)))throw Error("invalid joint audit");
  const torque=j.contacts.reduce((s,k)=>{const l=by.get(k);return s+dot(j.axis,cross(l.position.map((v,i)=>v-j.position[i]),l.force))},0),available=j.maxTorque-j.reserve;
  return {id:j.id,torque,available,ok:Math.abs(torque)<=available+tolerance};
 });
 return {ok:rows.every(r=>r.ok),joints:rows};
}
