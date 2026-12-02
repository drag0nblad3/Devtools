// Flat annular sectors on a confirmed local tangent plane. Useful for
// targeting, progress arcs and selection; not a rules range/LOS calculation.
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const n=Math.hypot(...v);if(!Number.isFinite(n)||n<1e-12)throw Error("invalid ring normal");return v.map(x=>x/n)};
export function selectionRing({center=[0,0,0],normal=[0,1,0],radius=1,width=.1,start=0,sweep=Math.PI*2,segments=48,maxSegments=1024}={}){
 if(!vec(center)||!vec(normal)||![radius,width,start,sweep].every(Number.isFinite)||radius<=0||width<=0||width>=radius*2||sweep<=0||sweep>Math.PI*2||!Number.isSafeInteger(segments)||segments<3||!Number.isSafeInteger(maxSegments)||maxSegments<0||maxSegments>100000)throw Error("invalid selection ring");
 if(segments>maxSegments)return {status:"budget",vertices:[],indices:[]};
 const n=norm(normal),a=Math.abs(n[1])>.9?[1,0,0]:[0,1,0],u=norm(a.map((x,i)=>x-dot(a,n)*n[i])),v=cross(n,u),vertices=[],uv=[],indices=[];
 for(let i=0;i<=segments;i++){const t=i/segments,angle=start+sweep*t,dir=u.map((x,j)=>x*Math.cos(angle)+v[j]*Math.sin(angle));
  for(const [side,r] of [[0,radius-width/2],[1,radius+width/2]]){const p=center.map((x,j)=>x+dir[j]*r);if(!vec(p))throw Error("ring overflow");vertices.push(p);uv.push([t,side])}
  if(i){const k=i*2;indices.push(k-2,k-1,k,k-1,k+1,k)}
 }
 return {status:"complete",vertices,uv,indices,normal:n};
}
