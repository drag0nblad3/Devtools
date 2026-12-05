// Indexed triangular topology inspection. UV seam-split meshes may have
// intentional boundaries; audit welded/rest geometry separately.
export function auditMeshTopology({positions,indices,requireClosed=false,maxChecks=1200000}){
 const v=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 if(!Array.isArray(positions)||positions.length>200000||!positions.every(v)||!Array.isArray(indices)||indices.length>400000||typeof requireClosed!=="boolean"||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid topology");
 if(indices.length*3>maxChecks)return {status:"budget",checks:0};
 const edges=new Map(),faces=new Set(),used=new Set(),degenerate=[],duplicate=[];let volume=0;
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of positions)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k])}
 for(let i=0;i<indices.length;i++){const f=indices[i];if(!Array.isArray(f)||f.length!==3||!f.every(j=>Number.isSafeInteger(j)&&j>=0&&j<positions.length))throw Error("invalid face");
  const key=[...f].sort((a,b)=>a-b).join(":");if(faces.has(key))duplicate.push(i);faces.add(key);const [a,b,c]=f.map(j=>positions[j]),u=b.map((x,k)=>x-a[k]),w=c.map((x,k)=>x-a[k]),cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(!cross.every(Number.isFinite))throw Error("geometry overflow");if(Math.hypot(...cross)<=1e-15)degenerate.push(i);volume+=a.reduce((s,x,k)=>s+x*cross[k],0)/6;if(!Number.isFinite(volume))throw Error("volume overflow");
  for(let j=0;j<3;j++){const x=f[j],y=f[(j+1)%3];used.add(x);const k=x<y?x+":"+y:y+":"+x,e=edges.get(k)??{count:0,direction:0};e.count++;e.direction+=x<y?1:-1;edges.set(k,e)}
 }
 let boundary=0,nonmanifold=0,inconsistent=0;for(const e of edges.values()){if(e.count===1)boundary++;if(e.count>2)nonmanifold++;if(e.count===2&&e.direction!==0)inconsistent++}
 const unused=positions.length-used.size;return {status:"complete",ok:!degenerate.length&&!duplicate.length&&!nonmanifold&&!inconsistent&&!unused&&(!requireClosed||!boundary),vertices:positions.length,triangles:indices.length,edges:edges.size,boundary,nonmanifold,inconsistent,unused,degenerate,duplicate,signedVolume:volume,bounds:positions.length?{min,max}:null,checks:indices.length*3};
}
