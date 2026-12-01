// UV mapping for an explicit ordered swept ring mesh, duplicating one
// longitudinal seam. Separate cap geometry is not included.
export function unwrapCurvedStrip({rings,closed=true,maxVertices=200000}){
 const v=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 if(!Array.isArray(rings)||rings.length<2||rings.length>10000||!Array.isArray(rings[0])||rings[0].length<3||rings[0].length>4096||typeof closed!=="boolean"||!Number.isSafeInteger(maxVertices)||maxVertices<0)throw Error("invalid strip");
 const n=rings[0].length;if(!rings.every(r=>Array.isArray(r)&&r.length===n&&r.every(v)))throw Error("invalid rings");
 const columns=n+Number(closed);if(columns*rings.length>maxVertices)return {status:"budget",mesh:null};
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])),centers=rings.map(r=>[0,1,2].map(k=>r.reduce((s,p)=>s+p[k]/n,0))),offsets=[0];for(let i=1;i<centers.length;i++){const d=dist(centers[i],centers[i-1]);if(!Number.isFinite(d)||d<=1e-12)throw Error("collapsed ring interval");offsets.push(offsets.at(-1)+d)}
 const mesh={positions:[],uvs:[],indices:[],sourceVertices:[]};
 for(let i=0;i<rings.length;i++){const r=rings[i],arc=[0];for(let j=1;j<columns;j++){const d=dist(r[j%n],r[j-1]);if(!Number.isFinite(d)||d<=1e-12)throw Error("collapsed ring edge");arc.push(arc.at(-1)+d)}if(!Number.isFinite(arc.at(-1))||!Number.isFinite(offsets.at(-1)))throw Error("strip overflow");for(let j=0;j<columns;j++){mesh.positions.push(r[j%n].slice());mesh.uvs.push([arc[j]/arc.at(-1),offsets[i]/offsets.at(-1)]);mesh.sourceVertices.push(i*n+j%n)}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<columns-1;j++){const a=i*columns+j,b=a+1,c=a+columns,d=c+1;mesh.indices.push([a,b,c],[b,d,c])}
 return {status:"complete",mesh,columns,length:offsets.at(-1)};
}
