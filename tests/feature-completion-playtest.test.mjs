import test from "node:test";
import assert from "node:assert/strict";
import {runPlaytestCampaign} from "../lib/gameplay-campaign.mjs";
import {minimizeFailure} from "../lib/failure-reduction.mjs";
test("reduction preserves signature and finds irrelevant deletion",()=>{
 const r=minimizeFailure({commands:["noise","arm","noise","break"],expected:"same",run:a=>a.includes("arm")&&a.includes("break")?"same":"different"});
 assert.equal(r.status,"complete");assert.deepEqual(r.commands,["arm","break"]);
});
test("campaign runs actual ActionSession transactions, observes policy boundary and shrinks failure",()=>{
 const adapter={id:"fixture",version:1,validate:()=>({legal:true}),invariant:s=>s.n>=0,apply:(s,c)=>({state:{...s,n:c==="break"&&s.armed?-1:s.n+1,armed:s.armed||c==="arm"},events:[],revealed:false,reversible:true})};
 const scenario={create:()=>({n:0,armed:false,secret:42}),done:s=>s.n===5,commands:()=>["wait","arm","break"],observe:s=>({n:s.n,armed:s.armed})};
 const policies=[{id:"safe",choose:()=>0},{id:"explore",choose:({observation,step})=>{assert.equal(observation.secret,undefined);return step===2?1:step===4?2:0}}];
 const r=runPlaytestCampaign({adapter,scenario,policies,seeds:[1,2,3],maxSteps:10,classify:c=>c,restoreEvery:2});
 assert.equal(r.runs,6);assert.equal(r.counts.complete,3);assert.equal(r.counts.failed,3);assert.equal(r.failures.length,1);assert.equal(r.failures[0].reproducible,true);assert.deepEqual(r.failures[0].reduction.commands,["arm","break"]);assert.ok(r.coverage.wait>0);
});

test("step limits distinguish observed stagnation from a proven softlock",()=>{
 const adapter={id:"wait",version:1,validate:()=>({legal:true}),invariant:()=>true,apply:s=>({state:{...s,tick:s.tick+1},events:[],reversible:true,revealed:false})};
 const scenario={create:()=>({tick:0,goal:0}),done:()=>false,commands:()=>["wait"],observe:s=>({tick:s.tick}),progress:s=>s.goal};
 const r=runPlaytestCampaign({adapter,scenario,policies:[{id:"wait",choose:()=>0}],seeds:[1],maxSteps:12});
 assert.equal(r.counts.limit,1);assert.equal(r.summaries[0].progress.stagnationCandidate,true);assert.equal(r.summaries[0].progress.longestUnchanged,12);
});

test("campaign offsets preserve policy/seed ordering and bounded primary work",()=>{
 const adapter={id:"bounded",version:1,validate:()=>({legal:true}),invariant:s=>s.n>=0,apply:(s,c)=>({state:{n:c==="break"?-1:s.n+1},events:[],revealed:false,reversible:false})};
 const scenario={create:()=>({n:0}),done:s=>s.n>=2,commands:()=>["wait","break"],observe:s=>s};
 const opts={adapter,scenario,policies:[{id:"z-safe",choose:()=>0},{id:"a-fail",choose:()=>1}],seeds:[7,8,9],maxSteps:5,reduceTrials:3};
 const whole=runPlaytestCampaign(opts),first=runPlaytestCampaign({...opts,maxWorkSteps:15}),second=runPlaytestCampaign({...opts,startRun:first.nextRun,maxWorkSteps:15});
 assert.equal(first.status,"budget");assert.equal(first.runs,3);assert.equal(first.workSteps,15);assert.equal(first.nextRun,3);assert.equal(first.failures[0].reproducible,null);
 assert.equal(second.status,"complete");assert.equal(second.nextRun,null);assert.equal(second.workSteps,15);assert.deepEqual([...first.summaries,...second.summaries],whole.summaries);
 assert.equal(runPlaytestCampaign({...opts,maxWorkSteps:4}).runs,0);
 assert.throws(()=>runPlaytestCampaign({...opts,startRun:7}),/offset/);
});
test("failure signature remains bounded for escaped long diagnostics",()=>{
 const adapter={id:"long-error",version:1,validate:()=>({legal:true}),invariant:()=>true,apply:()=>{throw Error(String.fromCharCode(34,92,1).repeat(300))}};
 const scenario={create:()=>0,done:()=>false,commands:()=>["fail"],observe:s=>s};
 const r=runPlaytestCampaign({adapter,scenario,policies:[{id:"p",choose:()=>0}],seeds:[1],maxSteps:5});
 assert.equal(r.failures[0].signature.length,64);assert.equal(r.failures[0].reproducible,true);assert.equal(r.failures[0].reduction.status,"complete");
});

test("progress callback error is attributed after the committed command",async()=>{
 const {runGameplay,reproduceGameplay}=await import("../lib/gameplay-regression.mjs");
 const adapter={id:"progress-failure",version:1,validate:()=>({legal:true}),invariant:()=>true,apply:s=>({state:s+1,events:[],revealed:false,reversible:false})};
 const scenario={create:()=>0,done:()=>false,commands:()=>["wait"],progress:()=>{throw Error("bad progress")}};
 const report=runGameplay(adapter,scenario,{maxSteps:2});
 assert.equal(report.phase,"progress");assert.equal(report.trace.length,1);assert.equal(report.trace[0].status,"committed");
 assert.equal(reproduceGameplay(adapter,scenario,report,{maxSteps:2}).ok,true);
 assert.equal(reproduceGameplay(adapter,scenario,{...report,initialHash:"changed"},{maxSteps:2}).ok,false);
});

test("revision-bound campaign batches combine ranges and reject overlaps",async()=>{
 const {mergePlaytestBatches}=await import("../lib/playtest-batch-report.mjs");
 const adapter={id:"merge-fixture",version:1,validate:()=>({legal:true}),invariant:s=>s>=0,apply:(s,c)=>({state:c==="break"?-1:s+1,events:[],revealed:false,reversible:false})};
 const scenario={create:()=>0,done:s=>s===2,commands:()=>["wait","break"],observe:s=>s};
 const opts={adapter,scenario,policies:[{id:"safe",choose:()=>0},{id:"stress",choose:()=>1}],seeds:[1,2,3],maxSteps:5,campaignRevision:"fixture-v1",classify:c=>c};
 const whole=runPlaytestCampaign(opts),a=runPlaytestCampaign({...opts,maxRuns:4}),b=runPlaytestCampaign({...opts,startRun:4});
 const merged=mergePlaytestBatches([b,a]);assert.equal(merged.status,"complete");assert.deepEqual(merged.counts,whole.counts);assert.deepEqual(merged.coverage,whole.coverage);assert.deepEqual(merged.summaries,whole.summaries);assert.equal(merged.failures[0].count,3);assert.equal(merged.omittedFailures,0);
 assert.deepEqual(mergePlaytestBatches([b]).missing,[{startRun:0,endRun:4}]);
 assert.throws(()=>mergePlaytestBatches([a,a]),/overlap/);
 assert.throws(()=>mergePlaytestBatches([a,{...b,campaignRevision:"wrong"}]),/incompatible/);
 assert.equal(mergePlaytestBatches([a,b],{maxFailures:0}).omittedFailures,3);
 assert.equal(mergePlaytestBatches([a,b],{maxSummaries:1}).status,"budget");
});
