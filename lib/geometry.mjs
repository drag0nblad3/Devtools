export function buildMesh(recipe, segments=recipe.segments) {
  if (!Number.isInteger(segments)||segments<3||segments>128) throw Error("segments must be 3..128");
  const rings=recipe.rings;
  if(!Array.isArray(rings)||rings.length<2||rings.length>128) throw Error("expected 2..128 rings");
  const vertices=[],faces=[],smooth=[];
  for(let j=0;j<rings.length;j++){
    const {y,rx,rz,x=0,z=0,twist=0,exponent=1}=rings[j];
    if(![y,rx,rz,x,z,twist,exponent].every(Number.isFinite)||rx<=0||rz<=0||exponent<0.25||exponent>3||(j>0&&y<=rings[j-1].y))throw Error("invalid ring "+j);
    if(j>0&&Math.abs(twist-(rings[j-1].twist??0))>Math.PI/3)throw Error("twist between adjacent rings exceeds 60 degrees");
    const p=v=>Math.sign(v)*Math.pow(Math.abs(v),exponent);
    for(let i=0;i<segments;i++){
      const a=2*Math.PI*i/segments,c=rx*p(Math.cos(a)),s=rz*p(Math.sin(a));
      vertices.push([x+c*Math.cos(twist)-s*Math.sin(twist),y,z+c*Math.sin(twist)+s*Math.cos(twist)]);
    }
  }
  const add=(a,b,c,group)=>{faces.push([a,b,c]);smooth.push(group)};
  for(let j=0;j<rings.length-1;j++) for(let i=0;i<segments;i++){
    const a=j*segments+i,b=j*segments+(i+1)%segments,c=b+segments,d=a+segments;
    add(a,c,b,1);add(a,d,c,1);
  }
  const last=(rings.length-1)*segments;
  const bot=vertices.length,top=bot+1;
  vertices.push([rings[0].x??0,rings[0].y,rings[0].z??0],[rings.at(-1).x??0,rings.at(-1).y,rings.at(-1).z??0]);
  for(let i=0;i<segments;i++){
    const n=(i+1)%segments;
    add(bot,i,n,0);add(top,last+n,last+i,0);
  }
  return {vertices,faces,smooth};
}

export function inspect(mesh) {
  const {vertices,faces}=mesh;
  if(!vertices.length||!faces.length||!vertices.every(v=>v.length===3&&v.every(Number.isFinite)))throw Error("empty or nonfinite mesh");
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const v of vertices)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k]);}
  const bounds=hi.map((v,i)=>v-lo[i]);
  const scale=Math.max(...bounds);
  const edges=new Map(), seen=new Set(),used=new Set();
  let degenerate=0,duplicates=0,volume=0;
  const origin=vertices[0],sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  for(const f of faces){
    if(f.length!==3||!f.every(i=>Number.isInteger(i)&&i>=0&&i<vertices.length))throw Error("invalid face index");
    const key=[...f].sort((a,b)=>a-b).join(",");
    if(seen.has(key))duplicates++;seen.add(key);
    const [a,b,c]=f.map(i=>vertices[i]);
    if(Math.hypot(...cross(sub(b,a),sub(c,a)))<=scale*scale*1e-12)degenerate++;
    volume+=dot(sub(a,origin),cross(sub(b,origin),sub(c,origin)))/6;
    for(let i=0;i<3;i++){
      const u=f[i],v=f[(i+1)%3];used.add(u);
      const key=Math.min(u,v)+":"+Math.max(u,v);
      const edge=edges.get(key)??{count:0,balance:0};
      edge.count++;edge.balance+=u<v?1:-1;edges.set(key,edge);
    }
  }
  let boundary=0,nonManifold=0,winding=0;
  for(const e of edges.values()){
    if(e.count===1)boundary++;
    if(e.count>2)nonManifold++;
    if(e.count===2&&e.balance!==0)winding++;
  }
  const unused=vertices.length-used.size;
  return {vertices:vertices.length,triangles:faces.length,min:lo,max:hi,size:bounds,volume,degenerate,duplicates,boundary,nonManifold,winding,unused,ok:!degenerate&&!duplicates&&!boundary&&!nonManifold&&!winding&&!unused&&Number.isFinite(volume)&&volume>0};
}

export function obj(mesh,name="asset",flat=false){
  if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error("unsafe asset name");
  const {vertices,faces,smooth}=mesh,sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const normalize=v=>{const l=Math.hypot(...v);if(!l)throw Error("zero normal");return v.map(x=>x/l)};
  const normals=faces.map(f=>cross(sub(vertices[f[1]],vertices[f[0]]),sub(vertices[f[2]],vertices[f[0]])));
  const sums=vertices.map(()=>[0,0,0]);
  if(!flat)faces.forEach((f,i)=>{if(smooth[i])for(const v of f)for(let k=0;k<3;k++)sums[v][k]+=normals[i][k]});
  // OBJ uses counter-clockwise winding and explicit outward normals. Godot's OBJ importer converts convention.
  const out=["# Devtools procedural mesh","o "+name,...vertices.map(v=>"v "+v.join(" ")),...sums.map(v=>"vn "+(Math.hypot(...v)?normalize(v):[0,1,0]).join(" ")),...normals.map(v=>"vn "+normalize(v).join(" "))];
  faces.forEach((f,i)=>out.push("f "+f.map(v=>`${v+1}//${!flat&&smooth[i]?v+1:vertices.length+i+1}`).join(" ")));
  return out.join("\n")+"\n";
}

export function batch(spec){
  if(!Array.isArray(spec.assets)||!spec.assets.length||spec.assets.length>64)throw Error("expected 1..64 assets");
  let seed=spec.seed??1;if(!Number.isSafeInteger(seed))throw Error("invalid seed");
  seed=seed>>>0;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const outputs=[],names=new Set();
  for(const a of spec.assets){
    if(!/^[a-zA-Z0-9_-]+$/.test(a.id)||names.has(a.id.toLowerCase()))throw Error("duplicate or unsafe id");names.add(a.id.toLowerCase());
    const levels=a.lods??[a.segments];
    if(!Array.isArray(levels)||!levels.length||levels.length>5||levels[0]!==a.segments||levels.some((v,i)=>i>0&&(v>=levels[i-1]||levels[i-1]%v!==0)))throw Error("LODs must descend by integer factors");
    const variants=a.variants??1,variation=a.variation??0;
    if(!Number.isInteger(variants)||variants<1||variants>16||!Number.isFinite(variation)||variation<0||variation>0.25)throw Error("bad variant settings");
    for(let v=0;v<variants;v++){
      const fx=1+variation*(2*rand()-1),fy=1+variation*(2*rand()-1),fz=1+variation*(2*rand()-1);
      const recipe={...a,rings:a.rings.map(r=>({...r,x:(r.x??0)*fx,z:(r.z??0)*fz,y:r.y*fy,rx:r.rx*fx,rz:r.rz*fz}))};
      for(let l=0;l<levels.length;l++){
        const name=a.id+"-"+v+"-lod"+l;
        const mesh=buildMesh(recipe,levels[l]),report=inspect(mesh);
        if(!report.ok)throw Error("invalid geometry: "+name);
        if(a.maxTriangles!==undefined&&(!Number.isInteger(a.maxTriangles)||a.maxTriangles<1||report.triangles>a.maxTriangles))throw Error("triangle budget exceeded: "+name);
        outputs.push({name,asset:a.id,variant:v,lod:l,segments:levels[l],report,mesh});
        if(outputs.length>256)throw Error("too many outputs");
      }
    }
  }
  return outputs;
}
