import {test} from "node:test";
import assert from "node:assert/strict";
import {ambientLoop} from "../lib/ambient.mjs";
import {pcm16Wav} from "../lib/wav.mjs";
for(const kind of ["wind","water","machine"])test(kind+" periodic finite waveform",()=>{const a=ambientLoop({kind,duration:2,seed:11});assert.equal(a.samples.length,48000);assert.ok(a.samples.every(Number.isFinite));assert.ok(a.peak<=.650001&&a.rms>0);assert.ok(a.periodicEndpointError<1e-9);assert.ok(a.seamDelta<=a.maxAdjacentDelta+1e-6);assert.ok(Math.abs(a.samples.reduce((s,v)=>s+v,0)/a.samples.length)<1e-7);assert.equal(pcm16Wav(a.samples,a.sampleRate).length,44+96000)});
test("seeded variation",()=>{const a=ambientLoop({duration:1,seed:4}),b=ambientLoop({duration:1,seed:4}),c=ambientLoop({duration:1,seed:5});assert.deepEqual(a.samples,b.samples);assert.notDeepEqual(a.samples,c.samples)});
test("reject invalid settings",()=>{assert.throws(()=>ambientLoop({duration:0}));assert.throws(()=>ambientLoop({kind:"unknown"}))});
