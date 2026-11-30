// Area-weighted shared vertex normals before UV seam duplication.
export function computeVertexNormals({positions,indices}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
 if(!Array.isArray(positions)||positions.length>200000||!positions.every(v)||!Array.isArray(indices)||indices.length>400000)throw Error("invalid mesh");
 const normals=positions.map(()=>[0,0,0]);
 for(const f of indices){if(!Array.isArray(f)||f.length!==3||new Set(f).size!==3||!f.every(i=>Number.isSafeInteger(i)&&i>=0&&i<positions.length))throw Error("invalid face");const [a,b,c]=f.map(i=>positions[i]),u=b.map((n,i)=>n-a[i]),w=c.map((n,i)=>n-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(!v(n)||Math.hypot(...n)<1e-20)throw Error("degenerate face");for(const i of f)for(let k=0;k<3;k++)normals[i][k]+=n[k]}
 return normals.map(n=>{const d=Math.hypot(...n);if(!Number.isFinite(d)||d<1e-20)throw Error("unresolved normal");return n.map(x=>x/d)});
}
