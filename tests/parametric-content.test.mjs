import test from "node:test";import assert from "node:assert/strict";
import {sampleParameters,instantiateTemplate} from "../lib/parametric-content.mjs";import {parametricMesh} from "../examples/parametric-mesh.mjs";
test("stable named streams, derived measurements, overrides and exact data substitution",()=>{
 const d=[{id:"a",kind:"integer",min:2,max:8,step:2},{id:"b",kind:"derived",terms:[{parameter:"a",scale:3}],offset:1},{id:"c",kind:"choice",values:[{value:{tag:"x"}},{value:[1,2]}]}];
 const a=sampleParameters(d,{seed:7}),b=sampleParameters([{id:"new",kind:"uniform",min:0,max:1},...d.slice().reverse()],{seed:7});
 assert.equal(a.a,b.a);assert.equal(a.b,3*a.a+1);assert.deepEqual(a.c,b.c);
 assert.equal(sampleParameters(d,{overrides:{a:4}}).b,13);assert.throws(()=>sampleParameters(d,{overrides:{a:3}}));assert.throws(()=>sampleParameters(d,{overrides:{b:1}}));
 const out=instantiateTemplate({value:{$parameter:"a"},child:{$parameter:"c"}},a);assert.deepEqual(out,{value:a.a,child:a.c});
 assert.throws(()=>instantiateTemplate({$parameter:"missing"},a));assert.throws(()=>instantiateTemplate([1,2],a,{maxNodes:1}));
 assert.throws(()=>sampleParameters([{id:"a",kind:"derived",terms:[{parameter:"a"}]}]),/cyclic/)
});
test("50 parametric recipes, three valid LOD meshes each",()=>{
 const hashes=new Set();
 for(let seed=0;seed<50;seed++){const a=parametricMesh(seed);assert.deepEqual(a,parametricMesh(seed));assert.ok(a.lods.every(l=>l.report.ok));assert.ok(a.lods[0].report.triangles>a.lods[1].report.triangles);hashes.add(JSON.stringify(a.recipe))}
 assert.ok(hashes.size>40)
});
