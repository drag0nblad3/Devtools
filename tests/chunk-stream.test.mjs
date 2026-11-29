import test from "node:test";
import assert from "node:assert/strict";
import {ChunkStream,worldChunk,chunkSeed} from "../lib/chunk-stream.mjs";
test("world chunks floor negative positions and seeds are order independent",()=>{
 assert.deepEqual(worldChunk([-0.1,16,0],16),[-1,1,0]);
 const a=chunkSeed(7,[1,2,3]);chunkSeed(7,[4,5,6]);assert.equal(chunkSeed(7,[1,2,3]),a);
 assert.notEqual(chunkSeed(7,[1,2,3],"props"),a);
});
test("stream prioritizes nearest, respects load caps and avoids duplicate requests",()=>{
 const s=new ChunkStream({loadRadius:1,keepRadius:2,maxInFlight:2});
 const r=s.update([[0,0,0]],{maxLoads:5});assert.equal(r.loads.length,2);assert.deepEqual(r.loads[0].cell,[0,0,0]);
 assert.equal(s.update([[0,0,0]]).loads.length,0);
 assert.equal(s.complete(r.loads[0].cell,r.loads[0].token,true).status,"loaded");
 assert.equal(s.update([[0,0,0]]).loads.length,1);
});
test("hysteresis retains old chunks and canceled completions cannot resurrect them",()=>{
 const s=new ChunkStream({loadRadius:0,keepRadius:1,maxInFlight:2});
 const a=s.update([[0,0,0]]).loads[0];s.complete(a.cell,a.token,true);
 const b=s.update([[1,0,0]]);assert.equal(b.unloads.length,0);
 const c=s.update([[10,0,0]]);assert.deepEqual(c.unloads,[[0,0,0]]);assert.equal(c.cancellations[0].token,b.loads[0].token);
 assert.equal(s.complete(b.loads[0].cell,b.loads[0].token,true).status,"stale");
 assert.equal(s.complete(c.loads[0].cell,c.loads[0].token,true).status,"loaded");assert.deepEqual(s.resident(),[[10,0,0]]);
});
test("multiple observers deduplicate, 3D volume and capacity are explicit",()=>{
 const s=new ChunkStream({loadRadius:1,keepRadius:1,dimensions:3,capacity:2,maxInFlight:2});
 const r=s.update([[0,0,0],[0,0,0]],{maxLoads:99});assert.equal(r.loads.length,2);assert.equal(r.missing,25);assert.equal(r.capacityBlocked,true);
 assert.equal(s.complete(r.loads[0].cell,r.loads[0].token,false).status,"failed");
 const next=s.update([[0,0,0]]);assert.deepEqual(next.loads[0].cell,r.loads[0].cell);assert.notEqual(next.loads[0].token,r.loads[0].token);
});
test("empty observer set drains residency and pending requests with caps",()=>{
 const s=new ChunkStream({loadRadius:1,keepRadius:1,maxInFlight:4});
 const a=s.update([[0,0,0]]);for(const r of a.loads.slice(0,2))s.complete(r.cell,r.token,true);
 const b=s.update([],{maxUnloads:1,maxCancels:1});assert.equal(b.loaded,1);assert.equal(b.inFlight,1);
 const c=s.update([]);assert.equal(c.loaded,0);assert.equal(c.inFlight,0);assert.deepEqual(s.resident(),[]);
});
