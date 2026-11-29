import test from "node:test";
import assert from "node:assert/strict";
import {Spatial3D,segmentBox} from "../lib/spatial-3d.mjs";
import {Random} from "../lib/simulation.mjs";
test("multi-cell boxes deduplicate, move, remove and respect negative coordinates",()=>{
 const s=new Spatial3D({cellSize:2});
 s.put("a",[-3,-1,-1],[2,1,1]);s.put("b",[8,0,0],[9,1,1]);
 const q=s.box([-4,-2,-2],[4,2,2]);assert.deepEqual(q.hits.map(x=>x.id),["a"]);assert.equal(q.checks,1);assert.ok(q.visits>1);
 s.put("a",[9,0,0],[10,1,1]);assert.equal(s.box([-4,-2,-2],[4,2,2]).hits.length,0);
 assert.deepEqual(s.sphere([8,0,0],1).hits.map(x=>x.id),["a","b"]);assert.ok(s.remove("b"));assert.equal(s.get("b"),null);
});
test("3D spatial queries match brute-force oracle across moving population",()=>{
 const rng=new Random(31),s=new Spatial3D({cellSize:5,maxCells:10000}),boxes=new Map();
 for(let i=0;i<1500;i++){const min=Array.from({length:3},()=>rng.int(160)-80),max=min.map(v=>v+1+rng.int(4)),id=String(i);boxes.set(id,{min,max});s.put(id,min,max)}
 let checks=0;
 for(let k=0;k<80;k++){
  const id=String(rng.int(1500)),min=Array.from({length:3},()=>rng.int(160)-80),max=min.map(v=>v+2);s.put(id,min,max);boxes.set(id,{min,max});
  const center=Array.from({length:3},()=>rng.int(160)-80),r=8,q=s.sphere(center,r);checks+=q.checks;
  const expected=[...boxes].filter(([,b])=>Math.hypot(...center.map((v,i)=>Math.max(b.min[i]-v,0,v-b.max[i])))<=r).map(([id])=>id).sort();
  assert.equal(q.status,"complete");assert.deepEqual(q.hits.map(x=>x.id),expected);
 }
 assert.ok(checks<120000/10);
});
test("spatial budgets are explicit; invalid movement preserves prior record",()=>{
 const s=new Spatial3D({cellSize:1,maxCells:27,capacity:2});s.put("a",[0,0,0],[1,1,1]);s.put("b",[0,0,0],[0,0,0]);
 assert.equal(s.put("c",[0,0,0],[0,0,0]),false);assert.equal(s.box([0,0,0],[1,1,1],{maxChecks:1}).status,"budget");
 assert.equal(s.box([0,0,0],[1,1,1],{maxVisits:1}).status,"budget");
 assert.throws(()=>s.put("a",[0,0,0],[10,10,10]));assert.deepEqual(s.get("a").max,[1,1,1]);
});
test("segment slab handles stationary axes, endpoint and initial overlap",()=>{
 assert.deepEqual(segmentBox([-2,0,0],[2,0,0],[-1,-1,-1],[1,1,1]),{enter:.25,exit:.75});
 assert.equal(segmentBox([-2,2,0],[2,2,0],[-1,-1,-1],[1,1,1]),null);
 assert.deepEqual(segmentBox([0,0,0],[0,0,0],[-1,-1,-1],[1,1,1]),{enter:0,exit:1});
 assert.deepEqual(segmentBox([-2,0,0],[-1,0,0],[-1,-1,-1],[1,1,1]),{enter:1,exit:1});
});
