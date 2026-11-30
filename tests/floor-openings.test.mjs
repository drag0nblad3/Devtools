import test from "node:test";import assert from "node:assert/strict";
import {cutFloorOpenings} from "../lib/floor-openings.mjs";
test("overlapping cuts remove the union exactly and preserve labelled landing connectivity",()=>{
 const width=12,height=10,cells=Array.from({length:width*height},(_,i)=>i%width<6?1:2),openings=[{id:"a",x:4,y:3,width:3,height:4},{id:"b",x:5,y:4,width:3,height:4}],anchors=[{id:"left",x:1,y:1},{id:"right",x:10,y:1}];
 const spec={width,height,cells,openings,anchors,footprint:3},a=cutFloorOpenings(spec);
 assert.equal(a.status,"complete");assert.equal(a.removed,18);assert.equal(cells.filter(Boolean).length,120);
 assert.equal(a.cells.filter(Boolean).length,102);assert.deepEqual(a,cutFloorOpenings({...spec,openings:[...openings].reverse()}));
 const restored=Array(120).fill(0);for(const r of a.regions)for(let y=r.y;y<r.y+r.height;y++)for(let x=r.x;x<r.x+r.width;x++)restored[y*width+x]=r.kind;assert.deepEqual(restored,a.cells);
 assert.equal(cutFloorOpenings({...spec,maxRemoved:1}).status,"budget");
 assert.equal(cutFloorOpenings({...spec,anchors:[{id:"bad",x:4,y:3}]}).status,"unsupported_landing")
});
test("cut that separates landings is rejected without candidate publication",()=>{
 const r=cutFloorOpenings({width:7,height:5,cells:Array(35).fill(1),openings:[{id:"cut",x:3,y:0,width:1,height:5}],anchors:[{id:"a",x:1,y:2},{id:"b",x:5,y:2}]});
 assert.equal(r.status,"disconnected_landing");assert.equal(r.cells,null);assert.deepEqual(r.unreachable,["b"])
});
