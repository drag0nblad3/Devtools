import test from "node:test";
import assert from "node:assert/strict";
import {runModel,validateModel,sampleRate,compareScenarios} from "../studio/visual-systems/model.mjs";
import {monteCarlo,sweepRates,diagnoseRun,evaluateChecks} from "../studio/visual-systems/experiments.mjs";
const base={version:1,name:"Test",stocks:[{id:"food",name:"Food",initial:5,capacity:10}],flows:[
 {id:"produce",name:"Produce",rate:2,jitter:2,priority:0,inputs:[],outputs:[{stock:"food",units:1}]},
 {id:"eat",name:"Eat",rate:3,priority:1,inputs:[{stock:"food",units:1}],outputs:[]}
]};
test("scheduled changes are opening-state events, sorted by tick and ID, clipped with receipts",()=>{
 const model={...base,events:[{id:"z",tick:1,kind:"stockDelta",target:"food",value:20},{id:"a",tick:1,kind:"stockDelta",target:"food",value:-20},{id:"slow",tick:2,kind:"setRate",target:"produce",value:0}]};
 const result=runModel(model,{ticks:3});
 assert.deepEqual(result.series.map(x=>x.stocks.food),[5,7,4,1]);
 assert.deepEqual(result.receipts[0].events.map(e=>e.applied),[-5,10]);
 assert.equal(result.stockStats[0].eventDelta,5);
 assert.equal(result.stockStats[0].consumed,9);assert.equal(result.stockStats[0].produced,0);
 assert.equal(diagnoseRun(model,result).balance[0].balanced,true);
 assert.equal(runModel(model,{ticks:3,overrides:{produce:10}}).final.food,1);
 assert.throws(()=>validateModel({...base,events:[{id:"x",tick:1,kind:"setRate",target:"food",value:1}]}));
});
test("default remains deterministic, seeded variation bounded and keyed by flow ID",()=>{
 const opts={ticks:40,seed:14,stochastic:true};
 const a=runModel(base,opts);
 assert.deepEqual(a,runModel(base,opts));
 assert.deepEqual(a,runModel({...base,flows:[...base.flows].reverse()},opts));
 assert.notDeepEqual(a.series,runModel(base,{...opts,seed:15}).series);
 assert.deepEqual(runModel(base,{ticks:10}).series,runModel({...base,flows:base.flows.map(f=>({...f,jitter:0}))},{ticks:10}).series);
 for(let t=1;t<100;t++)assert.ok(sampleRate(1,t,"produce",2,2)>=0&&sampleRate(1,t,"produce",2,2)<=4);
 const summary=runModel(base,{...opts,detail:false});
 assert.deepEqual(summary.final,a.final);assert.deepEqual(summary.stockStats,a.stockStats);assert.deepEqual(summary.totals,a.totals);
 assert.deepEqual(summary.receipts,[]);assert.deepEqual(summary.series,[]);
 assert.throws(()=>diagnoseRun(base,summary));
});
test("initial overrides, ledgers and paired experiment deltas",()=>{
 const r=runModel(base,{ticks:3,initial:{food:0}});
 assert.equal(r.series[0].stocks.food,0);
 assert.equal(diagnoseRun(base,r).balance[0].balanced,true);
 assert.ok(diagnoseRun(base,r).bottlenecks.some(x=>x.reason==="input"));
 assert.throws(()=>runModel(base,{initial:{food:11}}));
 const same=compareScenarios(base,{ticks:10,seed:99,stochastic:true,scenarios:[{name:"Same",overrides:{produce:2}}]});
 assert.equal(same.scenarios[0].delta.food,0);
});
test("Monte Carlo is reproducible and reports empirical fractions and quantiles",()=>{
 const opts={ticks:30,runs:40,seed:5};
 const a=monteCarlo(base,opts);assert.deepEqual(a,monteCarlo(base,opts));
 const expected=Array.from({length:40},(_,i)=>runModel(base,{ticks:30,seed:i+5,stochastic:true}));
 assert.equal(a.stocks[0].emptyRunFraction,expected.filter(x=>x.stockStats[0].emptyTicks).length/40);
 assert.equal(a.stocks[0].final.min,Math.min(...expected.map(x=>x.final.food)));
 assert.ok(a.stocks[0].final.p10<=a.stocks[0].final.median&&a.stocks[0].final.median<=a.stocks[0].final.p90);
 assert.throws(()=>monteCarlo(base,{runs:257}));
});
test("rate sweep sorted, fixed seeds, no mutation",()=>{
 const sweep=sweepRates(base,{ticks:5,flow:"produce",stock:"food",values:[4,0,2]});
 assert.deepEqual(sweep.rows.map(r=>r.rate),[0,2,4]);
 for(const r of sweep.rows)assert.equal(r.final,runModel(base,{ticks:5,overrides:{produce:r.rate}}).final.food);
 assert.equal(base.flows[0].rate,2);
 assert.throws(()=>sweepRates(base,{flow:"produce",stock:"food",values:[1,1]}));
});

