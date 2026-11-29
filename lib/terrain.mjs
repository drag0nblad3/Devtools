export function worldNoise(x,z,seed){
 const h=(a,b)=>{let n=(Math.imul(a,374761393)^Math.imul(b,668265263)^seed)>>>0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const a=Math.floor(x),b=Math.floor(z),f=t=>t*t*t*(t*(t*6-15)+10),u=f(x-a),v=f(z-b),mix=(p,q,t)=>p+(q-p)*t;
 return mix(mix(h(a,b),h(a+1,b),u),mix(h(a,b+1),h(a+1,b+1),u),v);
}

export function terrainConfig(spec={}){
 const c={seed:spec.seed??1,spacing:spec.spacing??.5,resolution:spec.resolution??32,heightScale:spec.heightScale??6,frequency:spec.frequency??.06,octaves:spec.octaves??5,persistence:spec.persistence??.5,uvScale:spec.uvScale??4};
 if(!Number.isSafeInteger(c.seed)||!Number.isInteger(c.resolution)||c.resolution<2||c.resolution>128||!Number.isInteger(c.octaves)||c.octaves<1||c.octaves>8||![c.spacing,c.frequency,c.uvScale].every(x=>Number.isFinite(x)&&x>0)||!Number.isFinite(c.heightScale)||c.heightScale<0||!Number.isFinite(c.persistence)||c.persistence<0||c.persistence>1)throw Error("invalid terrain configuration");
 return c;
}

export function terrainHeight(x,z,c){
 let s=0,w=1,total=0,f=c.frequency;
 for(let i=0;i<c.octaves;i++){s+=(worldNoise(x*f,z*f,(c.seed+i*1013)|0)*2-1)*w;total+=w;w*=c.persistence;f*=2}
 return s/total*c.heightScale;
}

export function terrainNormal(x,z,c){
 const d=c.spacing*.5,dx=(terrainHeight(x+d,z,c)-terrainHeight(x-d,z,c))/(2*d),dz=(terrainHeight(x,z+d,c)-terrainHeight(x,z-d,c))/(2*d),l=Math.hypot(dx,1,dz);
 return [-dx/l,1/l,-dz/l];
}

export function terrainChunk(cx,cz,spec={}){
 const c=terrainConfig(spec),n=c.resolution;
 if(![cx,cz].every(x=>Number.isSafeInteger(x)&&Math.abs(x)<=1000000))throw Error("invalid chunk coordinate");
 const vertices=[],normals=[],uv=[],faces=[];
 // Derive world lattice indices from integer coordinates, so neighboring edges match exactly.
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const x=(cx*n+i)*c.spacing,z=(cz*n+j)*c.spacing;
   vertices.push([x,terrainHeight(x,z,c),z]);normals.push(terrainNormal(x,z,c));uv.push([x/c.uvScale,z/c.uvScale]);
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const a=j*(n+1)+i,b=a+1,d=a+n+1,e=d+1;
   faces.push([a,d,b],[b,d,e]);
 }
 return {vertices,normals,uv,faces,config:c,chunk:[cx,cz]};
}

export function terrainOBJ(m,name){
 if(!/^[A-Za-z0-9_-]+$/.test(name))throw Error("invalid object name");
 return ["# Devtools world-space terrain","o "+name,...m.vertices.map(v=>"v "+v.join(" ")),...m.uv.map(v=>"vt "+v.join(" ")),...m.normals.map(v=>"vn "+v.join(" ")),...m.faces.map(f=>"f "+f.map(i=>`${i+1}/${i+1}/${i+1}`).join(" "))].join("\n")+"\n";
}

export function scatterChunk(cx,cz,spec={},opts={}){
 const c=terrainConfig(spec),{cell=2,minDistance=1.1,density=.55,maxSlope=35,minHeight=-Infinity,maxHeight=Infinity,seedOffset=8009}=opts,span=c.resolution*c.spacing;
 const cells=Math.round(span/cell);
 if(!Number.isFinite(cell)||cell<=0||cells<1||cells>256||Math.abs(cells*cell-span)>1e-8*Math.max(1,span)||!Number.isFinite(minDistance)||minDistance<0||minDistance>cell*2||!Number.isFinite(density)||density<0||density>1||!Number.isFinite(maxSlope)||maxSlope<0||maxSlope>90||typeof minHeight!=="number"||Number.isNaN(minHeight)||typeof maxHeight!=="number"||Number.isNaN(maxHeight)||minHeight>maxHeight||!Number.isSafeInteger(seedOffset)||![cx,cz].every(x=>Number.isSafeInteger(x)&&Math.abs(x)<=1000000))throw Error("invalid scatter settings (cell must divide chunk span)");
 const seed=(c.seed+seedOffset)|0,hash=(a,b,k)=>{let n=(Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(k+1,1597334677)^seed)>>>0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
 const candidate=(a,b)=>{
   if(hash(a,b,0)>=density)return null;
   const x=(a+.1+.8*hash(a,b,1))*cell,z=(b+.1+.8*hash(a,b,2))*cell,y=terrainHeight(x,z,c),normal=terrainNormal(x,z,c);
   if(y<minHeight||y>maxHeight||normal[1]<Math.cos(maxSlope*Math.PI/180))return null;
   return {a,b,at:[x,y,z],normal,priority:hash(a,b,3),yaw:hash(a,b,4)*Math.PI*2,scale:.75+hash(a,b,5)*.5};
 };
 const range=Math.ceil(minDistance/cell)+1,out=[],cache=new Map(),get=(a,b)=>{const k=a+":"+b;if(!cache.has(k))cache.set(k,candidate(a,b));return cache.get(k)};
 for(let b=cz*cells;b<(cz+1)*cells;b++)for(let a=cx*cells;a<(cx+1)*cells;a++){
   const p=get(a,b);if(!p)continue;
   let keep=true;
   for(let j=-range;j<=range&&keep;j++)for(let i=-range;i<=range;i++){
     if(!i&&!j)continue;
     const q=get(a+i,b+j);if(!q)continue;
     const wins=q.priority>p.priority||(q.priority===p.priority&&(q.a<p.a||q.a===p.a&&q.b<p.b));
     if(wins&&Math.hypot(p.at[0]-q.at[0],p.at[2]-q.at[2])<minDistance){keep=false;break}
   }
   if(keep)out.push({id:`${a}:${b}`,at:p.at,normal:p.normal,yaw:p.yaw,scale:p.scale});
 }
 return out;
}
