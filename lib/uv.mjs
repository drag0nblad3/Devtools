// Deterministic box projection, per-face UVs so hard projection seams remain explicit.
// Existing indexed positions are unchanged. This is not an atlas unwrap.
export function boxUV(mesh,scale=1){
 if(!Number.isFinite(scale)||scale<=0||!Array.isArray(mesh.vertices)||!Array.isArray(mesh.faces))throw Error("invalid UV settings");
 const uvs=[],indices=[];
 for(const f of mesh.faces){
   if(f.length!==3||f.some(i=>!Number.isInteger(i)||i<0||i>=mesh.vertices.length))throw Error("invalid face");
   const [a,b,c]=f.map(i=>mesh.vertices[i]);if(![a,b,c].every(v=>v.length===3&&v.every(Number.isFinite)))throw Error("invalid vertex");
   const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   if(Math.hypot(...n)<1e-14)throw Error("degenerate face");
   const axis=[0,1,2].sort((i,j)=>Math.abs(n[j])-Math.abs(n[i])||i-j)[0],plane=axis===0?[2,1]:axis===1?[0,2]:[0,1];
   const ids=[];for(const i of f){const p=mesh.vertices[i];ids.push(uvs.length);uvs.push([p[plane[0]]/scale*(n[axis]<0?-1:1),p[plane[1]]/scale])}
   indices.push(ids);
 }
 return {uvs,indices};
}
export function addOBJUV(objText,mesh,scale=1){
 const {uvs,indices}=boxUV(mesh,scale);let face=0,inserted=false;
 const lines=[];
 for(const line of objText.trimEnd().split("\n")){
   if(line.startsWith("f ")){
     if(!inserted){lines.push(...uvs.map(v=>"vt "+v.join(" ")));inserted=true}
     const ids=indices[face++],parts=line.slice(2).trim().split(/\s+/);
     if(!ids||parts.length!==3)throw Error("OBJ face mismatch");
     const tokens=parts.map((p,i)=>{const [v,uv,n]=p.split("/");if(uv||!n||Number(v)!==mesh.faces[face-1][i]+1)throw Error("expected matching untextured OBJ");return v+"/"+(ids[i]+1)+"/"+n});
     lines.push("f "+tokens.join(" "));
   }else lines.push(line);
 }
 if(face!==indices.length)throw Error("OBJ face count mismatch");
 return lines.join("\n")+"\n";
}
