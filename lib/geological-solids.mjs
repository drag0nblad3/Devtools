// Signed distance proxies for rock, cavities and veins. World coordinates x,y,z.
// Negative distance means inside. CSG distances are conservative proxies.
export function createGeologicalSolids({surface,features=[]}){
 if(typeof surface!=="function"||!Array.isArray(features)||features.length>100000)throw Error("invalid solids");
 const vec=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9);
 const ids=new Set();
 const fs=features.map(f=>{
  if(!f||typeof f.id!=="string"||!f.id||ids.has(f.id)||!["cavity","vein","intrusion"].includes(f.kind)||!vec(f.from)||!vec(f.to)||!Number.isFinite(f.radius)||f.radius<=0||f.radius>1e8||f.kind!=="cavity"&&(typeof f.material!=="string"||!f.material))throw Error("invalid solid feature");
  ids.add(f.id);return {...f,from:f.from.slice(),to:f.to.slice()};
 }).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 function sample(p){
  if(!vec(p))throw Error("invalid point");
  const s=surface(p[0],p[2]);if(!Number.isFinite(s))throw Error("invalid surface");
  let distance=p[1]-s,material=null,feature=null,closest=Infinity;
  for(const f of fs){
   const d=f.to.map((v,i)=>v-f.from[i]),q=p.map((v,i)=>v-f.from[i]),l=d.reduce((a,v)=>a+v*v,0);
   const t=l?Math.max(0,Math.min(1,q.reduce((a,v,i)=>a+v*d[i],0)/l)):0;
   const sd=Math.hypot(...q.map((v,i)=>v-t*d[i]))-f.radius;
   if(f.kind==="cavity")distance=Math.max(distance,-sd);
   else if(sd<=0&&sd<closest){closest=sd;material=f.material;feature=f.id}
  }
  return {distance,solid:distance<0,material:distance<0?material:null,feature:distance<0?feature:null};
 }
 return {sample};
}
