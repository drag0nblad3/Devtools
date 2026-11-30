// Conservative AABB frustum classification, positive plane half-spaces inside.
// No camera convention assumptions or occlusion claims.
export function classifyVisibility({planes,objects,maxChecks=1000000}){
 if(!Array.isArray(planes)||!planes.length||planes.length>32||!Array.isArray(objects)||objects.length>1000000||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid visibility query");
 const vec=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e12);
 for(const p of planes)if(!p||!vec(p.normal)||Math.hypot(...p.normal)===0||!Number.isFinite(p.offset)||Math.abs(p.offset)>1e24)throw Error("invalid plane");
 const ids=new Set();for(const o of objects){if(!o||typeof o.id!=="string"||!o.id||ids.has(o.id)||!vec(o.min)||!vec(o.max)||o.min.some((v,i)=>v>o.max[i]))throw Error("invalid bounds");ids.add(o.id)}
 const visible=[],outside=[],inside=[];let checks=0;
 for(let i=0;i<objects.length;i++){
  const o=objects[i];let fully=true,rejected=false;
  for(const p of planes){
   if(checks>=maxChecks)return {status:"budget",visible,outside,inside,pending:objects.slice(i).map(x=>x.id),checks};
   checks++;let lo=p.offset,hi=p.offset;
   for(let k=0;k<3;k++){const a=p.normal[k]*o.min[k],b=p.normal[k]*o.max[k];lo+=Math.min(a,b);hi+=Math.max(a,b)}
   if(hi<0){outside.push(o.id);rejected=true;break}if(lo<0)fully=false;
  }
  if(!rejected){visible.push(o.id);if(fully)inside.push(o.id)}
 }
 return {status:"complete",visible,outside,inside,pending:[],checks};
}
