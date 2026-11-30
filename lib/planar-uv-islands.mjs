// Merge edge-connected coplanar faces into padded planar charts.
// Preserve original winding, vertex attributes, and seam correspondence.
export function layoutPlanarUVIslands({positions,indices,influences=null,normals=null,chartSize=32,padding=2,normalTolerance=1e-8,planeTolerance=1e-8,maxPixels=16000000,maxChecks=2000000}){
 const v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(positions)||positions.length>200000||!positions.every(v)||!Array.isArray(indices)||indices.length>400000||!q(chartSize)||chartSize<2||chartSize>1024||!q(padding)||padding>1024||!q(maxPixels)||!q(maxChecks)||!Number.isFinite(normalTolerance)||normalTolerance<0||normalTolerance>.01||!Number.isFinite(planeTolerance)||planeTolerance<0||influences!==null&&(!Array.isArray(influences)||influences.length!==positions.length)||normals!==null&&(!Array.isArray(normals)||normals.length!==positions.length||!normals.every(v)))throw Error("invalid planar UV layout");
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a);if(!Number.isFinite(l)||l<1e-12)throw Error("degenerate face");return a.map(x=>x/l)};
 const rows=[],edges=new Map(),neighbors=indices.map(()=>[]);
 for(let i=0;i<indices.length;i++){const f=indices[i];if(!Array.isArray(f)||f.length!==3||new Set(f).size!==3||!f.every(j=>q(j)&&j<positions.length))throw Error("invalid face");const [a,b,c]=f.map(j=>positions[j]),x=unit(sub(b,a)),z=unit(cross(x,sub(c,a)));rows.push({origin:a,x,y:cross(z,x),z});for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],key=a<b?a+":"+b:b+":"+a;if(!edges.has(key))edges.set(key,[]);edges.get(key).push({face:i,dir:a<b?1:-1})}}
 // Do not cross non-manifold or inconsistently wound edges.
 for(const e of edges.values())if(e.length===2&&e[0].dir!==e[1].dir){neighbors[e[0].face].push(e[1].face);neighbors[e[1].face].push(e[0].face)}
 const assigned=new Int32Array(indices.length).fill(-1),groups=[];let checks=0;
 for(let i=0;i<indices.length;i++){if(assigned[i]>=0)continue;const group=[i],basis=rows[i];assigned[i]=groups.length;
  for(let j=0;j<group.length;j++)for(const k of neighbors[group[j]]){if(checks>=maxChecks)return {status:"budget",mesh:null,checks};checks++;if(assigned[k]>=0||1-dot(basis.z,rows[k].z)>normalTolerance||indices[k].some(v=>Math.abs(dot(sub(positions[v],basis.origin),basis.z))>planeTolerance))continue;assigned[k]=groups.length;group.push(k)}
  groups.push(group);
 }
 const cols=Math.max(1,Math.ceil(Math.sqrt(groups.length))),cell=chartSize+2*padding,width=cols*cell;if(width*width>maxPixels)return {status:"budget",mesh:null,checks};
 const mesh={positions:[],indices:Array(indices.length),uvs:[],sourceVertices:[],...(influences?{influences:[]}:{}),...(normals?{normals:[]}:{})},charts=[];
 for(let i=0;i<groups.length;i++){const group=groups[i],basis=rows[group[0]],ids=[...new Set(group.flatMap(k=>indices[k]))],local=new Map(),min=[Infinity,Infinity],max=[-Infinity,-Infinity];for(const id of ids){const p=sub(positions[id],basis.origin),uv=[dot(p,basis.x),dot(p,basis.y)];if(!uv.every(Number.isFinite))throw Error("UV overflow");local.set(id,uv);for(let j=0;j<2;j++){min[j]=Math.min(min[j],uv[j]);max[j]=Math.max(max[j],uv[j])}}
  const span=Math.max(max[0]-min[0],max[1]-min[1]);if(!Number.isFinite(span)||span<=0)throw Error("invalid island span");const scale=(chartSize-1)/span,px=i%cols*cell+padding,py=Math.floor(i/cols)*cell+padding,remap=new Map();
  for(const id of ids){const uv=local.get(id);remap.set(id,mesh.positions.length);mesh.positions.push(positions[id].slice());mesh.sourceVertices.push(id);mesh.uvs.push([(px+.5+(uv[0]-min[0])*scale)/width,(py+.5+(uv[1]-min[1])*scale)/width]);if(influences)mesh.influences.push(structuredClone(influences[id]));if(normals)mesh.normals.push(normals[id].slice())}
  for(const f of group)mesh.indices[f]=indices[f].map(id=>remap.get(id));charts.push({face:i,faces:group,x:px,y:py,width:chartSize,height:chartSize});
 }
 return {status:"complete",mesh,charts,width,height:width,checks};
}
