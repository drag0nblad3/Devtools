import test from "node:test";
import assert from "node:assert/strict";
import {runLoadCrowd} from "../examples/locomotion-performance.mjs";
import {solveContactWrench} from "../lib/contact-wrench-support.mjs";
test("warm receipts cut work without relaxing residual or force constraints",()=>{
 const cold=runLoadCrowd({characters:16,frames:30,warm:false}),warm=runLoadCrowd({characters:16,frames:30,warm:true});
 assert.equal(cold.solves,warm.solves);assert.ok(warm.checks<cold.checks*.6,JSON.stringify({cold,warm}));assert.ok(warm.peakError<=.025&&warm.peakTorqueError<=.025);
 const contacts=[{id:"a",position:[0,0,0],maxForce:2,directions:[[0,1,0]]}];
 const r=solveContactWrench({center:[0,0,0],contacts,force:[0,10,0],warmStart:[{id:"a",coefficients:[10]}],maxIterations:5});
 assert.notEqual(r.status,"complete");assert.ok(r.contacts[0].coefficients[0]<=2);
 const exact=solveContactWrench({center:[0,0,0],contacts,force:[0,2,0],warmStart:[{id:"a",coefficients:[2]}],maxChecks:0});
 assert.equal(exact.status,"complete");assert.equal(exact.checks,0);
 const changed=solveContactWrench({center:[0,0,0],contacts:[{...contacts[0],directions:[[1,0,0]]}],force:[0,2,0],warmStart:[{id:"a",coefficients:[2]}],maxChecks:0});assert.equal(changed.status,"budget");
});
