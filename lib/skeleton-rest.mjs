// Parent-first glTF TRS rest transforms and inverse bind matrices.
// Column-major affine math, positive nonzero local scale only.
export function buildSkeletonRest({bones}){
 const v=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite),t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(bones)||!bones.length||bones.length>65535)throw Error("invalid skeleton");
 const map=new Map(),nodes=[],matrices=[],inverseBindMatrices=[],roots=[];
 const mul=(a,b)=>Array.from({length:16},(_,i)=>{const row=i%4,col=i>>2;return a[row]*b[col*4]+a[4+row]*b[col*4+1]+a[8+row]*b[col*4+2]+a[12+row]*b[col*4+3]});
 function inverse(m){const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],i=m[10],det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);if(!Number.isFinite(det)||Math.abs(det)<1e-18)throw Error("singular rest matrix");const r=[(e*i-f*h)/det,(f*g-d*i)/det,(d*h-e*g)/det,0,(c*h-b*i)/det,(a*i-c*g)/det,(b*g-a*h)/det,0,(b*f-c*e)/det,(c*d-a*f)/det,(a*e-b*d)/det,0,0,0,0,1];for(let k=0;k<3;k++)r[12+k]=-(r[k]*m[12]+r[4+k]*m[13]+r[8+k]*m[14]);return r}
 for(const b of bones){if(!b||!t(b.id)||map.has(b.id)||!v(b.translation,3)||b.parent!==null&&!map.has(b.parent)||!v(b.rotation??[0,0,0,1],4)||!v(b.scale??[1,1,1],3)||(b.scale??[1,1,1]).some(x=>x<=0))throw Error("invalid bone TRS");
  const q=b.rotation??[0,0,0,1],length=Math.hypot(...q);if(length<1e-12||!Number.isFinite(length))throw Error("invalid rotation");const rotation=q.map(x=>x/length),[x,y,z,w]=rotation,[sx,sy,sz]=b.scale??[1,1,1],translation=b.translation.slice();
  const local=[(1-2*y*y-2*z*z)*sx,(2*x*y+2*z*w)*sx,(2*x*z-2*y*w)*sx,0,(2*x*y-2*z*w)*sy,(1-2*x*x-2*z*z)*sy,(2*y*z+2*x*w)*sy,0,(2*x*z+2*y*w)*sz,(2*y*z-2*x*w)*sz,(1-2*x*x-2*y*y)*sz,0,...translation,1];
  const index=nodes.length,parent=b.parent===null?null:map.get(b.parent),world=parent===null?local:mul(matrices[parent],local),inv=inverse(world);
  if(!world.every(n=>Number.isFinite(Math.fround(n)))||!inv.every(n=>Number.isFinite(Math.fround(n))))throw Error("rest matrix overflow");map.set(b.id,index);nodes.push({name:b.id,translation,rotation,scale:[sx,sy,sz]});matrices.push(world);inverseBindMatrices.push(inv);if(parent===null)roots.push(index);else (nodes[parent].children??=[]).push(index)
 }
 return {nodes,matrices,inverseBindMatrices,roots};
}
