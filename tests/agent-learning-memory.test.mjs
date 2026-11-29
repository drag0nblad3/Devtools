import test from "node:test";
import assert from "node:assert/strict";
import {SpatialMemory} from "../lib/spatial-memory.mjs";
import {IndividualLearning} from "../lib/individual-learning.mjs";
const cell=(x,y,cost=1,z=0)=>({cell:[x,y,z],cost});
const actions=[{id:"a",legal:true},{id:"b",legal:true},{id:"forbidden",legal:false}];
test("private maps route around observed walls, never through unknown cells",()=>{
 const a=new SpatialMemory(),b=new SpatialMemory();
 a.observe([cell(0,0),cell(1,0,0),cell(2,0),cell(0,1),cell(1,1),cell(2,1)],0);
 const r=a.route([0,0,0],[2,0,0],0);
 assert.equal(r.cost,4);assert.equal(r.path.length,5);
 assert.equal(b.route([0,0,0],[2,0,0],0).status,"unknown_start");
 assert.equal(a.route([0,0,0],[3,0,0],0).status,"unknown_goal");
 assert.equal(a.route([0,0,0],[2,0,0],0,{maxExpansions:1}).status,"budget");
});
test("frontier stops at known cell, prefers cheaper paths and returns unknown neighbors",()=>{
 const m=new SpatialMemory();
 m.observe([cell(0,0),cell(1,0,3),cell(-1,0,1),cell(0,1,0),cell(0,-1,0)],0);
 const r=m.route([0,0,0],null,0);
 assert.deepEqual(r.path,[[0,0,0],[-1,0,0]]);assert.ok(r.unknown.length>0);
 assert.equal(m.sample(r.unknown[0],0),null);
});
test("bounded memory expires, returns copies and allows observed terrain changes",()=>{
 const m=new SpatialMemory({capacity:2,maxAge:4});
 m.observe([cell(0,0),cell(1,0),cell(2,0)],0);assert.equal(m.sample([0,0,0],0),null);
 m.sample([1,0,0],1).cell[0]=99;assert.deepEqual(m.sample([1,0,0],1).cell,[1,0,0]);
 m.observe([cell(1,0,0)],2);assert.equal(m.route([2,0,0],[1,0,0],2).status,"unreachable");
 assert.equal(m.sample([2,0,0],5),null);assert.throws(()=>m.sample([2,0,0],4));
});
test("3D personal routes support observed vertical links on face-connected lattice",()=>{
 const m=new SpatialMemory({dimensions:3});m.observe([cell(0,0),cell(0,0,2,1),cell(1,0,1,1)],0);
 assert.equal(m.route([0,0,0],[1,0,1],0).cost,3);
});
test("learned rewards belong to individual and context, not other agents",()=>{
 const a=new IndividualLearning("a",{alpha:1,exploration:0}),b=new IndividualLearning("b",{alpha:1,exploration:0});
 let q=a.choose("dry",actions);assert.equal(q.action,"a");assert.ok(a.reward(q.token,0));
 q=a.choose("dry",actions);assert.equal(q.action,"b");assert.ok(a.reward(q.token,1));
 assert.equal(a.choose("dry",actions).action,"b");
 assert.equal(b.choose("dry",actions).action,"a");
 const c=new IndividualLearning("c",{alpha:1,exploration:0});
 q=c.choose("dry",actions);c.reward(q.token,0);assert.equal(c.choose("wet",actions).action,"a");
});
test("learning receipt validation, legality, deterministic exploration, eviction",()=>{
 const run=()=>{const l=new IndividualLearning("agent",{seed:19,capacity:2,exploration:.8});const chosen=[];
 for(let i=0;i<100;i++){const q=l.choose(String(i%3),actions);assert.notEqual(q.action,"forbidden");assert.equal(l.choose("other",actions).status,"awaiting_reward");assert.equal(l.reward(q.token+1,1),false);l.reward(q.token,i%2);chosen.push(q.action)}
 assert.ok(l.estimates().length<=2);return chosen};
 assert.deepEqual(run(),run());
 const l=new IndividualLearning("x");assert.equal(l.choose("c",[{id:"a",legal:false}]).status,"no_legal_action");
 const q=l.choose("c",actions);assert.throws(()=>l.reward(q.token,2));assert.ok(l.cancel(q.token));assert.deepEqual(l.estimates(),[]);
});
