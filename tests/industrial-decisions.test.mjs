import {test} from "node:test";
import assert from "node:assert/strict";
import {evaluateThroughput} from "../lib/industrial-throughput.mjs";
import {rankIndustrialInvestments} from "../lib/industrial-counterfactual.mjs";
import {dispatchGenerators} from "../lib/fuel-conversion.mjs";
import {balanceEnergyStorage} from "../lib/energy-storage.mjs";
import {negotiatePurchases} from "../lib/purchase-negotiation.mjs";
import {settleCarrierFees} from "../lib/carrier-settlement.mjs";
import {allocateHouseholdTime} from "../lib/household-time-budget.mjs";
import {ActorAgenda} from "../lib/actor-agenda.mjs";
import {estimateFleetThroughput} from "../lib/fleet-throughput.mjs";
import {summarizeHouseholdWealth} from "../lib/household-wealth.mjs";
import {gateServiceWork} from "../lib/service-work-gating.mjs";
import {advanceDeliveryContracts} from "../lib/delivery-contracts.mjs";
const sources=[{id:"ore",quantity:24}];
const stages=[{id:"forge",output:"tools",quantity:2,capacity:3,demand:10,inputs:[{id:"metal",quantity:3}]},{id:"smelt",output:"metal",quantity:3,capacity:6,demand:10,inputs:[{id:"ore",quantity:4}]}];
test("throughput resolves upstream stages and reports binding constraints",()=>{
 const r=evaluateThroughput({sources,stages});assert.deepEqual(r.stages.map(s=>[s.id,s.batches]),[["smelt",6],["forge",3]]);assert.equal(r.stock.find(g=>g.id==="tools").quantity,6);assert.ok(r.stages[1].limits.includes("capacity"));
 assert.equal(evaluateThroughput({sources,stages:[{...stages[0],inputs:[{id:"tools",quantity:1}]}]}).status,"cycle");
 assert.equal(evaluateThroughput({sources,stages,maxChecks:1}).status,"budget");
});
test("capacity investment ranks final output rather than intermediate utilization",()=>{
 const projects=[{id:"mine",kind:"source",target:"ore",gain:24,cost:4},{id:"smelter",kind:"stage",target:"smelt",gain:4,cost:4},{id:"forge",kind:"stage",target:"forge",gain:3,cost:6}];
 const r=rankIndustrialInvestments({sources,stages,target:"tools",projects});assert.equal(r.baseline,6);assert.equal(r.ranked[0].id,"forge");assert.equal(r.ranked[0].gain,6);assert.equal(r.ranked[1].gain,0);
});
test("fuel dispatch respects fuel supply and integer generation batches",()=>{
 const r=dispatchGenerators({inventory:[{id:"fuel",quantity:5}],generators:[{id:"a",fuel:"fuel",fuelPerBatch:2,energyPerBatch:5,capacity:3}],demand:12});assert.equal(r.energy,10);assert.equal(r.unmet,2);assert.equal(r.inventory[0].quantity,1);
});
test("battery charge and discharge conserve energy including rounding losses",()=>{
 const s={id:"b",capacity:10,energy:0,chargeLimit:20,dischargeLimit:20,chargeBps:8000,dischargeBps:7500};
 const a=balanceEnergyStorage({stores:[s],supply:15,demand:3});assert.equal(a.served+a.excess+a.loss+a.stores[0].energy,15);assert.equal(a.stores[0].energy,9);
 const b=balanceEnergyStorage({stores:a.stores,supply:0,demand:10});assert.equal(b.served+b.loss+b.stores[0].energy,9);assert.equal(b.served,6);assert.equal(b.unmet,4);
});
test("negotiation enforces counterparty and revision, never duplicate acceptance",()=>{
 const a=negotiatePurchases({tick:0,actions:[{id:"o",kind:"offer",negotiation:"n",actor:"b",buyer:"b",seller:"s",good:"ore",quantity:5,price:2,expires:5}]});
 const b=negotiatePurchases({tick:1,negotiations:a.negotiations,actions:[{id:"c",kind:"counter",negotiation:"n",actor:"s",expectedRevision:0,quantity:4,price:3,expires:5},{id:"stale",kind:"accept",negotiation:"n",actor:"b",expectedRevision:0},{id:"yes",kind:"accept",negotiation:"n",actor:"b",expectedRevision:1},{id:"again",kind:"accept",negotiation:"n",actor:"b",expectedRevision:2}]});
 assert.deepEqual(b.receipts.map(x=>x.status),["countered","stale","accepted","already_accepted"]);assert.equal(b.accepted.length,1);assert.equal(b.accepted[0].quantity,4);
});
test("carrier escrow pays or refunds exactly once",()=>{
 const a=settleCarrierFees({accounts:[{id:"b",cash:10,reserve:2},{id:"c",cash:0}],actions:[{id:"h",kind:"hold",fee:"f",payer:"b",carrier:"c",amount:6,approved:true}]});assert.equal(a.accounts[0].cash+a.fees[0].escrow,10);
 const b=settleCarrierFees({accounts:a.accounts,fees:a.fees,actions:[{id:"p",kind:"pay",fee:"f",approved:true},{id:"r",kind:"refund",fee:"f",approved:true}]});assert.deepEqual(b.accounts.map(x=>x.cash),[4,6]);assert.equal(b.receipts[1].status,"closed");
});
test("household time respects skill and atomic allocation",()=>{
 const r=allocateHouseholdTime({people:[{id:"a",household:"h",hours:3,skills:[]},{id:"b",household:"h",hours:4,skills:["trade"]}],tasks:[{id:"care",household:"h",hours:3,skills:[],priority:3,atomic:true},{id:"job",household:"h",hours:5,skills:["trade"],priority:2,atomic:true},{id:"work",household:"h",hours:2,skills:["trade"],priority:1,atomic:true}]});assert.deepEqual(r.receipts.map(x=>x.allocated),[3,0,2]);assert.equal(r.people[1].hours,2);
});
test("actor agenda keeps a single wake per actor, supports checkpoint and early invalidation",()=>{
 const a=new ActorAgenda(3);assert.equal(a.schedule("a",10),true);a.schedule("b",5);a.schedule("a",8);a.schedule("c",20);assert.equal(a.schedule("d",1),false);
 assert.deepEqual(a.drain(5).ready.map(x=>x.actor),["b"]);a.invalidate("c",10);const b=ActorAgenda.restore(a.checkpoint());assert.deepEqual(b.drain(5).ready.map(x=>x.actor),["c"]);assert.equal(b.peek(),8);assert.equal(b.cancel("a"),true);assert.equal(b.peek(),null);
});
test("fleet throughput includes empty return and limits route or demand",()=>{
 const r=estimateFleetThroughput({lanes:[{id:"a",vehicles:2,load:6,outbound:2,returnTicks:2,dispatchLimit:10,demand:100}],horizon:12});assert.equal(r[0].served,36);assert.deepEqual(r[0].limits,["fleet"]);
});
test("wealth bands include indebted households and median",()=>{
 const r=summarizeHouseholdWealth({households:[{id:"a",people:2,cash:3,property:0,debt:5},{id:"b",people:1,cash:8,property:2,debt:0},{id:"c",people:3,cash:2,property:20,debt:0}],bands:[{id:"debt",upTo:-1},{id:"small",upTo:10},{id:"large",upTo:null}]});assert.equal(r.net,30);assert.equal(r.median,10);assert.deepEqual(r.bands.map(b=>b.people),[2,1,3]);
});
test("shared services limit actual competing work batches",()=>{
 const r=gateServiceWork({resources:[{id:"power",quantity:10},{id:"labor",quantity:10}],orders:[{id:"clinic",batches:2,requires:[{id:"power",quantity:3},{id:"labor",quantity:1}],priority:2},{id:"forge",batches:4,requires:[{id:"power",quantity:2},{id:"labor",quantity:1}],priority:1}]});assert.deepEqual(r.receipts.map(x=>x.batches),[2,2]);assert.equal(r.resources[0].quantity,0);
});
test("negotiated purchase and carrier escrow integrate without creating cash or stock",()=>{
 const n=negotiatePurchases({tick:0,actions:[{id:"o",kind:"offer",negotiation:"n",actor:"b",buyer:"b",seller:"s",good:"ore",quantity:4,price:2,expires:2},{id:"a",kind:"accept",negotiation:"n",actor:"s",expectedRevision:0}]});
 const accounts=[{id:"b",cash:20,goods:[]},{id:"s",cash:0,goods:[{id:"ore",quantity:4}]},{id:"c",cash:0,goods:[]}];
 const a=advanceDeliveryContracts({accounts,actions:[{id:"open",kind:"open",...n.accepted[0]},{id:"dispatch",kind:"dispatch",contract:"n",shipment:"x",quantity:4}]});
 const fee=settleCarrierFees({accounts:a.accounts,actions:[{id:"hold",kind:"hold",fee:"f",payer:"b",carrier:"c",amount:3,approved:true}]});
 const done=advanceDeliveryContracts({accounts:fee.accounts,contracts:a.contracts,shipments:a.shipments,actions:[{id:"arrive",kind:"resolve",shipment:"x",delivered:3,lost:1}]});
 const paid=settleCarrierFees({accounts:done.accounts,fees:fee.fees,actions:[{id:"pay",kind:"pay",fee:"f",approved:true}]});
 assert.deepEqual(paid.accounts.map(a=>a.cash),[11,6,3]);assert.equal(paid.accounts[0].goods[0].quantity,3);assert.equal(done.contracts[0].lost,1);assert.equal(done.contracts[0].escrow,0);
});

test("sparse scheduler processes twenty thousand wakes without actor polling",()=>{
 const agenda=new ActorAgenda(20000);for(let i=0;i<20000;i++)assert.equal(agenda.schedule("a"+i,1+i%1000),true);
 let processed=0,batches=0;const seen=new Set();
 while(agenda.peek()!==null){const due=agenda.peek(),result=agenda.drain(due,1000);for(const e of result.ready){assert.equal(e.due,due);assert.ok(!seen.has(e.actor));seen.add(e.actor)}processed+=result.ready.length;batches++}
 assert.equal(processed,20000);assert.equal(batches,1000);assert.equal(seen.size,20000);
});
