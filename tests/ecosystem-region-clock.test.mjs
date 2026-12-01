import {test} from "node:test";
import assert from "node:assert/strict";
import {EcologyRegionClock} from "../lib/ecosystem-region-clock.mjs";
import {initialBiomePatch} from "../lib/ecosystem-biome-step.mjs";
const patches=[initialBiomePatch({id:"a",biome:"temperate-forest"}),initialBiomePatch({id:"b",biome:"freshwater-stream"}),initialBiomePatch({id:"c",biome:"temperate-lake"})];
const edges=[{from:"a",to:"b",kind:"runoff",rate:.04},{from:"b",to:"c",kind:"water",rate:.05}];
const clock=()=>new EcologyRegionClock({baseId:"fixture-v1",patches,edges});
test("budget partitions and input ordering cannot change committed ecology",()=>{
 const a=clock(),b=new EcologyRegionClock({baseId:"fixture-v1",patches:[...patches].reverse(),edges:[...edges].reverse()});
 for(let i=0;i<26;i++){const opening=a.snapshot();assert.equal(a.advance({patchBudget:1}).status,"pending");assert.deepEqual(a.snapshot(),opening);assert.equal(a.advance({patchBudget:2,allowExchange:false}).status,"exchange_ready");assert.deepEqual(a.snapshot(),opening);assert.equal(a.advance({patchBudget:0}).status,"committed");assert.equal(b.advance({patchBudget:3}).status,"committed");assert.deepEqual(a.snapshot(),b.snapshot())}
});
test("checkpoint restores last committed state, discards partial work and rejects incompatible identity",()=>{
 const a=clock();a.advance({patchBudget:3});a.advance({patchBudget:1});const checkpoint=a.checkpoint();assert.equal(checkpoint.epoch,1);
 const restored=EcologyRegionClock.restore({checkpoint,baseId:"fixture-v1",edges});assert.equal(restored.pending,0);assert.deepEqual(restored.snapshot(),a.snapshot());
 assert.throws(()=>EcologyRegionClock.restore({checkpoint,baseId:"wrong",edges}));a.advance({patchBudget:2});restored.advance({patchBudget:3});assert.deepEqual(restored.snapshot(),a.snapshot());
 checkpoint.patches[0].stock.nutrients=0;assert.ok(restored.snapshot().patches[0].stock.nutrients>0);
});
