import test from "node:test";
import assert from "node:assert/strict";
import {benchmarkCase} from "../lib/benchmark-suite.mjs";
import {compareReports} from "../lib/regression.mjs";
import {benchmarkNames,benchmarkSpec} from "../examples/benchmark-cases.mjs";
const spec={case:"x",workload:"fixture",engine:"node",configuration:"v1",run:()=>({hash:"a".repeat(64),metrics:{work:4}})};
test("warmups excluded and repeated samples produce compatible reports",()=>{
 let i=0;const times=[0,100,100,101,101,104,104,106];
 const report=benchmarkCase(spec,{hardware:"test",warmup:1,repeats:3,clock:()=>times[i++]});
 assert.deepEqual(report.samples_ms,[1,3,2]);assert.equal(report.metrics["time.median_ms"],2);assert.equal(report.metrics["time.p95_ms"],3);assert.equal(report.metrics.work,4);assert.equal(i,8);
 assert.ok(compareReports(report,report,[{metric:"work",direction:"equal"},{metric:"time.p95_ms",kind:"timing",direction:"lower"}]).ok);
});
test("mismatched deterministic results fail rather than averaging them",()=>{
 let n=0;assert.throws(()=>benchmarkCase({...spec,run:()=>({hash:"a".repeat(64),metrics:{work:n++}})},{hardware:"test",warmup:0,repeats:2}),/mismatch/);
 assert.throws(()=>benchmarkCase({...spec,run:()=>({hash:"bad",metrics:{work:1}})},{hardware:"test"}));
 assert.throws(()=>benchmarkCase(spec,{hardware:"test",repeats:101}));
});
test("built-in fixtures are explicit and scheduler report has verified counts",()=>{
 assert.deepEqual(benchmarkNames(),["scheduler","local-exchange","local-field"]);
 const r=benchmarkCase(benchmarkSpec("scheduler"),{hardware:"test",warmup:0,repeats:2});
 assert.equal(r.metrics.activations,10000);assert.equal(r.metrics.late,0);assert.equal(r.metrics.naiveChecks,100000);
 assert.equal(r.samples_ms.length,2);assert.throws(()=>benchmarkSpec("unknown"));
});
