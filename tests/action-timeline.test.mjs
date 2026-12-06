import test from "node:test";
import assert from "node:assert/strict";
import {ActionTimeline,inspectActionRecording} from "../lib/action-timeline.mjs";
const adapter={id:"timeline-fixture",version:1,validate:(_s,c)=>({legal:c!=="illegal"}),invariant:s=>Number.isSafeInteger(s.total),apply:(s,c,rng)=>({state:{total:s.total+c+rng.int(5)},events:[c],revealed:true,reversible:false})};
test("seek uses retained checkpoint; stochastic branch is isolated from original",()=>{
 const t=new ActionTimeline(adapter,{total:0},{seed:17,checkpointEvery:4,maxSnapshots:3});
 for(let i=0;i<20;i++)assert.equal(t.append(i).status,"committed");
 const at=t.inspect(18);assert.equal(at.status,"complete");assert.equal(at.replayed,2);
 const recording=t.recording(),full=inspectActionRecording(adapter,recording,{step:18});assert.deepEqual(full.state,at.state);assert.deepEqual(full.checkpoint,at.checkpoint);
 const f=t.fork(18);assert.equal(f.status,"complete");assert.equal(f.timeline.append(99).status,"committed");assert.equal(t.length,20);assert.deepEqual(t.recording(),recording);
 assert.equal(f.timeline.recording().origin.step,18);
 assert.equal(t.append("illegal").status,"illegal");assert.deepEqual(t.inspect(21).state,t.inspect(20).state);
});
test("replay rejects changed rules and bounded records",()=>{
 const t=new ActionTimeline(adapter,{total:0},{maxCommands:2});t.append(1);t.append(2);assert.equal(t.append(3).status,"capacity");
 const changed={...adapter,apply:(s,c,rng)=>({...adapter.apply(s,c,rng),state:{total:999}})};
 assert.equal(inspectActionRecording(changed,t.recording()).status,"diverged");
 const packet=t.recording();packet.rows[0].hash="bad";assert.equal(inspectActionRecording(adapter,packet).step,1);
});
