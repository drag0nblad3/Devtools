import test from "node:test";import assert from "node:assert/strict";
import {occupancyRegions,boundaryWalls} from "../lib/occupancy-regions.mjs";import {realizeRooms} from "../lib/room-realization.mjs";import {generateTopology} from "../lib/scenario-topology.mjs";
test("greedy labelled rectangles reconstruct exact occupancy",()=>{
 const c=[1,1,2,2,1,0,2,2,1,1,0,2],r=occupancyRegions(4,3,c),out=Array(c.length).fill(0);
 for(const a of r)for(let y=a.y;y<a.y+a.height;y++)for(let x=a.x;x<a.x+a.width;x++){assert.equal(out[y*4+x],0);out[y*4+x]=a.kind}
 assert.deepEqual(out,c)
});
test("room floor and walls are disjoint and merged",()=>{
 const g=generateTopology({width:6,height:6,rooms:20,loops:3,seed:3}),a=realizeRooms(g,{corridor:3}),walls=boundaryWalls(a.width,a.height,a.floor),r=occupancyRegions(a.width,a.height,a.floor),w=occupancyRegions(a.width,a.height,walls);
 assert.ok(walls.every((v,i)=>!(v&&a.floor[i])));assert.equal(r.reduce((s,p)=>s+p.width*p.height,0),a.floor.reduce((s,v)=>s+v,0));assert.ok(r.length<a.floor.reduce((s,v)=>s+v,0)/3);assert.ok(w.length<walls.reduce((s,v)=>s+v,0))
});
