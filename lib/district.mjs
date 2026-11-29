import {arch,stairs,boxProfile} from "./extrude.mjs";
export function buildDistrict(spec){
 const seed=spec.seed??7;if(!Number.isSafeInteger(seed))throw Error("invalid seed");
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const parts=[],materials={stone:"#a2a7a3",trim:"#667777",wood:"#80573f",roof:"#52676f"};
 const add=(profile,position,rotation=0,material="stone")=>parts.push({profile,position,rotation,material,id:"piece_"+parts.length});
 const type=spec.type??"gatehouse";
 if(type==="gatehouse"){
   add(arch({outer:1.45,inner:.85,spring:1.25,segments:16,depth:.5,facade:true}),[0,0,0]);
   add(arch({outer:1.02,inner:.85,spring:1.25,segments:16,depth:.12}),[0,0,.31],0,"trim");
   for(const s of [-1,1]){
     // Side wing has a real rectangular window: four disjoint wall sections.
     const x=s*2.15;add(boxProfile(1.35,.9,.48),[x,0,0]);add(boxProfile(.4,.9,.48),[x-.475,.9,0]);add(boxProfile(.4,.9,.48),[x+.475,.9,0]);add(boxProfile(1.35,.7,.48),[x,1.8,0]);
     add(boxProfile(1.45,.13,.65),[x,2.5,0],0,"trim");
     for(let i=0;i<3;i++)add(boxProfile(.32,.42,.55),[x+(i-1)*.49,2.63,0]);
   }
   add(boxProfile(2.95,.14,.65),[0,2.7,0],0,"trim");
   for(let i=0;i<5;i++)add(boxProfile(.32,.42,.55),[(i-2)*.6,2.84,0]);
   add(stairs({steps:5,rise:.16,tread:.22,width:1.2}),[-3.7,0,-.75],Math.PI/2,"trim");
 }else if(type==="roofed_hall"){
   for(const z of [-1.5,1.5]){
     for(const x of [-1.5,1.5]){
       add(boxProfile(.45,2.2,.45),[x,0,z],0,"wood");
     }
     for(const x of [-1.1,1.1])add(boxProfile(.7,1.1,.2),[x,0,z]);
     add(boxProfile(3.4,.4,.2),[0,1.8,z]);
   }
   for(const x of [-1.5,1.5])add(boxProfile(2.6,1.5,.22),[x,0,0],Math.PI/2);
   // Solid gable demonstration; not a hollow inhabitable roof.
   add({polygon:[[-1.85,0],[1.85,0],[0,1.05]],depth:3.5},[0,2.2,0],0,"roof");
 }else throw Error("unknown district type");
 // Deterministic small debris, spaced apart by a grid; not on the main doorway.
 if(spec.scatter!==false)for(let i=0;i<12;i++){
   const x=(i%6-2.5)*.8,z=2+Math.floor(i/6)*.7;
   if(Math.abs(x)<.8)continue;
   add(boxProfile(.18+rand()*.22,.09+rand()*.18,.2+rand()*.19),[x+(rand()-.5)*.15,0,z],rand()*Math.PI,"trim");
 }
 return {type,seed,materials,parts};
}

export function staticBatches(district,make,inspect,chunkSize=4){
 if(!Number.isFinite(chunkSize)||chunkSize<=0)throw Error("invalid chunk size");
 const groups=new Map(),individual=[];
 for(const p of district.parts){
   const m=make(p.profile.polygon,p.profile.depth),r=inspect(m);
   if(!r.ok)throw Error("invalid source "+p.id);
   const c=Math.cos(p.rotation),s=Math.sin(p.rotation),[x,y,z]=p.position;
   const mesh={vertices:m.vertices.map(([a,b,d])=>[a*c+d*s+x,b+y,-a*s+d*c+z]),faces:m.faces,smooth:m.smooth};
   individual.push({id:p.id,material:p.material,mesh,triangles:r.triangles});
   const key=`${p.material}_${Math.floor(x/chunkSize)}_${Math.floor(z/chunkSize)}`.replace(/-/g,"n");
   let g=groups.get(key);if(!g){g={id:key,material:p.material,mesh:{vertices:[],faces:[],smooth:[]},parts:0,triangles:0};groups.set(key,g)}
   const base=g.mesh.vertices.length;g.mesh.vertices.push(...mesh.vertices);g.mesh.faces.push(...mesh.faces.map(f=>f.map(i=>i+base)));g.mesh.smooth.push(...mesh.smooth);g.parts++;g.triangles+=r.triangles;
 }
 return {individual,batches:[...groups.values()],triangles:individual.reduce((n,p)=>n+p.triangles,0)};
}
