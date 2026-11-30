import test from "node:test";
import assert from "node:assert/strict";
import {PersistentBroadphase} from "../lib/persistent-broadphase.mjs";
import {sweepPairs} from "../lib/broadphase.mjs";
import {Random} from "../lib/simulation.mjs";
const sortPairs=p=>p.map(x=>JSON.stringify(x)).sort();
test("fat bounds retain candidates through small moves including new exact contacts",()=>{
 const p=new PersistentBroadphase({margin:1});
 p.put("a",[0,0,0],[1,1,1]);p.put("b",[1.5,0,0],[2.5,1,1]);
 assert.equal(p.pairs().pairs.length,0);
 assert.equal(p.put("a",[.5,0,0],[1.5,1,1]).reindexed,false);
 assert.deepEqual(p.pairs().pairs,[["a","b"]]);
 assert.ok(p.remove("b"));assert.equal(p.pairs().candidates,0);
});
test("moving population agrees with full sweep after every update",()=>{
 const r=new Random(73),p=new PersistentBroadphase({margin:1,cellSize:4}),boxes=new Map();
 const put=(id,min)=>{const max=min.map(v=>v+2),q=p.put(id,min,max);assert.equal(q.status,"updated");boxes.set(id,{id,min,max});return q};
 for(let i=0;i<300;i++)put(String(i),Array.from({length:3},()=>r.int(40)-20));
 let reused=0;
 for(let tick=0;tick<60;tick++){
  for(let j=0;j<20;j++){const id=String(r.int(300)),b=boxes.get(id);if(!put(id,b.min.map(v=>v+(r.int(3)-1)*.25)).reindexed)reused++}
  assert.deepEqual(sortPairs(p.pairs().pairs),sortPairs(sweepPairs([...boxes.values()]).pairs));
 }
 assert.ok(reused>800);
});
test("capacity and incomplete pair query never silently publish invalid updates",()=>{
 const p=new PersistentBroadphase({margin:0,maxPairs:1});
 p.put("a",[0,0,0],[1,1,1]);p.put("b",[0,0,0],[1,1,1]);const rev=p.revision;
 assert.equal(p.put("c",[0,0,0],[1,1,1]).status,"pair_capacity");assert.equal(p.revision,rev);
 p.put("c",[3,0,0],[4,1,1]);assert.equal(p.put("c",[0,0,0],[1,1,1]).status,"pair_capacity");
 assert.deepEqual(p.pairs().pairs,[["a","b"]]);
 const q=new PersistentBroadphase();for(const id of ["a","b","c"])q.put(id,[0,0,0],[1,1,1]);
 assert.equal(q.pairs({maxChecks:1}).status,"budget");
});
