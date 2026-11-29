import test from "node:test";
import assert from "node:assert/strict";
import {solveContacts} from "../lib/local-contacts.mjs";
const sphere=(id,x,invMass=1)=>({id,position:[x,0,0],radius:1,invMass});
test("equal spheres separate symmetrically without mutating input",()=>{
 const p=[sphere("a",0),sphere("b",1)];const r=solveContacts(p,{relaxation:1});
 assert.equal(r.status,"clear");assert.deepEqual(r.bodies.map(b=>b.position[0]),[-.5,1.5]);assert.equal(p[0].position[0],0);
});
test("static and coincident contacts behave deterministically",()=>{
 const p=[sphere("b",0),sphere("a",0,0)];const r=solveContacts(p,{relaxation:1});
 assert.deepEqual(r.bodies.map(b=>b.position[0]),[0,2]);
 assert.deepEqual(r,solveContacts(p.slice().reverse(),{relaxation:1}));
 assert.equal(solveContacts([sphere("a",0,0),sphere("b",0,0)]).status,"immovable");
});
test("dense clusters improve and report residual rather than claim exact convergence",()=>{
 const p=Array.from({length:12},(_,i)=>sphere(String(i),i*.7));
 const r=solveContacts(p,{iterations:50});
 assert.ok(r.maxOverlap<1.3);assert.ok(r.iterations<=50);assert.ok(r.bodies.every(b=>b.position.every(Number.isFinite)));
});
test("contact budget never claims clear from incomplete pair scan",()=>{
 const p=Array.from({length:10},(_,i)=>sphere(String(i),0));
 const r=solveContacts(p,{maxChecks:1});assert.equal(r.status,"budget");assert.equal(r.maxOverlap,null);
 assert.deepEqual(r.bodies.map(b=>b.position),p.map(b=>b.position));
});
test("broadphase sparse workload avoids all-pairs check",()=>{
 const p=Array.from({length:300},(_,i)=>sphere(String(i),i*4));const r=solveContacts(p);
 assert.equal(r.status,"clear");assert.equal(r.checks,0);
});
