import {test} from "node:test";
import assert from "node:assert/strict";
import {structuralCascade} from "../lib/structure.mjs";
import {solveParticles} from "../lib/particle-constraints.mjs";
import {sweepPairs,sweptBounds} from "../lib/broadphase.mjs";
const nodes=[{id:"roof",mass:8,anchor:false},{id:"left",mass:1,anchor:false},{id:"right",mass:1,anchor:false},{id:"ground",mass:0,anchor:true}];
const links=[{id:"rl",from:"roof",to:"left",capacity:6},{id:"rr",from:"roof",to:"right",capacity:6},{id:"lg",from:"left",to:"ground",capacity:20},{id:"rg",from:"right",to:"ground",capacity:20}];
test("stable redundant support conserves load",()=>{const r=structuralCascade(nodes,links);assert.equal(r.status,"stable");assert.equal(r.loads.ground,10);assert.equal(r.forces.rl,4)});
test("removal overloads remaining support and cascades",()=>{const r=structuralCascade(nodes,links,{removed:["left"]});assert.equal(r.status,"stable");assert.ok(r.broken.includes("rr"));assert.ok(r.destroyed.includes("roof"));assert.equal(r.loads.ground,1)});
test("budget does not claim stability",()=>assert.equal(structuralCascade(nodes,links,{removed:["left"],maxRounds:1}).status,"budget"));
test("reject support cycles",()=>assert.throws(()=>structuralCascade(nodes,[...links,{id:"cycle",from:"left",to:"roof",capacity:10}])));
const p=(x,y,invMass=1)=>({position:[x,y,0],velocity:[0,0,0],invMass});
test("distance constraint preserves fixed anchor",()=>{const r=solveParticles([p(0,2,0),p(3,2)],[{a:0,b:1,length:1}],{gravity:[0,0,0]});assert.deepEqual(r.particles[0].position,[0,2,0]);assert.ok(r.maxError<1e-8)});
test("coincident particles separate and remain finite",()=>{const r=solveParticles([p(0,0),p(0,0)],[{a:0,b:1,length:1}],{gravity:[0,0,0]});assert.ok(r.maxError<1e-8);assert.equal(r.degenerate,1)});
test("floor prevents penetration",()=>{const r=solveParticles([{...p(0,.1),radius:.2}],[],{floor:0,dt:.1});assert.equal(r.particles[0].position[1],.2)});
test("compliance permits controlled deformation",()=>{const rigid=solveParticles([p(0,2,0),p(3,2)],[{a:0,b:1,length:1}],{gravity:[0,0,0]}),soft=solveParticles([p(0,2,0),p(3,2)],[{a:0,b:1,length:1,compliance:.1}],{gravity:[0,0,0]});assert.ok(soft.maxError>rigid.maxError)});
test("broadphase exact parity with brute force",()=>{const boxes=Array.from({length:200},(_,i)=>{const min=[Math.sin(i)*20,Math.cos(i*3)*20,Math.sin(i*7)*20];return {id:String(i).padStart(3,"0"),min,max:min.map(x=>x+3)}});const expected=[];for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(a.min.every((x,k)=>x<=b.max[k]&&b.min[k]<=a.max[k]))expected.push([a.id,b.id].join(":"))}const r=sweepPairs(boxes);assert.deepEqual(r.pairs.map(p=>p.join(":")).sort(),expected.sort());assert.ok(r.checks<19900)});
test("swept bounds and budget",()=>{const b={id:"a",min:[0,0,0],max:[1,1,1]};assert.deepEqual(sweptBounds(b,[-2,3,0]).min,[-2,0,0]);const r=sweepPairs([b,{...b,id:"b"},{...b,id:"c"}],{maxPairs:1});assert.equal(r.status,"budget")});

test("sweep chooses a useful optional axis for long narrow scenes",()=>{
 const boxes=Array.from({length:1000},(_,i)=>({id:String(i),min:[0,i,0],max:[1,i+1,1]}));
 const x=sweepPairs(boxes),y=sweepPairs(boxes,{axis:1}),z=sweepPairs(boxes,{axis:2}),auto=sweepPairs(boxes,{axis:"auto"});
 const canonical=r=>r.pairs.map(p=>JSON.stringify(p)).sort();
 assert.equal(x.checks,499500);assert.equal(auto.checks,999);assert.equal(y.checks,999);
 assert.deepEqual(canonical(x),canonical(auto));assert.deepEqual(canonical(z),canonical(y));
 assert.deepEqual(auto,y);assert.throws(()=>sweepPairs(boxes,{axis:3}));
});
test("default sweep keeps historical order, including partial budget prefixes",()=>{
 const boxes=[{id:"z",min:[0,0,0],max:[2,2,2]},{id:"b",min:[0,0,0],max:[2,2,2]},{id:"a",min:[1,1,1],max:[3,3,3]},{id:"c",min:[2,2,2],max:[3,3,3]}];
 const full=sweepPairs(boxes);
 assert.deepEqual(full.pairs,[["b","z"],["a","b"],["a","z"],["b","c"],["c","z"],["a","c"]]);
 assert.deepEqual(sweepPairs(boxes,{maxChecks:3}),{status:"budget",pairs:full.pairs.slice(0,3),checks:3});
 assert.deepEqual(sweepPairs(boxes,{axis:0}),full);
});
