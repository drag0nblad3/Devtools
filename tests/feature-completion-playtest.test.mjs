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
