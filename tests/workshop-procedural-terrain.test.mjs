import {test} from "node:test";
import assert from "node:assert/strict";
import {ProceduralTerrain} from "../lib/procedural-terrain.mjs";
import {createGeologyNoise} from "../lib/geology-noise.mjs";
import {terrainLodErrors,selectTerrainLod} from "../lib/terrain-lod-policy.mjs";
import {terrainNavigationTile,terrainRouteCurrent} from "../lib/terrain-navigation-tile.mjs";
import {routeTerrainTiles} from "../lib/terrain-tile-route.mjs";
import {erosionTerrainPatch} from "../lib/terrain-deformation.mjs";
import {runProceduralTerrainStress} from "../examples/workshop-procedural-terrain.mjs";
const sample=(x,y)=>x*x+y*y,opts={sample,baseId:"quadratic-v1",chunkSize:8,cacheWeight:20000};
const edge=(m,x)=>m.vertices.map((p,i)=>({p,n:m.normals[i],uv:m.uv[i]})).filter(v=>v.p[0]===x);
test("global procedural chunks have exact negative-coordinate seams and order-independent generation",()=>{
 const a=new ProceduralTerrain(opts),b=new ProceduralTerrain(opts);
 const left=a.mesh(-1,-1).mesh,right=a.mesh(0,-1).mesh;
 assert.deepEqual(edge(left,0),edge(right,0));assert.deepEqual(b.mesh(0,-1).mesh,right);assert.deepEqual(b.mesh(-1,-1).mesh,left);
 assert.ok(a.stats().cacheWeight<=20000);
});
test("edits invalidate seam halo but preserve unrelated caches; sparse saves restore unloaded edits",()=>{
 const a=new ProceduralTerrain({...opts,cacheWeight:100000});a.mesh(-1,0);a.mesh(2,2);assert.equal(a.mesh(2,2).hit,true);
 const r=a.commit({expected:0,patch:[{x:0,y:0,from:0,to:9}]});assert.equal(r.status,"committed");assert.equal(r.chunks.length,4);
 assert.equal(a.mesh(-1,0).hit,false);assert.equal(a.mesh(2,2).hit,true);assert.equal(a.chunkRevision(2,2),0);
 const save=JSON.parse(JSON.stringify(a.checkpoint())),b=new ProceduralTerrain(opts).restore(save);
 assert.equal(b.heightAt(0,0),9);assert.deepEqual(b.mesh(-1,0).mesh,a.mesh(-1,0).mesh);assert.equal(b.chunkRevision(2,2),1);
 assert.equal(b.commit({expected:1,patch:[{x:0,y:0,from:9,to:0}]}).status,"committed");assert.equal(b.checkpoint().overrides.length,0);
 assert.throws(()=>new ProceduralTerrain({...opts,baseId:"wrong"}).restore(save));
});
test("procedural commits are atomic on conflict, dirty and override budgets",()=>{
 const w=new ProceduralTerrain({...opts,maxOverrides:1});
 const patch=[{x:0,y:0,from:0,to:3},{x:1,y:1,from:2,to:4}];
 assert.equal(w.commit({expected:0,patch}).status,"capacity");assert.equal(w.heightAt(0,0),0);
 assert.equal(w.commit({expected:0,patch:[patch[0]],maxDirty:1}).status,"budget");
 assert.equal(w.commit({expected:0,patch:[{...patch[0],from:9}]}).status,"conflict");assert.equal(w.revision,0);
 const limited=new ProceduralTerrain({...opts,maxChangedChunks:1});assert.equal(limited.commit({expected:0,patch:[patch[0]]}).status,"revision_capacity");assert.equal(limited.revision,0);
});
test("LOD selects visible detail using conservative terrain error and distance",()=>{
 const flat=new ProceduralTerrain({...opts,sample:()=>0}).mesh(0,0).mesh;
 const rough=new ProceduralTerrain(opts).mesh(0,0).mesh;
 const a=terrainLodErrors(flat,[1,2,4,8]),b=terrainLodErrors(rough,[1,2,4,8]);
 assert.equal(selectTerrainLod({errors:a,distance:1,focalPixels:100}).step,8);
 assert.equal(selectTerrainLod({errors:b,distance:1,focalPixels:100}).step,1);
 assert.equal(selectTerrainLod({errors:b,distance:100000,focalPixels:100}).step,8);
 assert.equal(selectTerrainLod({errors:b,distance:1,focalPixels:100,visible:false}).status,"hidden");
});
test("navigation revisions invalidate only affected tiles and changed cross-border edges",()=>{
 const w=new ProceduralTerrain({...opts,sample:()=>0});const build=(x,y)=>terrainNavigationTile({x,y,chunkSize:8,sample:(a,b)=>w.heightAt(a,b),maxRise:1,revision:w.chunkRevision(x,y)});
 const left=build(-1,0),far=build(2,0),cross=t=>t.edges.some(e=>e.from[0]===-1&&e.from[1]===0&&e.to[0]===0&&e.to[1]===0);
 assert.ok(cross(left));w.commit({expected:0,patch:[{x:0,y:0,from:0,to:4}]});assert.equal(cross(build(-1,0)),false);
 const current=d=>terrainRouteCurrent({dependencies:[d],revisionAt:(x,y)=>w.chunkRevision(x,y)});
 assert.equal(current(left),false);assert.equal(current(far),true);
});
test("erosion patch conserves integer mass and respects bedrock",()=>{
 const sample=(x,y)=>x===1&&y===1?20:0;
 const r=erosionTerrainPatch({x:0,y:0,width:3,height:3,sample,bedrock:()=>0,talus:1,iterations:4});
 assert.equal(r.status,"complete");assert.equal(r.residual,0);assert.ok(r.patch.length>1);
 assert.equal(r.patch.reduce((s,p)=>s+p.to-p.from,0),0);assert.ok(r.patch.every(p=>p.to>=0));
 assert.equal(erosionTerrainPatch({x:0,y:0,width:3,height:3,sample,iterations:4,maxVisits:1}).status,"budget");
});
test("moving-observer procedural stress is deterministic and bounded",()=>{
 const a=runProceduralTerrainStress({frames:80}),b=runProceduralTerrainStress({frames:80});
 assert.deepEqual(a,b);assert.ok(a.loads>25);assert.ok(a.unloads>0);assert.ok(a.cacheHits>0);assert.ok(a.peakResident<=25);assert.ok(a.peakCache<=320000);assert.equal(a.edits,16);assert.equal(a.erosionResidual,0);assert.ok(a.triangles<=a.fullTriangles);
});

