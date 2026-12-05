// Discrete triangle contact audit; excludes shared welded vertices.
export function auditTriangleContacts({vertices,faces,weldIds=null,epsilon=1e-8,maxChecks=1000000,maxHits=1000}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6),u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(vertices)||vertices.length>200000||!vertices.every(vec)||!Array.isArray(faces)||faces.length>200000||!Number.isFinite(epsilon)||epsilon<=0||epsilon>.01||!u(maxChecks)||!u(maxHits)||maxHits>10000||weldIds!==null&&(!Array.isArray(weldIds)||weldIds.length!==vertices.length||weldIds.some(x=>!u(x))))throw Error("invalid triangle audit");
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const rows=faces.map((f,id)=>{
  if(!Array.isArray(f)||f.length!==3||f.some(i=>!u(i)||i>=vertices.length)||new Set(f).size!==3)throw Error("invalid face");
  const p=f.map(i=>vertices[i]),e=p.map((v,i)=>sub(p[(i+1)%3],v)),n=cross(e[0],e[1]),length=Math.hypot(...n);
  if(length<=epsilon*epsilon)throw Error("degenerate face");
  return {id,p,e,n:n.map(v=>v/length),w:f.map(i=>weldIds===null?i:weldIds[i]),min:[0,1,2].map(k=>Math.min(...p.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...p.map(v=>v[k])))};
 }).sort((a,b)=>a.min[0]-b.min[0]||a.id-b.id);
 function overlaps(a,b){
  // Separating axes for 3D triangles, including in-plane edge normals for coplanar triangles.
  const axes=[a.n,b.n,...a.e.flatMap(x=>b.e.map(y=>cross(x,y))),...a.e.map(x=>cross(a.n,x)),...b.e.map(x=>cross(b.n,x))];
  for(const d of axes){const length=Math.hypot(...d);if(length<=1e-15)continue;const axis=d.map(v=>v/length),ap=a.p.map(p=>dot(p,axis)),bp=b.p.map(p=>dot(p,axis));if(Math.max(...ap)<Math.min(...bp)-epsilon||Math.max(...bp)<Math.min(...ap)-epsilon)return false}
  return true;
 }
 const hits=[];let checks=0,narrow=0;
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];if(b.min[0]>a.max[0]+epsilon)break;
  if(checks>=maxChecks)return {status:"budget",hits,checks,narrow};checks++;
  if(a.w.some(w=>b.w.includes(w))||[1,2].some(k=>a.max[k]<b.min[k]-epsilon||b.max[k]<a.min[k]-epsilon))continue;
  narrow++;if(overlaps(a,b)){if(hits.length>=maxHits)return {status:"hit_limit",hits,checks,narrow};hits.push([Math.min(a.id,b.id),Math.max(a.id,b.id)])}
 }
 return {status:"complete",ok:hits.length===0,hits,checks,narrow};
}
