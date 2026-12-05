import {test} from "node:test";
import assert from "node:assert/strict";
import {TerrainPatchHistory} from "../lib/terrain-patch-history.mjs";
import {ChunkRebuildQueue} from "../lib/chunk-rebuild-queue.mjs";
import {createTerrainRebuildSession} from "../examples/workshop-terrain-rebuild.mjs";
const base=new Int32Array(81);
const make=()=>new TerrainPatchHistory({width:9,height:9,chunkSize:4,heights:base,maxEntries:2});
const edit=(h,index,to)=>h.commit({expected:h.revision,patch:[{index,from:h.readWindow({x:index%9,y:Math.floor(index/9),width:1,height:1}).heights[0],to}]});
const save=h=>JSON.parse(JSON.stringify(h.checkpoint({baseId:"seed-17-v1",base})));
const restore=checkpoint=>TerrainPatchHistory.restore({baseId:"seed-17-v1",base,checkpoint});
test("sparse save preserves evicted edits, undo, redo and revision",()=>{
 const h=make();edit(h,0,1);edit(h,1,2);edit(h,2,3);h.undo(3);
 const s=save(h);assert.deepEqual(s.overrides,[[0,1],[1,2]]);
 const r=restore(s);assert.deepEqual(r.stats(),h.stats());assert.deepEqual(save(r),s);
 assert.equal(r.redo(4).status,"committed");assert.equal(r.undo(5).status,"committed");assert.equal(r.undo(6).status,"committed");
 assert.deepEqual(save(r).overrides,[[0,1]]);assert.equal(r.undo(7).status,"empty");
});
test("malformed or contradictory saves are rejected",()=>{
 const h=make();edit(h,0,2);edit(h,0,3);const s=save(h);
 for(const mutate of [s=>s.baseId="wrong",s=>s.overrides.push([0,2]),s=>s.undo[0][0].to=8,s=>s.revision=0,s=>delete s.maxEntries]){
  const copy=JSON.parse(JSON.stringify(s));mutate(copy);assert.throws(()=>restore(copy));
 }
 assert.equal(h.revision,2);
});
test("priority updates dispatch order while keeping equal-rank FIFO and stale guards",()=>{
 const q=new ChunkRebuildQueue({capacity:5,maxInFlight:2});q.invalidate(["far","near","near2"],1);
 const rank=id=>id.startsWith("near")?10:0;
 assert.throws(()=>q.take(2,()=>NaN));assert.equal(q.stats().inFlight,0);
 const [a,b]=q.take(2,rank);assert.deepEqual([a.id,b.id],["near","near2"]);
 q.invalidate(["near"],2);assert.equal(q.complete({...a,status:"complete"}).publish,false);
 assert.equal(q.complete({...b,status:"complete"}).publish,true);
 assert.deepEqual(q.take(2,rank).map(j=>j.id),["near","far"]);
});

test("restored session schedules all initial chunks and continues sparse undo",()=>{
 const base=new Int32Array(81),s=createTerrainRebuildSession({width:9,height:9,chunkSize:4,heights:base});
 s.edit({expected:0,stamps:[{x:4,y:4,radius:0,delta:5}]});
 const restored=createTerrainRebuildSession({heights:base,baseId:"world",checkpoint:JSON.parse(JSON.stringify(s.checkpoint({baseId:"world",base})))});
 assert.equal(restored.stats().queue.dirty,4);const jobs=restored.take();assert.equal(jobs.length,4);
 for(const job of jobs)assert.equal(restored.finish(job,restored.build(job)).publish,true);
 assert.equal(restored.mesh("0:0").mesh.vertices.find(v=>v[0]===4&&v[2]===4)[1],5);
 assert.equal(restored.undo(1).status,"committed");assert.equal(restored.stats().queue.dirty,4);
});