test("stock-driven productivity uses opening state and saturates safely",()=>{
 const model={version:1,name:"Driven",stocks:[{id:"workers",name:"Workers",initial:4,capacity:100},{id:"food",name:"Food",initial:0,capacity:100}],flows:[
 {id:"hire",name:"Hire",rate:2,priority:10,inputs:[],outputs:[{stock:"workers",units:1}]},
 {id:"produce",name:"Produce",rate:1,priority:0,inputs:[],outputs:[{stock:"food",units:1}],driver:{stock:"workers",per:2,increment:3,cap:8}}
 ]};
 const r=runModel(model,{ticks:2});
 assert.deepEqual(r.series.map(x=>x.stocks.food),[0,7,15]);
 assert.equal(r.receipts[1].flows.find(f=>f.id==="produce").drivenRate,8);
 const f=model.flows[1];assert.throws(()=>validateModel({...model,flows:[{...f,driver:{...f.driver,per:0}}]}));
 const extreme={...model,stocks:[{id:"workers",name:"Workers",initial:1000000000,capacity:1000000000},{id:"food",name:"Food",initial:0,capacity:1000000000}],flows:[{...f,driver:{stock:"workers",per:1,increment:1000000000,cap:1000000000}}]};
 assert.equal(runModel(extreme,{ticks:1}).final.food,1000000000);
});

test("declarative checks evaluate detailed or summary runs identically",()=>{
 const model={...base,checks:[{id:"reserve",target:"food",metric:"min",op:"gte",value:2},{id:"output",target:"produce",metric:"executed",op:"eq",value:6},{id:"bad",target:"eat",metric:"executed",op:"gte",value:100}]};
 const a=evaluateChecks(model,runModel(model,{ticks:3})),b=evaluateChecks(model,runModel(model,{ticks:3,detail:false}));
 assert.deepEqual(a,b);assert.equal(a.passedCount,2);assert.equal(a.failedCount,1);assert.equal(a.passed,false);
 assert.throws(()=>validateModel({...model,checks:[{...model.checks[0],target:"eat"}]}));
});

test("trial and sweep acceptance results are derived from individual runs",()=>{
 const model={...base,checks:[{id:"reserve",target:"food",metric:"final",op:"gte",value:3}]};
 const r=monteCarlo(model,{ticks:10,runs:25,seed:1});
 const passes=Array.from({length:25},(_,i)=>evaluateChecks(model,runModel(model,{ticks:10,seed:1+i,stochastic:true})).passed).filter(Boolean).length;
 assert.equal(r.allChecksPassFraction,passes/25);assert.equal(r.checks[0].passFraction,passes/25);
 const sweep=sweepRates(model,{ticks:10,flow:"produce",stock:"food",values:[0,5]});
 assert.deepEqual(sweep.rows.map(r=>r.checksPassed),[false,true]);
});
