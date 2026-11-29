export function simplify(mesh,options={}){
 const {targetTriangles=Math.floor(mesh.faces.length/2),featureAngle=50,maxDeviation=.18,normalAngle=65,maxCollapses=2048}=options;
 const V=mesh.vertices.map(v=>v.slice()),F=mesh.faces.map((v,i)=>({v:v.slice(),s:mesh.smooth?.[i]??1})),original=F.length;
 if(original>8192||original<4||!Number.isInteger(targetTriangles)||targetTriangles<4||targetTriangles>original||!Number.isFinite(featureAngle)||featureAngle<=0||featureAngle>180||!Number.isFinite(normalAngle)||normalAngle<=0||normalAngle>=90||!Number.isFinite(maxDeviation)||maxDeviation<0||maxDeviation>1||!Number.isInteger(maxCollapses)||maxCollapses<0||maxCollapses>4096)throw Error("invalid simplification settings");
 if(!V.length||V.some(v=>v.length!==3||!v.every(Number.isFinite))||F.some(f=>f.v.length!==3||f.v.some(i=>!Number.isInteger(i)||i<0||i>=V.length)||new Set(f.v).size!==3))throw Error("invalid indexed geometry");
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const v of V)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k]);}
 const diag=norm(sub(hi,lo)),tol=diag*maxDeviation,eps=diag*diag*1e-12;
 if(!(diag>0))throw Error("empty bounds");
 const featureCos=Math.cos(featureAngle*Math.PI/180),normalCos=Math.cos(normalAngle*Math.PI/180),error=V.map(()=>0),Q=V.map(()=>Array(10).fill(0));
 const rawNormal=(v,override=-1,p=null)=>{const [a,b,c]=v.map(i=>i===override?p:V[i]);return cross(sub(b,a),sub(c,a))};
 const quad=(n,d)=>[n[0]*n[0],n[0]*n[1],n[0]*n[2],n[0]*d,n[1]*n[1],n[1]*n[2],n[1]*d,n[2]*n[2],n[2]*d,d*d];
 const value=(q,[x,y,z])=>Math.max(0,q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9]);
 const topology=()=>{
   const edges=new Map(),adj=V.map(()=>new Set()),inc=V.map(()=>[]),normals=[],locked=new Set(),keys=new Set();
   for(let i=0;i<F.length;i++){const f=F[i];if(!f)continue;
     const v=f.v,n=rawNormal(v),l=norm(n),k=[...v].sort((a,b)=>a-b).join(":");
     if(l<=eps||keys.has(k))throw Error("degenerate or duplicate triangle");
     keys.add(k);normals[i]=n.map(x=>x/l);
     for(let j=0;j<3;j++){const a=v[j],b=v[(j+1)%3];inc[a].push(i);adj[a].add(b);adj[b].add(a);
       const k=Math.min(a,b)+":"+Math.max(a,b);let e=edges.get(k);if(!e){e={a:Math.min(a,b),b:Math.max(a,b),faces:[],w:0};edges.set(k,e)}e.faces.push(i);e.w+=a<b?1:-1;
     }
   }
   for(const e of edges.values()){if(e.faces.length!==2||e.w!==0)throw Error("mesh must be closed and consistently wound");const [i,j]=e.faces;if(dot(normals[i],normals[j])<featureCos||F[i].s!==F[j].s){locked.add(e.a);locked.add(e.b)}}
   return {edges,adj,inc,normals,locked};
 };
 let T=topology();const permanent=new Set(T.locked);
 for(let i=0;i<F.length;i++){const f=F[i],n=T.normals[i],q=quad(n,-dot(n,V[f.v[0]]));for(const id of f.v)for(let k=0;k<10;k++)Q[id][k]+=q[k];}
 let count=original,collapses=0,maxError=0;
 while(count-2>=targetTriangles&&collapses<maxCollapses){
   const choices=[];
   for(const e of T.edges.values()){
     const la=permanent.has(e.a)||T.locked.has(e.a),lb=permanent.has(e.b)||T.locked.has(e.b);
     if(la&&lb)continue;
     const a=lb?e.b:e.a,b=lb?e.a:e.b;
     if([...T.adj[a]].filter(x=>T.adj[b].has(x)).length!==2)continue;
     const q=Q[a].map((x,i)=>x+Q[b][i]),points=la||lb?[V[a]]:[V[a],V[b],V[a].map((x,i)=>(x+V[b][i])/2)];
     for(const p of points){
       const radius=Math.max(error[a]+norm(sub(p,V[a])),error[b]+norm(sub(p,V[b])));
       if(radius<=tol+1e-12)choices.push({a,b,p:p.slice(),radius,q,cost:value(q,p)+radius*radius*1e-5});
     }
   }
   choices.sort((a,b)=>a.cost-b.cost||a.a-b.a||a.b-b.b||a.radius-b.radius);
   let chosen;
   for(const c of choices){
     const {a,b,p}=c,affected=new Set([...T.inc[a],...T.inc[b]]),keys=new Set();let good=true,removed=0;
     for(const i of affected){const v=F[i].v.map(id=>id===b?a:id);if(new Set(v).size<3){removed++;continue}
       const k=[...v].sort((a,b)=>a-b).join(":"),n=rawNormal(v,a,p),l=norm(n);
       if(keys.has(k)||l<=eps||dot(n,T.normals[i])/l<normalCos){good=false;break}keys.add(k);
     }
     if(good&&removed===2){chosen=c;break}
   }
   if(!chosen)break;
   const {a,b,p,radius,q}=chosen;V[a]=p;error[a]=radius;Q[a]=q;maxError=Math.max(maxError,radius);
   for(const i of T.inc[b]){const f=F[i];f.v=f.v.map(id=>id===b?a:id);if(new Set(f.v).size<3){F[i]=null;count--}}
   collapses++;T=topology();
 }
 const faces=F.filter(Boolean),used=[...new Set(faces.flatMap(f=>f.v))].sort((a,b)=>a-b),map=new Map(used.map((v,i)=>[v,i]));
 return {mesh:{vertices:used.map(i=>V[i]),faces:faces.map(f=>f.v.map(i=>map.get(i))),smooth:faces.map(f=>f.s)},report:{originalTriangles:original,triangles:count,targetTriangles,collapses,protectedVertices:permanent.size,maxRepresentativeDeviation:maxError,deviationLimit:tol,reachedTarget:count<=targetTriangles+1,stop:count<=targetTriangles+1?"target":collapses>=maxCollapses?"limit":"constraints"}};
}
