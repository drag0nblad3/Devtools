import test from "node:test";import assert from "node:assert/strict";
import {generateTopology} from "../lib/scenario-topology.mjs";import {realizeRooms,auditRoomRealization} from "../lib/room-realization.mjs";
test("100 seeds: physical floor crossings exactly match room edges",()=>{
 for(let seed=0;seed<100;seed++){
  const g=generateTopology({width:8,height:6,rooms:24,loops:3,seed}),a=realizeRooms(g,{seed,corridor:3});
  assert.ok(auditRoomRealization(g,a,{footprint:3}).ok);
  assert.deepEqual(a,realizeRooms({...g,rooms:[...g.rooms].reverse(),edges:[...g.edges].reverse()},{seed,corridor:3}));
 }
});
test("narrow corridor, accidental extra connection and severed connection are detectable",()=>{
 const g={width:2,height:2,start:0,rooms:[0,1,2,3],edges:[[0,1],[0,2],[2,3]]};
 const a=realizeRooms(g);assert.equal(auditRoomRealization(g,a,{footprint:3}).ok,false);
 const bad=structuredClone(a);for(let y=5;y<=16;y++)bad.floor[y*a.width+16]=1;
 assert.ok(auditRoomRealization(g,bad).extraEdges.includes("1:3"));
 const cut=structuredClone(a);for(let y=0;y<11;y++)cut.floor[y*a.width+10]=0;
 assert.ok(auditRoomRealization(g,cut).unreachable.includes(1))
});
