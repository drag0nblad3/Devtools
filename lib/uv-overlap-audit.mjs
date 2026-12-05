// Positive-area triangle overlap via convex clipping. Shared edges/vertices
// are legal. Uniform UV grid broadphase, bounded exact candidate checks.
export function auditUVOverlap({uvs,indices,grid=32,epsilon=1e-10,maxChecks=1000000,maxCells=2000000}){
 const q=Number.isSafeInteger,v=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
 if(!Array.isArray(uvs)||uvs.length>1000000||!uvs.every(v)||!Array.isArray(indices)||indices.length>400000||!q(grid)||grid<1||grid>256||!Number.isFinite(epsilon)||epsilon<0||!q(maxChecks)||maxChecks<0||!q(maxCells)||maxCells<0)throw Error("invalid UV audit");
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0))*.5;
 const tris=[],bins=new Map(),degenerate=[],overlaps=[];let cells=0,checks=0;
 for(let i=0;i<indices.length;i++){const f=indices[i];if(!Array.isArray(f)||f.length!==3||!f.every(j=>q(j)&&j>=0&&j<uvs.length))throw Error("invalid face");let p=f.map(j=>uvs[j]);if(area(p)<=epsilon){degenerate.push(i);tris.push(null);continue}if(cross(...p)<0)p=p.slice().reverse();tris.push(p);const coord=x=>Math.min(grid-1,Math.floor(x*grid)),x0=coord(Math.min(...p.map(a=>a[0]))),x1=coord(Math.max(...p.map(a=>a[0]))),y0=coord(Math.min(...p.map(a=>a[1]))),y1=coord(Math.max(...p.map(a=>a[1])));const seen=new Set();
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(cells>=maxCells)return {status:"budget",checks,cells};cells++;const key=y*grid+x,bin=bins.get(key)??[];
   for(const j of bin){if(checks>=maxChecks)return {status:"budget",checks,cells};checks++;if(seen.has(j))continue;seen.add(j);let poly=p.slice();const b=tris[j];for(let k=0;k<3&&poly.length;k++){const a=b[k],c=b[(k+1)%3],next=[];for(let h=0;h<poly.length;h++){const s=poly[h],e=poly[(h+1)%poly.length],ds=cross(a,c,s),de=cross(a,c,e);if(ds>=0)next.push(s);if((ds>=0)!==(de>=0)){const t=ds/(ds-de);next.push([s[0]+t*(e[0]-s[0]),s[1]+t*(e[1]-s[1])])}}poly=next}
    const overlap=poly.length>=3?area(poly):0;if(overlap>epsilon)overlaps.push({a:j,b:i,area:overlap})
   }
   bin.push(i);bins.set(key,bin)
  }
 }
 return {status:"complete",ok:!overlaps.length&&!degenerate.length,overlaps,degenerate,checks,cells};
}
