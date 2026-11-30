import test from "node:test";import assert from "node:assert/strict";
import {populationStep} from "../lib/population-process.mjs";import {Random} from "../lib/simulation.mjs";
test("simultaneous population transitions preserve counts and enforce capacity",()=>{
 const groups=[{id:"a",count:10,capacity:15,births:4},{id:"b",count:4,capacity:6,births:2}],transitions=[{id:"ab",from:"a",to:"b",probability:1},{id:"death",from:"b",to:null,probability:.5}];
 for(let seed=0;seed<30;seed++){
  const r=populationStep({groups,transitions},new Random(seed));assert.equal(r.status,"complete");
  assert.equal(r.groups.reduce((n,g)=>n+g.count,0),r.before+r.births-r.deaths);assert.ok(r.groups.every(g=>g.count<=g.capacity));
  assert.deepEqual(r,populationStep({groups:[...groups].reverse(),transitions:[...transitions].reverse()},new Random(seed)))
 }
 const rng=new Random(3),before=rng.state;assert.equal(populationStep({groups,transitions,maxUnits:1},rng).status,"budget");assert.equal(rng.state,before)
});
test("no within-step cascade and no inferred reproduction",()=>{
 const groups=[{id:"a",count:5,capacity:5},{id:"b",count:0,capacity:5},{id:"c",count:0,capacity:5}],transitions=[{id:"ab",from:"a",to:"b",probability:1},{id:"bc",from:"b",to:"c",probability:1}];
 const r=populationStep({groups,transitions},new Random(1));assert.deepEqual(r.groups.map(g=>g.count),[0,5,0]);assert.equal(r.births,0);
 assert.throws(()=>populationStep({groups,transitions:[...transitions,{id:"d",from:"a",to:null,probability:1}]},new Random(1)))
});
