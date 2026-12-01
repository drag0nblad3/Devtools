// Build a render-only reduced heightfield from a full-resolution chunk mesh.
// Every exterior lattice edge is preserved; interior tile edges share endpoints.
// Collision must use the original full resolution or a separate validated policy.
export function reduceHeightfieldMesh(mesh,{step=4,maxTriangles=1000000}={}){
 const q=Number.isSafeInteger;
 if(!mesh||mesh.status!=="complete"||!q(mesh.columns)||!q(mesh.rows)||mesh.columns<2||mesh.rows<2||mesh.columns*mesh.rows>300000||!q(step)||step<1||step>512||!q(maxTriangles)||maxTriangles<0)throw Error("invalid terrain LOD");
 const {columns:w,rows:h}=mesh, n=w*h, vectors=(a,k)=>Array.isArray(a)&&a.length===n&&a.every(p=>Array.isArray(p)&&p.length===k&&p.every(Number.isFinite));
 if(!vectors(mesh.vertices,3)||!vectors(mesh.normals,3)||!vectors(mesh.uv,2))throw Error("invalid terrain lattice");
 const vertices=[],normals=[],uv=[],faces=[],used=new Map();
 function vertex(x,y){
  const key=y*w+x;
  if(!used.has(key)){used.set(key,vertices.length);vertices.push(mesh.vertices[key].slice());normals.push(mesh.normals[key].slice());uv.push(mesh.uv[key].slice())}
  return used.get(key)
 }
 function center(x0,y0,x1,y1){
  const x=(x0+x1)/2,y=(y0+y1)/2,l=Math.floor(x),r=Math.ceil(x),t=Math.floor(y),b=Math.ceil(y),fx=x-l,fy=y-t;
  const mix=(a,k)=>Array.from({length:k},(_,i)=>(a[t*w+l][i]*(1-fx)+a[t*w+r][i]*fx)*(1-fy)+(a[b*w+l][i]*(1-fx)+a[b*w+r][i]*fx)*fy);
  const normal=mix(mesh.normals,3),len=Math.hypot(...normal);
  if(!Number.isFinite(len)||len===0)throw Error("invalid interpolated normal");
  const id=vertices.length;vertices.push(mix(mesh.vertices,3));normals.push(normal.map(v=>v/len));uv.push(mix(mesh.uv,2));return id
 }
 for(let y0=0;y0<h-1;y0+=step)for(let x0=0;x0<w-1;x0+=step){
  const x1=Math.min(w-1,x0+step),y1=Math.min(h-1,y0+step);
  if(x1-x0===1&&y1-y0===1){
   if(faces.length+2>maxTriangles)return {status:"budget"};
   const a=vertex(x0,y0),b=vertex(x1,y0),d=vertex(x0,y1),e=vertex(x1,y1);faces.push([a,d,b],[b,d,e]);continue
  }
  // Positive-Y orientation: down left, across bottom, up right, across top.
  const ring=[vertex(x0,y0)];
  if(x0===0)for(let y=y0+1;y<y1;y++)ring.push(vertex(x0,y));
  ring.push(vertex(x0,y1));
  if(y1===h-1)for(let x=x0+1;x<x1;x++)ring.push(vertex(x,y1));
  ring.push(vertex(x1,y1));
  if(x1===w-1)for(let y=y1-1;y>y0;y--)ring.push(vertex(x1,y));
  ring.push(vertex(x1,y0));
  if(y0===0)for(let x=x1-1;x>x0;x--)ring.push(vertex(x,y0));
  if(faces.length+ring.length>maxTriangles)return {status:"budget"};
  const c=center(x0,y0,x1,y1);for(let i=0;i<ring.length;i++)faces.push([c,ring[i],ring[(i+1)%ring.length]])
 }
 return {status:"complete",chunk:mesh.chunk?.slice(),step,vertices,normals,uv,faces,sourceTriangles:2*(w-1)*(h-1)};
}
