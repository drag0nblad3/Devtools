// See docs/advanced-game-systems-stage8.md.
export function buildWearableShell({rings,segments=24,clearance=0,maxVertices=100000}){
 const u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!Array.isArray(rings)||rings.length<2||rings.length>256||!u(segments)||segments<3||segments>256||!Number.isFinite(clearance)||clearance<0||clearance>100||!u(maxVertices))throw Error("invalid shell request");
 let prev=-Infinity;
 for(const r of rings){if(!r||![r.y,r.radiusX,r.radiusZ,r.centerX??0,r.centerZ??0].every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)||r.y<=prev||r.radiusX<=0||r.radiusZ<=0)throw Error("invalid ring");prev=r.y}
 if(rings.length*(segments+1)>maxVertices)return {status:"budget",vertices:[],normals:[],uvs:[],indices:[]};
 const vertices=[],uvs=[],normals=[],indices=[];
 const position=(r,a)=>[(r.centerX??0)+(r.radiusX+clearance)*Math.cos(a),r.y,(r.centerZ??0)+(r.radiusZ+clearance)*Math.sin(a)];
 for(let i=0;i<rings.length;i++){
  const r=rings[i],lo=rings[Math.max(0,i-1)],hi=rings[Math.min(rings.length-1,i+1)];
  for(let j=0;j<=segments;j++){
   const a=2*Math.PI*(j===segments?0:j)/segments,p=position(r,a),l=position(lo,a),h=position(hi,a),t=[-(r.radiusX+clearance)*Math.sin(a),0,(r.radiusZ+clearance)*Math.cos(a)],v=h.map((x,k)=>x-l[k]);
   // Axial tangent cross circumferential tangent points outward.
   const n=[v[1]*t[2]-v[2]*t[1],v[2]*t[0]-v[0]*t[2],v[0]*t[1]-v[1]*t[0]],mag=Math.hypot(...n);if(!Number.isFinite(mag)||mag===0)throw Error("degenerate ring");
   vertices.push(p);normals.push(n.map(x=>x/mag));uvs.push([j/segments,(r.y-rings[0].y)/(rings.at(-1).y-rings[0].y)]);
   if(i<rings.length-1&&j<segments){const k=i*(segments+1)+j,next=k+segments+1;indices.push(k,k+1,next,k+1,next+1,next)}
  }
 }
 // Godot uses clockwise front faces. Indices above are clockwise when viewed from outside.
 return {status:"complete",vertices,normals,uvs,indices};
}
