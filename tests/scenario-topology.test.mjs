import test from "node:test";import assert from "node:assert/strict";
import {generateTopology,topologyIndex,placeRooms} from "../lib/scenario-topology.mjs";
test("seeded connected room topology and exact distance constraints across 100 seeds",()=>{
 for(let seed=0;seed<100;seed++){
  const options={width:12,height:8,rooms:40,loops:4,seed};const g=generateTopology(options);assert.deepEqual(g,generateTopology(options));const idx=topologyIndex(g);assert.equal(g.rooms.length,40);assert.equal(g.edges.length,39+g.loops);assert.equal(idx.distances(g.start).size,40);
  const p=placeRooms(g,{count:4,minDistance:3,anchors:[g.start],excluded:[g.start],seed});const selected=[g.start,...p.selected];
  for(let i=0;i<selected.length;i++)for(let j=i+1;j<selected.length;j++)assert.ok(idx.distances(selected[i]).get(selected[j])>=3)
 }
});
test("explicit loop/placement shortfall, budget and invalid graph",()=>{
 const g=generateTopology({width:4,height:1,rooms:4,loops:1});assert.equal(g.status,"loop_shortfall");assert.equal(placeRooms(g,{count:4,minDistance:5}).status,"shortfall");assert.equal(placeRooms(g,{count:2,maxChecks:0}).status,"budget");assert.throws(()=>topologyIndex({...g,edges:[]}),/disconnected/);
});
