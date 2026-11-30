// glTF 2.0 JSON + external little-endian binary for a translation-rest
// skeletal mesh. Four influences per vertex. Inverse binds are explicit.
export function exportSkinnedGLTF({positions,indices,bones,influences,uvs=null,normals:providedNormals=null,material=null,animations=[],uri="mesh.bin",name="Rig"}){
 const t=x=>typeof x==="string"&&x.length>0&&x.length<=160,v=x=>Array.isArray(x)&&x.length===3&&x.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e12);
 if(!Array.isArray(positions)||!positions.length||positions.length>200000||!positions.every(v)||!Array.isArray(indices)||indices.length>400000||!Array.isArray(bones)||!bones.length||bones.length>65535||!Array.isArray(influences)||influences.length!==positions.length||!Array.isArray(animations)||animations.length>1000||!t(name)||typeof uri!=="string"||!/^[a-zA-Z0-9_-]+\.bin$/.test(uri))throw Error("invalid glTF input");
 if(uvs!==null&&(!Array.isArray(uvs)||uvs.length!==positions.length||!uvs.every(x=>Array.isArray(x)&&x.length===2&&x.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))||providedNormals!==null&&(!Array.isArray(providedNormals)||providedNormals.length!==positions.length||!providedNormals.every(v)))throw Error("invalid vertex attributes");
 if(material!==null&&(!material||!Array.isArray(material.color)||material.color.length!==4||!material.color.every(n=>Number.isFinite(n)&&n>=0&&n<=1)||![material.roughness,material.metallic].every(n=>Number.isFinite(n)&&n>=0&&n<=1)||material.texture!==undefined&&(!uvs||typeof material.texture!=="string"||!/^[a-zA-Z0-9_-]+\.png$/.test(material.texture))))throw Error("invalid material");
 const map=new Map(),world=[],children=bones.map(()=>[]);
 for(let i=0;i<bones.length;i++){const b=bones[i];if(!b||!t(b.id)||map.has(b.id)||!v(b.translation)||b.parent!==null&&!map.has(b.parent))throw Error("bones must be parent-first");const parent=b.parent===null?null:map.get(b.parent);map.set(b.id,i);world.push(b.translation.map((n,j)=>n+(parent===null?0:world[parent][j])));if(parent!==null)children[parent].push(i)}
 const roots=bones.flatMap((b,i)=>b.parent===null?[i]:[]);if(roots.length!==1)throw Error("single skeleton root required");
 const joints=[],weights=[];
 for(const list of influences){if(!Array.isArray(list)||!list.length||list.length>4)throw Error("invalid influences");const seen=new Set();let sum=0;for(const w of list){if(!w||!map.has(w.bone)||seen.has(w.bone)||!Number.isFinite(w.weight)||w.weight<0)throw Error("invalid influence");seen.add(w.bone);sum+=w.weight}if(!Number.isFinite(sum)||sum<=0)throw Error("zero weights");const j=list.map(w=>map.get(w.bone)),w=list.map(w=>w.weight/sum);while(j.length<4){j.push(0);w.push(0)}joints.push(...j);weights.push(...w)}
 const triangles=[];for(const f of indices){if(!Array.isArray(f)||f.length!==3||new Set(f).size!==3||!f.every(i=>Number.isSafeInteger(i)&&i>=0&&i<positions.length))throw Error("invalid face");triangles.push(...f)}
 if(!triangles.length)throw Error("mesh needs triangles");
 const nodes=bones.map((b,i)=>({name:b.id,translation:b.translation.slice(),...(children[i].length?{children:children[i]}:{})}));
 const inverse=world.flatMap(([x,y,z])=>[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1]);
 const chunks=[],bufferViews=[],accessors=[];let offset=0;
 function add(data,type,componentType,count,target,limits={}){
  const size=componentType===5123?2:4,bytes=new Uint8Array(data.length*size),view=new DataView(bytes.buffer);for(let i=0;i<data.length;i++){if(componentType===5126)view.setFloat32(i*4,data[i],true);else if(componentType===5123)view.setUint16(i*2,data[i],true);else view.setUint32(i*4,data[i],true)}
  const pad=(4-offset%4)%4;offset+=pad;const bufferView=bufferViews.length;bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,...(target?{target}:{})});chunks.push({offset,bytes});offset+=bytes.length;const accessor=accessors.length;accessors.push({bufferView,componentType,count,type,...limits});return accessor;
 }
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of positions)for(let k=0;k<3;k++){min[k]=Math.min(min[k],Math.fround(p[k]));max[k]=Math.max(max[k],Math.fround(p[k]))}
 const normals=providedNormals?providedNormals.map(n=>n.slice()):positions.map(()=>[0,0,0]);
 for(const f of indices){const [a,b,c]=f.map(i=>positions[i]),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(!n.every(Number.isFinite)||Math.hypot(...n)<1e-20)throw Error("degenerate face");if(!providedNormals)for(const i of f)for(let k=0;k<3;k++)normals[i][k]+=n[k]}
 for(const n of normals){const length=Math.hypot(...n);if(!Number.isFinite(length)||length<1e-20)throw Error("unresolved vertex normal");for(let k=0;k<3;k++)n[k]/=length}
 const pos=add(positions.flat(),"VEC3",5126,positions.length,34962,{min,max}),normal=add(normals.flat(),"VEC3",5126,positions.length,34962),joint=add(joints,"VEC4",5123,positions.length,34962),weight=add(weights,"VEC4",5126,positions.length,34962),idx=add(triangles,"SCALAR",positions.length<=65535?5123:5125,triangles.length,34963),bind=add(inverse,"MAT4",5126,bones.length,null);
 const uv=uvs?add(uvs.flat(),"VEC2",5126,uvs.length,34962):null;
 const animationRows=[],animationIds=new Set();let animationKeys=0;
 for(const clip of animations){if(!clip||!t(clip.id)||animationIds.has(clip.id)||!Array.isArray(clip.tracks)||!clip.tracks.length||clip.tracks.length>10000)throw Error("invalid animation");animationIds.add(clip.id);const samplers=[],channels=[],seen=new Set();
  for(const tr of clip.tracks){if(!tr||!map.has(tr.bone)||seen.has(tr.bone)||!Array.isArray(tr.keys)||!tr.keys.length||tr.keys.length>100000)throw Error("invalid rotation track");seen.add(tr.bone);animationKeys+=tr.keys.length;if(animationKeys>1000000)throw Error("animation budget");const times=[],rotations=[];let last=-1,prev=null;
   for(const k of tr.keys){if(!k||!Number.isFinite(k.time)||k.time<0||!Number.isFinite(Math.fround(k.time))||Math.fround(k.time)<=last||!Array.isArray(k.rotation)||k.rotation.length!==4||!k.rotation.every(Number.isFinite))throw Error("invalid animation key");last=Math.fround(k.time);const n=Math.hypot(...k.rotation);if(!Number.isFinite(n)||n<1e-12)throw Error("invalid rotation");let q=k.rotation.map(x=>x/n);if(prev&&prev.reduce((s,x,i)=>s+x*q[i],0)<0)q=q.map(x=>-x);prev=q;times.push(last);rotations.push(...q)}
   const input=add(times,"SCALAR",5126,times.length,null,{min:[times[0]],max:[times.at(-1)]}),output=add(rotations,"VEC4",5126,times.length,null);channels.push({sampler:samplers.length,target:{node:map.get(tr.bone),path:"rotation"}});samplers.push({input,output,interpolation:"LINEAR"})
  }
  animationRows.push({name:clip.id,samplers,channels})
 }
 const binary=new Uint8Array(offset+(4-offset%4)%4);for(const c of chunks)binary.set(c.bytes,c.offset);
 const meshNode=nodes.length;nodes.push({name,mesh:0,skin:0});
 const gltf={asset:{version:"2.0",generator:"Devtools skinned mesh"},scene:0,scenes:[{nodes:[roots[0],meshNode]}],nodes,meshes:[{name,primitives:[{attributes:{POSITION:pos,NORMAL:normal,...(uv!==null?{TEXCOORD_0:uv}:{}),JOINTS_0:joint,WEIGHTS_0:weight},indices:idx,mode:4,...(material?{material:0}:{})}]}],skins:[{joints:bones.map((_,i)=>i),skeleton:roots[0],inverseBindMatrices:bind}],buffers:[{uri,byteLength:binary.length}],bufferViews,accessors,...(material?{materials:[{pbrMetallicRoughness:{baseColorFactor:material.color,roughnessFactor:material.roughness,metallicFactor:material.metallic,...(material.texture?{baseColorTexture:{index:0}}:{})}}],...(material.texture?{images:[{uri:material.texture}],textures:[{source:0}]}:{})}:{}),...(animationRows.length?{animations:animationRows}:{})};
 return {gltf,binary};
}
