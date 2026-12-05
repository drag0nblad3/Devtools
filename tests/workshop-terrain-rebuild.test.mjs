import {test} from "node:test";
import assert from "node:assert/strict";
import {TerrainPatchHistory} from "../lib/terrain-patch-history.mjs";
import {ChunkRebuildQueue} from "../lib/chunk-rebuild-queue.mjs";
import {chunkWindowBounds,meshHeightfieldChunk} from "../lib/heightfield-chunk-mesh.mjs";
import {createTerrainRebuildSession} from "../examples/workshop-terrain-rebuild.mjs";
const make=(options={})=>new TerrainPatchHistory({width:9,height:9,heights:new Int32Array(81),chunkSize:4,...options});
function edit(h,x,y,delta,options={}){const p=h.preview({expected:h.revision,stamps:[{x,y,radius:0,delta}]});return h.commit({expected:h.revision,patch:p.patch,...options})}
test("terrain journal owns grid and snapshots, stores only sparse net patches",()=>{
 const original=new Int32Array(81),h=make({heights:original});original[0]=99;
 const p=h.preview({expected:0,stamps:[{x:4,y:4,radius:0,delta:5}]});const r=h.commit({expected:0,patch:p.patch});
 assert.equal(r.chunks.length,4);assert.equal(h.stats().storedChanges,1);p.patch[0].to=100;
 const window=h.readWindow({x:4,y:4,width:1,height:1});assert.equal(window.heights[0],5);window.heights[0]=9;
 assert.equal(h.undo(1).status,"committed");assert.equal(h.readWindow({x:4,y:4,width:1,height:1}).heights[0],0);assert.equal(h.redo(2).status,"committed");assert.equal(h.readWindow({x:4,y:4,width:1,height:1}).heights[0],5);
});
test("terrain history evicts oldest edits, drops redo on branch, rejects overbudget atomically",()=>{
 const h=make({maxEntries:2,maxStoredChanges:2});edit(h,0,0,1);edit(h,1,0,2);edit(h,2,0,3);
 assert.equal(h.stats().undo,2);assert.equal(h.stats().storedChanges,2);h.undo(3);h.undo(4);assert.equal(h.undo(5).status,"empty");assert.equal(h.readWindow({x:0,y:0,width:3,height:1}).heights[0],1);
 edit(h,3,0,4);assert.equal(h.stats().redo,0);assert.equal(h.stats().storedChanges,1);
 const p=h.preview({expected:6,stamps:[{x:4,y:4,radius:1,delta:4}]});assert.equal(h.commit({expected:6,patch:p.patch}).status,"history_budget");assert.equal(h.revision,6);
 assert.equal(edit(h,4,4,1,{maxChecks:0}).status,"budget");assert.equal(h.revision,6);
 assert.equal(h.commit({expected:6,patch:[{index:0,from:0,to:2}]}).status,"conflict");assert.equal(h.commit({expected:5,patch:[]}).status,"stale");
});
test("history can disable journaling and reject undo dirty-budget before changing data",()=>{
 const h=make();edit(h,4,4,2);assert.equal(h.undo(1,{maxChecks:0}).status,"budget");assert.equal(h.revision,1);assert.equal(h.stats().undo,1);
 const no=make({maxEntries:0,maxStoredChanges:0});edit(no,0,0,2);assert.equal(no.stats().storedChanges,0);assert.equal(no.undo(1).status,"empty");
});
test("rebuild queue coalesces edits and never publishes stale work",()=>{
 const q=new ChunkRebuildQueue({capacity:3,maxInFlight:2});q.invalidate(["a","b"],0);const [a,b]=q.take();q.invalidate(["a","c"],1);assert.equal(q.take().length,0);
 assert.equal(q.complete({...a,status:"complete"}).publish,false);assert.equal(q.complete({...b,status:"complete"}).publish,true);
 const jobs=q.take();assert.deepEqual(jobs.map(j=>[j.id,j.revision]),[["c",1],["a",1]]);assert.equal(q.complete({...jobs[0],status:"failed"}).status,"retry");const [c]=q.take();assert.equal(c.id,"c");assert.ok(c.token!==jobs[0].token);assert.equal(q.complete({...jobs[0],status:"complete"}).publish,false);
 assert.equal(q.complete({...c,status:"complete"}).publish,true);assert.equal(q.complete({...jobs[1],status:"complete"}).publish,true);assert.equal(q.stats().dirty,0);
});
test("queue capacity and wrong identity never retire valid active work",()=>{
 const q=new ChunkRebuildQueue({capacity:1,maxInFlight:1});q.invalidate(["a"],0);const [a]=q.take();assert.equal(q.invalidate(["b"],1).status,"capacity");assert.equal(q.stats().revision,0);assert.equal(q.complete({...a,id:"b",status:"complete"}).publish,false);assert.equal(q.stats().inFlight,1);assert.equal(q.complete({...a,status:"complete"}).publish,true);
 assert.equal(q.invalidate(["a"],0).status,"stale");assert.equal(q.invalidate(["b"],1).status,"committed");
});
test("adjacent heightfield chunks share exact world positions and halo normals",()=>{
 const width=10,height=7,chunkSize=4,h=new TerrainPatchHistory({width,height,chunkSize,heights:Int32Array.from({length:width*height},(_,i)=>((i%width)**2+Math.floor(i/width)**2))});
 const mesh=(x,y)=>meshHeightfieldChunk({worldWidth:width,worldHeight:height,chunkSize,x,y,window:h.readWindow(chunkWindowBounds({width,height,chunkSize,x,y}))});
 const a=mesh(0,0),b=mesh(1,0),c=mesh(2,1);
 for(let j=0;j<a.rows;j++){const i=j*a.columns+a.columns-1,k=j*b.columns;assert.deepEqual(a.vertices[i],b.vertices[k]);assert.deepEqual(a.normals[i],b.normals[k]);assert.deepEqual(a.uv[i],b.uv[k])}
 assert.equal(c.columns,2);assert.equal(c.rows,3);assert.equal(c.faces.length,4);assert.ok(a.normals.every(n=>Math.abs(Math.hypot(...n)-1)<1e-12));
});
test("integrated rebuild session accepts unrelated results and rejects edit/undo stale work",()=>{
 const s=createTerrainRebuildSession({width:65,height:65,chunkSize:16,maxInFlight:4});s.edit({expected:0,stamps:[{x:8,y:8,radius:0,delta:3},{x:56,y:56,radius:0,delta:2}]});const jobs=s.take();
 s.edit({expected:1,stamps:[{x:8,y:8,radius:0,delta:4}]});assert.deepEqual(jobs.map(t=>s.finish(t,s.build(t)).publish),[false,true]);const [retry]=s.take();assert.equal(retry.job.id,"0:0");
 s.undo(2);assert.equal(s.finish(retry,s.build(retry)).publish,false);const [latest]=s.take();assert.equal(s.finish(latest,s.build(latest)).publish,true);assert.equal(s.mesh("0:0").mesh.vertices.find(v=>v[0]===8&&v[2]===8)[1],3);assert.equal(s.mesh("3:3").revision,1);assert.equal(s.stats().queue.dirty,0);
});
