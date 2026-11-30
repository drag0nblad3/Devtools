import test from "node:test";import assert from "node:assert/strict";
import {compileTiles,solveTiles} from "../lib/socket-tiles.mjs";
const tiles=[{id:"solid",sockets:["wall","wall","wall","wall"]},{id:"end",sockets:["open","wall","wall","wall"],rotations:[0,1,2,3],tags:["opening"]},{id:"straight",sockets:["open","wall","open","wall"],rotations:[0,1],tags:["opening"]}];
test("rotation, fixed cells, boundary and adjacency with quotas",()=>{
 assert.deepEqual(compileTiles(tiles).find(v=>v.tile==="end"&&v.turn===1).sockets,["wall","open","wall","wall"]);
 const spec={width:4,height:3,tiles,boundary:"wall",holes:[5],pins:[{cell:0,tile:"end",turn:1}],limits:[{tag:"opening",min:2,max:5}]};
 for(let seed=0;seed<12;seed++){
  const a=solveTiles(spec,{seed,maxWork:1000000});assert.equal(a.status,"solved");assert.deepEqual(a,solveTiles(spec,{seed,maxWork:1000000}));
  const cells=new Map(a.cells.map(x=>[x.cell,x]));assert.equal(cells.size,11);assert.equal(cells.get(0).turn,1);
  for(const c of cells.values())for(const [dir,j] of [[0,c.cell>=4?c.cell-4:-1],[1,c.cell%4<3?c.cell+1:-1],[2,c.cell+4<12?c.cell+4:-1],[3,c.cell%4>0?c.cell-1:-1]])assert.equal(c.sockets[dir],cells.get(j)?.sockets[(dir+2)%4]??"wall");
  assert.ok(a.cells.filter(c=>c.tile!=="solid").length>=2&&a.cells.filter(c=>c.tile!=="solid").length<=5)
 }
});
test("incompatible boundary is explicit",()=>assert.equal(solveTiles({width:1,height:1,tiles:[{id:"x",sockets:["open","open","open","open"]}],boundary:"wall"}).status,"unsatisfiable"));
