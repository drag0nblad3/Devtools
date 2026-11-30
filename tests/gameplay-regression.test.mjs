import test from "node:test";
import assert from "node:assert/strict";
import {runGameplay,reproduceGameplay} from "../lib/gameplay-regression.mjs";
const adapter={id:"generic-fixture",version:1,invariant:s=>Number.isSafeInteger(s.remaining)&&s.remaining>=0,validate:(s,c)=>({legal:c.kind==="consume"&&s.remaining>0}),apply:(s,c,r)=>({state:{remaining:Math.max(0,s.remaining-1-r.int(3))},revealed:true,reversible:false,events:[{kind:c.kind}]})};
const scenario={create:()=>({remaining:100}),done:s=>s.remaining===0,commands:()=>[{kind:"consume"},{kind:"consume",style:"alternate"}]};
test("seeded gameplay with frequent restores has the same trace as uninterrupted play",()=>{
 const a=runGameplay(adapter,scenario,{seed:75}),b=runGameplay(adapter,scenario,{seed:75,restoreEvery:3});
 assert.equal(a.status,"complete");assert.ok(b.restores>0);assert.deepEqual(a.trace,b.trace);assert.equal(a.hash,b.hash);
 assert.equal(reproduceGameplay(adapter,scenario,b,{restoreEvery:3}).ok,true);
});
test("scripted illegal command must not alter state; generator violation is reproducible",()=>{
 const a=runGameplay(adapter,scenario,{script:[{kind:"bad"},{kind:"consume"}],restoreEvery:1});
 assert.equal(a.status,"script_end");assert.equal(a.trace[0].status,"illegal");assert.equal(a.trace[0].hash,a.initialHash);
 const bad={...scenario,commands:()=>[{kind:"bad"}]},r=runGameplay(adapter,bad);
 assert.equal(r.status,"failed");assert.equal(r.phase,"commit");assert.equal(reproduceGameplay(adapter,bad,r).ok,true);
});
test("changed rules identify first divergence",()=>{
 const a=runGameplay(adapter,scenario,{seed:8}),changed={...adapter,apply:(s,c,r)=>({...adapter.apply(s,c,r),events:[{kind:"different"}]})};
 const b=reproduceGameplay(changed,scenario,a);assert.equal(b.ok,false);assert.equal(b.firstDivergenceStep,1);
});
