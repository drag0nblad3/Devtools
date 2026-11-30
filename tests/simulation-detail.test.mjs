import test from "node:test";
import assert from "node:assert/strict";
import {SimulationDetail} from "../lib/simulation-detail.mjs";
const tiers=[{id:"near",enter:10,exit:14,interval:1},{id:"medium",enter:25,exit:30,interval:4},{id:"far",interval:12}];
const obs=[[0,0,0]];
test("detail hysteresis, critical override and promotion wake",()=>{
 const s=new SimulationDetail(tiers);
 assert.equal(s.update("a",[40,0,0],obs,0).tier,"far");
 const p=s.update("a",[24,0,0],obs,1);assert.equal(p.tier,"medium");assert.equal(p.run,true);
 assert.equal(s.update("a",[27,0,0],obs,2).tier,"medium");
 assert.equal(s.update("a",[9,0,0],obs,3).tier,"near");
 assert.equal(s.update("a",[12,0,0],obs,4).tier,"near");
 assert.equal(s.update("a",[15,0,0],obs,5).tier,"medium");
 assert.equal(s.update("a",[100,0,0],obs,6,{critical:true}).tier,"near");
 assert.equal(s.update("a",[100,0,0],obs,6,{critical:true}).run,false);
});
test("staggered cadence reduces optional work exactly over a full period",()=>{
 const s=new SimulationDetail(tiers),counts=Array(120).fill(0),perTick=[];
 for(let t=0;t<12;t++){let n=0;for(let i=0;i<120;i++)if(s.update(String(i),[100,0,0],obs,t).run){counts[i]++;n++}perTick.push(n)}
 assert.ok(counts.every(n=>n===1));assert.equal(perTick.reduce((a,b)=>a+b),120);assert.ok(Math.max(...perTick)<30);
});
test("multiple observers, capacity and monotonic time",()=>{
 const s=new SimulationDetail(tiers,{capacity:1});
 assert.equal(s.update("a",[100,0,0],[[0,0,0],[101,0,0]],1).tier,"near");
 assert.equal(s.update("b",[0,0,0],obs,1).status,"capacity");
 assert.ok(s.remove("a"));assert.equal(s.update("b",[0,0,0],[],2).tier,"far");
 assert.throws(()=>s.update("b",[0,0,0],obs,1));
});
