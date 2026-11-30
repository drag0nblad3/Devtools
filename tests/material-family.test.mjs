import test from "node:test";import assert from "node:assert/strict";
import {generateMaterialFamily} from "../lib/material-family.mjs";import {texture} from "../lib/texture.mjs";
test("coordinated palette, named variation and periodic wear maps",()=>{
 const palette={base:[100,120,140],wear:[70,60,50]},materials=[{id:"surface",kind:"metal",color:"base",variants:2,variation:.1,wear:{color:"wear",coverage:.5,frequency:4,roughness:.9,metallic:.1}},{id:"trim",kind:"fabric",color:"base"}],spec={seed:9,palette,materials,size:32};
 const a=generateMaterialFamily(spec);assert.equal(a.status,"complete");assert.deepEqual(a,generateMaterialFamily({...spec,materials:[...materials].reverse()}));
 assert.deepEqual(a.materials.filter(x=>x.material==="surface"),generateMaterialFamily({...spec,materials:[materials[0]]}).materials);
 const m=a.materials[0];assert.notEqual(m.seed,a.materials[1].seed);assert.ok(m.coverage>0&&m.coverage<1);assert.equal(m.maps.wear.length,32*32*3);
 const original=texture({kind:m.kind,seed:m.seed,base:m.base,size:32,strength:.05});assert.deepEqual(m.maps.normal,original.maps.normal);assert.deepEqual(m.maps.height,original.maps.height);assert.notDeepEqual(m.maps.albedo,original.maps.albedo);
 assert.equal(generateMaterialFamily({...spec,maxPixels:1}).status,"budget")
});
test("full and zero coverage endpoints, bounded pixels",()=>{
 const palette={a:[100,120,140],b:[30,50,70]},m={id:"a",kind:"stone",color:"a",wear:{color:"b",coverage:1,roughness:.5,metallic:1}},spec={palette,materials:[m],size:16};
 const a=generateMaterialFamily(spec).materials[0];assert.equal(a.coverage,1);assert.ok(a.maps.wear.every(v=>v===255));assert.deepEqual([...a.maps.albedo.slice(0,3)],palette.b);assert.deepEqual([...a.maps.orm.slice(0,3)],[255,128,255]);
 const b=generateMaterialFamily({...spec,materials:[{...m,wear:{...m.wear,coverage:0}}]}).materials[0];assert.equal(b.coverage,0);assert.ok(b.maps.wear.every(v=>v===0))
});