test("existing graph router consumes localized terrain tiles and rejects stale route dependencies",()=>{
 const w=new ProceduralTerrain({...opts,sample:()=>0}),revisionAt=(x,y)=>w.chunkRevision(x,y);
 const build=(x,y)=>terrainNavigationTile({x,y,chunkSize:8,sample:(a,b)=>w.heightAt(a,b),maxRise:1,revision:revisionAt(x,y)});
 const tiles=[build(-1,0),build(0,0),build(2,0)];
 const route=routeTerrainTiles({tiles,start:[-2,0],goal:[2,0],revisionAt});
 assert.equal(route.status,"found");assert.equal(route.cost,4);assert.equal(route.dependencies.length,2);
 const far=routeTerrainTiles({tiles,start:[16,0],goal:[18,0],revisionAt});
 w.commit({expected:0,patch:[{x:0,y:0,from:0,to:5}]});
 assert.equal(terrainRouteCurrent({dependencies:route.dependencies,revisionAt}),false);
 assert.equal(terrainRouteCurrent({dependencies:far.dependencies,revisionAt}),true);
 assert.equal(routeTerrainTiles({tiles,start:[-2,0],goal:[2,0],revisionAt}).status,"stale");
 const rebuilt=routeTerrainTiles({tiles:[build(-1,0),build(0,0),tiles[2]],start:[-2,0],goal:[2,0],revisionAt});
 assert.equal(rebuilt.status,"found");assert.equal(rebuilt.cost,6);assert.ok(rebuilt.path.every(p=>p[0]!==0||p[1]!==0));
});
