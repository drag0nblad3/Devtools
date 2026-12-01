// Construct a tangent frame from a confirmed surface hit. No ray casting or
// projection over neighboring triangles. Consumer chooses mesh/material.
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const n=Math.hypot(...v);if(n<1e-12||!Number.isFinite(n))throw Error("invalid decal axis");return v.map(x=>x/n)};
export function surfaceDecal({point,normal,heading=null,width=1,height=1,offset=.002,angle=0}){
 if(!vec(point)||!vec(normal)||heading!==null&&!vec(heading)||![width,height,offset,angle].every(Number.isFinite)||width<=0||height<=0||offset<0)throw Error("invalid decal");
 const n=norm(normal),axis=heading??(Math.abs(n[1])<.9?[0,1,0]:[1,0,0]);let t=axis.map((v,i)=>v-dot(axis,n)*n[i]);
 if(Math.hypot(...t)<1e-10){const a=Math.abs(n[1])<.9?[0,1,0]:[1,0,0];t=a.map((v,i)=>v-dot(a,n)*n[i])}
 t=norm(t);const b=cross(n,t),c=Math.cos(angle),s=Math.sin(angle),u=t.map((v,i)=>v*c+b[i]*s),v=b.map((x,i)=>x*c-t[i]*s),center=point.map((x,i)=>x+n[i]*offset);
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,d])=>center.map((x,i)=>x+a*u[i]*width/2+d*v[i]*height/2));
 if(!corners.every(vec))throw Error("decal overflow");
 return {center,normal:n,tangent:u,bitangent:v,corners,uv:[[0,0],[1,0],[1,1],[0,1]],indices:[0,1,2,0,2,3]};
}
