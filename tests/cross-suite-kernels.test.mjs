import {test} from "node:test";
import assert from "node:assert/strict";
import {classifyVisibility} from "../lib/visibility-bounds.mjs";
import {RevisionCache} from "../lib/revision-cache.mjs";
import {voxelSurface} from "../lib/voxel-surface.mjs";
import {groundwaterStep} from "../lib/groundwater-exchange.mjs";
import {trophicStep} from "../lib/trophic-transfer.mjs";
import {dirtyChunks} from "../lib/dirty-chunks.mjs";
import {rankInformation} from "../lib/information-value.mjs";
import {sweptBoxes} from "../lib/swept-box.mjs";
import {productionTick} from "../lib/production-tick.mjs";
import {partitionInterior} from "../lib/interior-partition.mjs";
import {createGeologicalSolids} from "../lib/geological-solids.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
test("voxel surface exact exposed quad counts for every binary 2x2x2 volume",()=>{
 for(let mask=0;mask<256;mask++){
  const sample=(x,y,z)=>x>=0&&x<2&&y>=0&&y<2&&z>=0&&z<2?(mask>>(x+2*y+4*z))&1:0;
  const mesh=voxelSurface({size:[2,2,2],sample});let cells=0,adj=0;
  for(let z=0;z<2;z++)for(let y=0;y<2;y++)for(let x=0;x<2;x++)if(sample(x,y,z)){cells++;adj+=sample(x+1,y,z)+sample(x,y+1,z)+sample(x,y,z+1)}
  assert.equal(mesh.quads,6*cells-2*adj);assert.equal(mesh.mesh.faces.length,2*mesh.quads);
 }
});
test("voxel mesh outward winding, ghost seam and budget",()=>{
 const sample=(x,y,z)=>x>=0&&x<2&&y===0&&z===0?2:0;
 const a=voxelSurface({size:[1,1,1],sample}),b=voxelSurface({origin:[1,0,0],size:[1,1,1],sample});
 assert.equal(a.quads+b.quads,10);assert.ok(a.mesh.materials.every(m=>m===2));
 for(const [mesh,c] of [[a.mesh,[.5,.5,.5]],[b.mesh,[1.5,.5,.5]]])for(const f of mesh.faces){
  const [u,v,w]=f.map(i=>mesh.vertices[i]),p=v.map((x,i)=>x-u[i]),q=w.map((x,i)=>x-u[i]),normal=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  assert.ok(normal.reduce((s,x,i)=>s+x*(u[i]-c[i]),0)>0);
 }
 assert.equal(voxelSurface({size:[1,1,1],sample,maxFaces:1}).mesh,null);
});
test("groundwater exchange scales multiple withdrawals and conserves water",()=>{
 const nodes=[{water:9,storage:1,base:0},{water:0,storage:1,base:0},{water:0,storage:1,base:0}];
 const out=groundwaterStep({nodes,edges:[{a:0,b:1,conductance:1},{a:0,b:2,conductance:2}]});
 near(out.water[0],0);near(out.water[1],3);near(out.water[2],6);near(out.residual,0);assert.equal(nodes[0].water,9);
 const same=groundwaterStep({nodes,edges:[],dt:0});assert.deepEqual([...same.water],[9,0,0]);
});
test("trophic competition respects opening biomass and accounts for waste",()=>{
 const r=trophicStep({biomass:[10,0,2],links:[{prey:0,predator:1,request:10,efficiency:.5},{prey:0,predator:2,request:10,efficiency:.5},{prey:1,predator:2,request:9,efficiency:1}]});
 assert.deepEqual([...r.biomass],[0,2.5,4.5]);near(r.waste,5);near(r.residual,0);assert.equal(r.transfers[2].consumed,0);
});
test("dirty chunk invalidation includes negative coordinates, halo and deduplication",()=>{
 const changes=[[[0,0,0],[0,0,0]],[[0,0,0],[0,0,0]]];
 const r=dirtyChunks({changes,chunkSize:8,halo:1});assert.equal(r.chunks.length,8);assert.deepEqual(r.chunks[0],[-1,-1,-1]);assert.deepEqual(r.chunks.at(-1),[0,0,0]);
 assert.equal(dirtyChunks({changes,chunkSize:8,halo:1,maxChunks:7}).status,"budget");
});
test("information value ranks perfect and uninformative observations",()=>{
 const r=rankInformation({prior:[.5,.5],actions:[{id:"a",utility:[10,0]},{id:"b",utility:[0,10]}],observations:[{id:"perfect",cost:1,outcomes:[[1,0],[0,1]]},{id:"blind",cost:1,outcomes:[[.5,.5],[.5,.5]]}]});
 assert.equal(r.baseline.score,5);assert.equal(r.ranked[0].id,"perfect");assert.equal(r.ranked[0].net,4);assert.equal(r.ranked[1].net,-1);assert.deepEqual(r.ranked[0].choices.map(c=>c.action),["a","b"]);
 assert.equal(rankInformation({prior:[1],actions:[{id:"a",utility:[1]}],observations:[],maxEvaluations:0}).status,"budget");
});
test("swept boxes handles relative motion, separation, initial contact and misses",()=>{
 const a={min:[0,0,0],max:[1,1,1]},b={min:[5,0,0],max:[6,1,1]};
 const hit=sweptBoxes({a,b,deltaA:[3,0,0],deltaB:[-5,0,0]});assert.equal(hit.time,.5);assert.deepEqual(hit.normal,[-1,0,0]);
 assert.equal(sweptBoxes({a,b,deltaA:[-10,0,0]}),null);assert.equal(sweptBoxes({a,b,deltaA:[10,10,0]}),null);
 assert.equal(sweptBoxes({a,b:a}).initialOverlap,true);
});
test("production chains consume only opening stock, with no phantom missing inputs",()=>{
 const recipes=[{id:"smelt",batches:4,inputs:[{id:"ore",quantity:2}],outputs:[{id:"metal",quantity:1}]},{id:"forge",batches:4,inputs:[{id:"metal",quantity:1}],outputs:[{id:"tool",quantity:1}]}];
 const a=productionTick({inventory:[{id:"ore",quantity:5}],recipes});assert.deepEqual(a.receipts.map(r=>r.batches),[2,0]);assert.ok(a.inventory.every(x=>Number.isSafeInteger(x.quantity)&&x.quantity>=0));
 const b=productionTick({inventory:a.inventory,recipes});assert.deepEqual(b.receipts.map(r=>r.batches),[0,2]);assert.equal(b.inventory.find(x=>x.id==="tool").quantity,2);
});
test("interior partitions cover every cell once and doors connect all rooms across 100 seeds",()=>{
 for(let seed=0;seed<100;seed++){
  const r=partitionInterior({width:23,height:17,minSize:3,maxRooms:14,seed}),seen=new Set(),ids=new Set(r.rooms.map(p=>p.id));
  for(const p of r.rooms){assert.ok(p.width>=3&&p.height>=3);for(let y=p.y;y<p.y+p.height;y++)for(let x=p.x;x<p.x+p.width;x++){const i=y*23+x;assert.ok(!seen.has(i));seen.add(i);assert.equal(r.owner[i],p.id)}}
  assert.equal(seen.size,23*17);assert.equal(r.doors.length,r.rooms.length-1);
  const visited=new Set([r.rooms[0].id]);for(let k=0;k<r.rooms.length;k++)for(const d of r.doors){assert.ok(ids.has(d.a)&&ids.has(d.b)&&d.a!==d.b);if(visited.has(d.a)||visited.has(d.b)){visited.add(d.a);visited.add(d.b)}}
  assert.equal(visited.size,r.rooms.length);
 }
});
test("geological solids can feed chunk meshes and excavation invalidation",()=>{
 const g=createGeologicalSolids({surface:()=>4,features:[{id:"c",kind:"cavity",from:[1.5,1.5,1.5],to:[2.5,1.5,1.5],radius:.7}]});
 const sample=(x,y,z)=>g.sample([x+.5,y+.5,z+.5]).solid?1:0;
 const mesh=voxelSurface({origin:[0,0,0],size:[4,4,4],sample});
 assert.equal(mesh.status,"complete");assert.ok(mesh.quads>16);
 assert.equal(dirtyChunks({changes:[[[1,1,1],[2,1,1]]],chunkSize:2,halo:1}).chunks.length,8);
});

