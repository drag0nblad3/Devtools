import test from "node:test";
import assert from "node:assert/strict";
import {closestApproach,steer} from "../lib/local-steering.mjs";
import {GranularLattice} from "../lib/granular-lattice.mjs";
const disc=(id,x,y,vx=0,vy=0)=>({id,position:[x,y],velocity:[vx,vy],radius:.3});
test("closest approach predicts moving contact within horizon",()=>{
 assert.deepEqual(closestApproach([2,0],[-2,0],2),{time:1,distance:0});
 assert.deepEqual(closestApproach([2,0],[2,0],1),{time:0,distance:2});
});
test("unobstructed desired motion and acceleration limit",()=>{
 const a=steer(disc("a",0,0),[1,0],[],{maxAcceleration:2,dt:.1});
 assert.equal(a.status,"clear");assert.ok(Math.abs(a.velocity[0]-.2)<1e-10);assert.equal(a.velocity[1],0);
});
test("local obstacle changes unsafe motion and does not depend on input order",()=>{
 const p=disc("a",0,0),ns=[disc("b",1,0),disc("c",8,0)];
 const r=steer(p,[1,0],ns,{horizon:2});
 assert.equal(r.status,"clear");assert.ok(r.velocity[0]<.9);assert.ok(r.clearance>=-1e-9);
 assert.deepEqual(r,steer(p,[1,0],ns.slice().reverse(),{horizon:2}));
 assert.equal(steer(p,[1,0],ns,{maxNeighbors:1}).status,"budget");
});
test("overlapping disc can separate, impossible contacts reported",()=>{
 const p=disc("a",0,0),n=disc("b",.2,0);
 const r=steer(p,[-1,0],[n]);
 assert.ok(r.velocity[0]<0);assert.ok(r.status==="separating");
 assert.equal(steer(p,[0,0],[n],{maxSpeed:0,maxAcceleration:0}).status,"conflict");
});
test("granules move one layer per tick, preserve material and cannot enter walls",()=>{
 const g=new GranularLattice(3,5);g.place(1,4,0,7);g.place(1,0,0,65535);
 assert.equal(g.step({slide:false}).moved,1);assert.equal(g.sample(1,3),7);
 for(let i=0;i<5;i++)g.step({slide:false});
 assert.equal(g.sample(1,1),7);assert.equal(g.sample(1,0),65535);assert.equal(g.count,1);
 assert.equal(g.excavate(1,1),7);assert.equal(g.count,0);assert.equal(g.excavate(1,0),null);
});
test("3D granular transport conserves each material and replays",()=>{
 const run=()=>{const g=new GranularLattice(9,9,{depth:5,seed:17});
 for(let z=0;z<5;z++)for(let x=0;x<9;x++)g.place(x,0,z,65535);
 for(let y=4;y<8;y++)for(let z=1;z<4;z++)for(let x=3;x<6;x++)g.place(x,y,z,1+(x%2));
 let moved=0;for(let t=0;t<30;t++)moved+=g.step().moved;
 const s=[...g.snapshot()];assert.equal(s.filter(x=>x===1).length,12);assert.equal(s.filter(x=>x===2).length,24);
 assert.equal(g.count,36);assert.ok(moved>0);return s};
 assert.deepEqual(run(),run());
});
test("sealed corners cannot leak granules",()=>{
 const g=new GranularLattice(3,2);g.place(1,1,0,2);
 for(const [x,y] of [[0,1],[2,1],[1,0]])g.place(x,y,0,65535);
 assert.equal(g.step().moved,0);assert.equal(g.sample(1,1),2);
});
