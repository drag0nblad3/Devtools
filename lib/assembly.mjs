export function assembly(spec,makeMesh,inspectMesh){
 const validId=v=>typeof v==="string"&&/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(v);
 const vec=(v,def)=>{v=v??def;if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw Error("invalid transform vector");return v.slice()};
 if(!validId(spec.id)||!Array.isArray(spec.parts)||!spec.parts.length||spec.parts.length>128)throw Error("invalid assembly");
 const ids=new Set(),parts=[],meshes=[];
 for(const part of spec.parts){
   if(!validId(part.id)||ids.has(part.id.toLowerCase()))throw Error("duplicate or invalid part id");
   if(part.parent!=null&&!parts.some(p=>p.id===part.parent))throw Error("parent must precede child: "+part.id);
   ids.add(part.id.toLowerCase());
   const position=vec(part.position,[0,0,0]),rotation=vec(part.rotation,[0,0,0]),meshOffset=vec(part.meshOffset,[0,0,0]);
   const color=part.color??"#a0a0a0";
   if(typeof color!=="string"||!/^#[0-9a-fA-F]{6}$/.test(color))throw Error("invalid material color");
   const role=part.role??"decorative";
   if(!["armor","structure","organic","decorative"].includes(role))throw Error("invalid material role");
   const record={id:part.id,parent:part.parent??null,position,rotation,meshOffset,color,role,levels:[]};
   if(part.geometry){
     const g=part.geometry,levels=g.lods??[g.segments];
     if(!Array.isArray(levels)||!levels.length||levels.length>5||levels[0]!==g.segments||levels.some((v,i)=>!Number.isInteger(v)||v<3||v>128||(i>0&&(v>=levels[i-1]||levels[i-1]%v!==0))))throw Error("invalid LODs");
     for(let i=0;i<levels.length;i++){
       const mesh=makeMesh(g,levels[i]),report=inspectMesh(mesh);
       if(!report.ok)throw Error("invalid part mesh "+part.id);
       const name=part.id+"_lod"+i;
       record.levels.push({file:name+".obj",report});
       meshes.push({name,mesh,flat:g.flat===true});
     }
   }
   parts.push(record);
 }
 const triangleCount=parts.reduce((n,p)=>n+(p.levels[0]?.report.triangles??0),0);
 if(!triangleCount)throw Error("assembly needs geometry");
 if(spec.maxTriangles!==undefined&&(!Number.isInteger(spec.maxTriangles)||spec.maxTriangles<1||triangleCount>spec.maxTriangles))throw Error("assembly triangle budget exceeded");
 return {manifest:{schema:1,id:spec.id,triangleCount,parts},meshes};
}
