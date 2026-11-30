import {test} from "node:test";
import assert from "node:assert/strict";
import {dispatchUtility} from "../lib/utility-network.mjs";
import {trackUtilityOutages} from "../lib/utility-outages.mjs";
import {evaluateInvestmentScenarios} from "../lib/investment-scenarios.mjs";
import {planOccupations} from "../lib/occupational-choice.mjs";
import {advanceApprenticeships} from "../lib/apprenticeship-contracts.mjs";
import {LocalObservationIndex} from "../lib/local-observation-index.mjs";
import {RevisionedEntities} from "../lib/revisioned-entities.mjs";
import {settleProjectFinance} from "../lib/public-project-finance.mjs";
import {settleUtilityBills} from "../lib/utility-billing.mjs";
import {updateEnterprisePerformance} from "../lib/enterprise-performance.mjs";
import {reserveLaborMobility} from "../lib/labor-mobility.mjs";
import {ActorAgenda} from "../lib/actor-agenda.mjs";
test("multi-hop utility prioritizes essential loads and shares bottleneck capacity",()=>{
 const nodes=["plant","hub","a","b"],links=[{id:"main",from:"plant",to:"hub",capacity:7,directed:true},{id:"a",from:"hub",to:"a",capacity:6},{id:"b",from:"hub",to:"b",capacity:6}];
 const r=dispatchUtility({nodes,links,sources:[{id:"gen",node:"plant",capacity:10}],loads:[{id:"clinic",node:"a",demand:5,priority:2},{id:"factory",node:"b",demand:6,priority:1}]});
 assert.deepEqual(r.loads.map(x=>[x.id,x.served]),[["clinic",5],["factory",2]]);assert.equal(r.links[0].used,7);assert.equal(r.sources[0].remaining,3);assert.deepEqual(r.receipts[0].path,["main","a"]);
 const reverse=dispatchUtility({nodes,links,sources:[{id:"x",node:"hub",capacity:3}],loads:[{id:"x",node:"plant",demand:3}]});assert.equal(reverse.loads[0].served,0);
 assert.equal(dispatchUtility({nodes,links,sources:[{id:"gen",node:"plant",capacity:10}],loads:[{id:"a",node:"a",demand:3}],maxChecks:0}).status,"budget");
});
test("two-way link capacity is shared, never independently available in both directions",()=>{
 const r=dispatchUtility({nodes:["a","b"],links:[{id:"ab",from:"a",to:"b",capacity:3}],sources:[{id:"a",node:"a",capacity:4},{id:"b",node:"b",capacity:1}],loads:[{id:"b",node:"b",demand:4,priority:2},{id:"a",node:"a",demand:4}]});
 assert.equal(r.links[0].used,3);assert.equal(r.loads.reduce((s,x)=>s+x.served,0),5);
});
test("outage thresholds require consecutive observations and report recovery",()=>{
 const step=(records,tick,served)=>trackUtilityOutages({records,observations:[{id:"a",served,demand:10}],tick});
 let r=step([],1,0);assert.equal(r.events.length,0);r=step(r.records,3,0);assert.equal(r.events.length,0);r=step(r.records,4,0);assert.equal(r.events[0].kind,"outage");r=step(r.records,5,10);r=step(r.records,6,10);assert.deepEqual(r.events,[{id:"a",kind:"restored",tick:6,duration:2}]);
});
test("investment scenarios distinguish expected return from cash solvency",()=>{
 const r=evaluateInvestmentScenarios({cash:20,reserve:5,projects:[{id:"high",capital:15,scenarios:[{id:"risk",weight:1,flows:[-4,100]}]},{id:"safe",capital:10,scenarios:[{id:"a",weight:1,flows:[4,9]},{id:"b",weight:3,flows:[6,10]}]}]});
 assert.equal(r.ranked[0].id,"safe");assert.equal(r.ranked[0].expected,5.25);assert.equal(r.ranked[1].liquid,false);assert.equal(r.ranked[1].shortfall,4);
});
test("occupations respect local knowledge, household reserves and voluntary choice",()=>{
 const r=planOccupations({people:[{id:"p",occupation:"farm",cash:10,reserve:5,hours:5,income:2,inertia:1}],options:[{id:"hidden",person:"p",occupation:"mine",expectedIncome:100,trainingCash:0,trainingHours:0,preference:0,known:false,willing:true},{id:"costly",person:"p",occupation:"smith",expectedIncome:20,trainingCash:6,trainingHours:1,preference:0,known:true,willing:true},{id:"yes",person:"p",occupation:"mill",expectedIncome:10,trainingCash:3,trainingHours:4,preference:0,known:true,willing:true}]});assert.deepEqual(r.proposals.map(x=>x.id),["yes"]);
});
test("apprenticeship persists partial training and consumes finite materials/time",()=>{
 const programs=[{id:"p",skill:"smith",units:3,hours:2,teacher:1,materials:[{id:"ore",quantity:1}]}];
 const a=advanceApprenticeships({people:[{id:"a",hours:4,skills:[]}],programs,inventory:[{id:"ore",quantity:3}],teacherHours:2,actions:[{id:"enroll",kind:"enroll",contract:"c",person:"a",program:"p",consents:true},{id:"study",kind:"study",contract:"c",units:3}]});
 assert.equal(a.contracts[0].progress,2);assert.equal(a.inventory[0].quantity,1);assert.equal(a.people[0].hours,0);assert.equal(a.graduated.length,0);
 const b=advanceApprenticeships({people:a.people.map(p=>({...p,hours:2})),contracts:a.contracts,programs,inventory:a.inventory,teacherHours:1,actions:[{id:"study2",kind:"study",contract:"c",units:1}]});
 assert.equal(b.contracts[0].state,"graduated");assert.deepEqual(b.people[0].skills,["smith"]);assert.equal(b.inventory[0].quantity,0);
});
test("local observations wake only subscribed agents and suppress stale revisions",()=>{
 const a=new LocalObservationIndex(10);a.subscribe("x","price");a.subscribe("y","weather");a.subscribe("z","price");a.subscribe("x","weather");
 assert.deepEqual(a.publish("price",1),["x","z"]);assert.deepEqual(a.publish("price",1),[]);const b=LocalObservationIndex.restore(a.snapshot());assert.equal(b.removeAgent("x"),2);assert.deepEqual(b.publish("weather",2),["y"]);assert.deepEqual(b.publish("price",2),["z"]);
});
test("revisioned entity commits are atomic and old revisions cannot overwrite recreated rows",()=>{
 const a=new RevisionedEntities(3);const initial=a.commit([{id:"x",kind:"put",expected:null,value:{cash:5}},{id:"y",kind:"put",expected:null,value:{cash:0}}]);assert.equal(initial.status,"committed");const x=a.read("x");x.value.cash=99;assert.equal(a.read("x").value.cash,5);
 assert.equal(a.commit([{id:"x",kind:"put",expected:1,value:{cash:3}},{id:"y",kind:"put",expected:2,value:{cash:2}}]).status,"conflict");assert.equal(a.read("x").value.cash,5);
 a.commit([{id:"x",kind:"delete",expected:1}]);a.commit([{id:"x",kind:"put",expected:null,value:{cash:6}}]);const b=RevisionedEntities.restore(a.snapshot());assert.equal(b.commit([{id:"x",kind:"put",expected:1,value:{cash:0}}]).status,"conflict");assert.equal(b.read("x").value.cash,6);
});
test("public project finance holds funds and refunds only unspent escrow",()=>{
 const a=settleProjectFinance({accounts:[{id:"town",cash:30,reserve:10},{id:"builder",cash:0}],actions:[{id:"fund",kind:"fund",project:"p",sponsor:"town",budget:20,approved:true}]});assert.equal(a.accounts[0].cash,10);assert.equal(a.projects[0].escrow,20);
 const b=settleProjectFinance({accounts:a.accounts,projects:a.projects,actions:[{id:"pay",kind:"pay",project:"p",payee:"builder",amount:12,approved:true},{id:"close",kind:"close",project:"p",approved:true},{id:"again",kind:"close",project:"p",approved:true}]});
 assert.deepEqual(b.accounts.map(x=>x.cash),[18,12]);assert.equal(b.projects[0].refunded,8);assert.equal(b.receipts[2].status,"closed");
});
test("utility bills settle only actual affordable transfers",()=>{
 const r=settleUtilityBills({accounts:[{id:"h",cash:9,reserve:3},{id:"utility",cash:0}],tariffs:[{id:"p",provider:"utility",price:2}],deliveries:[{id:"d",consumer:"h",tariff:"p",quantity:5}]});
 assert.equal(r.receipts[0].billed,10);assert.equal(r.receipts[0].paid,6);assert.equal(r.receipts[0].arrears,4);assert.deepEqual(r.accounts.map(x=>x.cash),[3,6]);
});
test("performance estimates update from observed operating results",()=>{
 const a=updateEnterprisePerformance({tick:1,observations:[{id:"f",revenue:10,expense:4,unfilled:2,utilization:.5}]});
 const b=updateEnterprisePerformance({records:a.records,tick:2,weight:.5,observations:[{id:"f",revenue:20,expense:8,unfilled:0,utilization:1}]});
 assert.equal(b.estimates[0].margin,9);assert.equal(b.estimates[0].unfilled,1);assert.equal(b.estimates[0].utilization,.75);
});
test("labor relocation reserves both jobs and housing, no capacity reuse",()=>{
 const r=reserveLaborMobility({households:[{id:"a",at:"x",people:3,workers:2,cash:8},{id:"b",at:"x",people:2,workers:1,cash:5}],destinations:[{id:"y",housing:4,jobs:2}],offers:[{id:"a",household:"a",to:"y",cost:3,benefit:5,known:true,consents:true},{id:"b",household:"b",to:"y",cost:1,benefit:3,known:true,consents:true}]});assert.deepEqual(r.reservations.map(x=>x.id),["a"]);assert.equal(r.destinations[0].housing,1);assert.equal(r.destinations[0].jobs,0);
});
test("local subscriptions, sparse agenda and revisioned state target only affected actors",()=>{
 const store=new RevisionedEntities(100),index=new LocalObservationIndex(100),agenda=new ActorAgenda(100);
 for(let i=0;i<100;i++){const id="a"+i;store.commit([{id,expected:null,kind:"put",value:{decisions:0}}]);index.subscribe(id,"district"+i%10);agenda.schedule(id,100)}
 for(const id of index.publish("district3",1))agenda.invalidate(id);
 const ready=agenda.drain(0,100).ready;assert.equal(ready.length,10);for(const {actor} of ready){const row=store.read(actor);store.commit([{id:actor,expected:row.revision,kind:"put",value:{decisions:row.value.decisions+1}}]);agenda.schedule(actor,100)}
 assert.equal(store.snapshot().rows.filter(r=>r.value.decisions===1).length,10);assert.equal(agenda.drain(100,100).ready.length,100);
});
