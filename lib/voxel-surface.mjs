// Block surface extraction, with explicit ghost-cell sampling at chunk boundaries.
// Cells are integer coordinates, material 0 = air. Conventional outward winding.
export function voxelSurface({origin=[0,0,0],size,sample,maxFaces=1000000}){
 if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isSafeInteger)||!Array.isArray(size)||size.length!==3||!size.every(v=>Number.isSafeInteger(v)&&v>0&&v<=1000000)||size.reduce((a,b)=>a*b,1)>1000000||typeof sample!=="function"||!Number.isSafeInteger(maxFaces)||maxFaces<0||maxFaces>2000000||origin.some((v,i)=>!Number.isSafeInteger(v-1)||!Number.isSafeInteger(v+size[i]+1)))throw Error("invalid voxel surface");
 const [sx,sy,sz]=size,vertices=[],faces=[],materials=[];
 const sides=[
  [[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],
  [[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],
  [[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],
  [[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],
  [[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],
  [[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]
 ];
 let quads=0,visited=0;
 function at(p){const v=sample(...p);if(!Number.isSafeInteger(v)||v<0||v>2147483647)throw Error("invalid voxel material");return v}
 for(let z=0;z<sz;z++)for(let y=0;y<sy;y++)for(let x=0;x<sx;x++){
  const p=[origin[0]+x,origin[1]+y,origin[2]+z],m=at(p);visited++;if(!m)continue;
  for(const [normal,corners] of sides){
   if(at(p.map((v,i)=>v+normal[i])))continue;
   if(quads>=maxFaces)return {status:"budget",mesh:null,visited,quads};
   const k=vertices.length;
   for(const c of corners)vertices.push(c.map((v,i)=>v+p[i]));
   faces.push([k,k+1,k+2],[k,k+2,k+3]);materials.push(m,m);quads++;
  }
 }
 return {status:"complete",mesh:{vertices,faces,materials},visited,quads};
}
