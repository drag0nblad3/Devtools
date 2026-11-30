// Open, terrain-height-aware ribbon surface in x,y,z coordinates.
// Mitered joins; tight or reversing corners rejected rather than silently folded.
export function buildRouteRibbon({points,width,uvScale=1,maxMiter=3}){
 if(!Array.isArray(points)||points.length<2||points.length>100000||!Number.isFinite(uvScale)||uvScale<=0||!Number.isFinite(maxMiter)||maxMiter<1||maxMiter>100)throw Error("invalid ribbon settings");
 const widths=typeof width==="number"?new Array(points.length).fill(width):width;
 if(widths?.length!==points.length||points.some(p=>!Array.isArray(p)||p.length!==3||p.some(x=>!Number.isFinite(x)||Math.abs(x)>1e12)))throw Error("invalid ribbon points");
 for(const w of widths)if(!Number.isFinite(w)||w<=0||w>1e9)throw Error("invalid ribbon width");
 const normals=[],lengths=[];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
  if(len<=1e-9)throw Error("zero horizontal segment");
  normals.push([-dz/len,dx/len]);lengths.push(len);
 }
 const vertices=[],faces=[],uv=[],smooth=[];let distance=0;
 for(let i=0;i<points.length;i++){
  const p=points[i],a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)],mx=a[0]+b[0],mz=a[1]+b[1],l=Math.hypot(mx,mz);
  if(l<1e-8)throw Error("reversing route");
  const nx=mx/l,nz=mz/l,dot=nx*b[0]+nz*b[1],m=1/dot;
  if(m>maxMiter)throw Error("miter limit exceeded");
  const half=widths[i]*.5*m;
  vertices.push([p[0]+nx*half,p[1],p[2]+nz*half],[p[0]-nx*half,p[1],p[2]-nz*half]);
  if(i)distance+=lengths[i-1];uv.push([0,distance/uvScale],[1,distance/uvScale]);
  if(!Number.isFinite(distance/uvScale))throw Error("uv overflow");
  if(i){
   const k=2*i;
   for(const f of [[k-2,k,k-1],[k-1,k,k+1]]){
    const [u,v,w]=f.map(j=>vertices[j]),up=(v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2]);
    if(!(up>0))throw Error("folded ribbon segment");
    faces.push(f);smooth.push(1);
   }
  }
 }
 return {vertices,faces,uv,smooth,length:distance};
}