test("frustum bounds agree with corner oracle and leave pending objects unclassified",()=>{
 const planes=[{normal:[1,1,0],offset:0},{normal:[-1,0,0],offset:3},{normal:[0,-1,0],offset:2}];
 const objects=Array.from({length:100},(_,i)=>({id:String(i),min:[i%10-5,Math.floor(i/10)-5,0],max:[i%10-4,Math.floor(i/10)-4,1]}));
 const r=classifyVisibility({planes,objects});
 for(const o of objects){
  const corners=[];for(const x of [o.min[0],o.max[0]])for(const y of [o.min[1],o.max[1]])for(const z of [o.min[2],o.max[2]])corners.push([x,y,z]);
  const side=(p,c)=>p.normal.reduce((s,v,k)=>s+v*c[k],p.offset);
  const outside=planes.some(p=>corners.every(c=>side(p,c)<0)),inside=planes.every(p=>corners.every(c=>side(p,c)>=0));
  assert.equal(r.outside.includes(o.id),outside);assert.equal(r.inside.includes(o.id),inside);
 }
 const stopped=classifyVisibility({planes,objects,maxChecks:0});assert.equal(stopped.pending.length,100);assert.equal(stopped.visible.length,0);
});
test("weighted LRU refuses stale revisions and reports evictions for caller disposal",()=>{
 const c=new RevisionCache({capacity:5});
 c.put("a","1","old",2);c.put("b","1","b",2);assert.equal(c.get("a","2").hit,false);assert.equal(c.get("a","1").value,"old");
 const r=c.put("c","1","c",3);assert.deepEqual(r.evicted.map(x=>x.key),["b"]);assert.equal(c.used,5);
 assert.equal(c.put("a","2","huge",6).stored,false);assert.equal(c.get("a","1").hit,true);
 assert.equal(c.put("a","2","new",2).evicted[0].value,"old");assert.equal(c.get("a","1").hit,false);
 assert.equal(c.invalidate("a").value,"new");assert.equal(c.used,3);
});
