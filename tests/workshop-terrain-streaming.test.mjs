import {test} from "node:test";
import assert from "node:assert/strict";
import {reduceHeightfieldMesh} from "../lib/heightfield-lod.mjs";
import {meshHeightfieldChunk,chunkWindowBounds} from "../lib/heightfield-chunk-mesh.mjs";
import {TerrainPatchHistory} from "../lib/terrain-patch-history.mjs";
import {AdaptiveWorkBudget} from "../lib/adaptive-work-budget.mjs";
function source(width=66,height=34,chunkSize=32){
 const h=new TerrainPatchHistory({width,height,chunkSize,heights:Int32Array.from({length:width*height},(_,i)=>(i%width)**2+Math.floor(i/width)**2)});
 return (x,y)=>meshHeightfieldChunk({worldWidth:width,worldHeight:height,chunkSize,x,y,window:h.readWindow(chunkWindowBounds({width,height,chunkSize,x,y}))});
}
function edge(mesh,x){
 return mesh.vertices.map((p,i)=>({p,n:mesh.normals[i],uv:mesh.uv[i]})).filter(v=>v.p[0]===x).sort((a,b)=>a.p[2]-b.p[2]);
}
test("LOD boundary is identical across mixed detail and partial edge chunks",()=>{
 const mesh=source(),a=reduceHeightfieldMesh(mesh(0,0),{step:8}),b=reduceHeightfieldMesh(mesh(1,0),{step:3}),c=reduceHeightfieldMesh(mesh(2,0),{step:8});
 assert.deepEqual(edge(a,32),edge(b,32));assert.deepEqual(edge(b,64),edge(c,64));assert.deepEqual(edge(a,0),edge(mesh(0,0),0));assert.ok(a.faces.length<a.sourceTriangles/4);
});
test("LOD covers exactly the projected chunk area, all triangles point upward",()=>{
 for(const step of [1,2,3,4,8,32,64]){
  const m=reduceHeightfieldMesh(source(12,9,11)(0,0),{step});let area=0;
  for(const face of m.faces){const [a,b,c]=face.map(i=>m.vertices[i]);const y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);assert.ok(y>0);area+=y/2}
  assert.equal(area,88);
 }
});
test("LOD budget returns no partial mesh",()=>{
 const m=source()(0,0);assert.deepEqual(reduceHeightfieldMesh(m,{step:8,maxTriangles:1}),{status:"budget"});assert.throws(()=>reduceHeightfieldMesh(m,{step:0}));
});
test("adaptive budget reacts immediately to cost spikes and recovers gradually",()=>{
 const b=new AdaptiveWorkBudget({targetMs:4,initialItemMs:0.5,maxItems:8});
 assert.equal(b.allowance(),8);b.observe({items:2,elapsedMs:8});assert.equal(b.allowance(),1);
 b.observe({items:2,elapsedMs:1});assert.equal(b.allowance(),1);assert.equal(b.allowance({availableMs:0}),0);assert.equal(b.allowance({backlog:0}),0);
 for(let i=0;i<20;i++)b.observe({items:2,elapsedMs:1});
 assert.ok(b.allowance()>=7);assert.equal(b.allowance({backlog:2}),2);
});
