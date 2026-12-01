import {test} from "node:test";
import assert from "node:assert/strict";
import {aquaticHabitatStep} from "../lib/ecosystem-aquatic.mjs";
import {forestPatchStep} from "../lib/ecosystem-forest.mjs";
import {ecosystemExchange} from "../lib/ecosystem-exchange.mjs";
import {simulateRegionalEcology} from "../examples/regional-ecology.mjs";
const near=(a,b=0)=>assert.ok(Math.abs(a-b)<1e-7,a+" != "+b);
const water={nutrients:10,algae:2,plants:4,invertebrates:2,fish:4,predators:1,detritus:20,oxygen:8};
const forest={seeds:4,young:3,saplings:2,mature:20,litter:8,nutrients:50};
test("aquatic stocks and oxygen balance through growth, feeding and oxygen stress",()=>{
 const a=aquaticHabitatStep({stock:water,depth:4}),b=aquaticHabitatStep({stock:{...water,oxygen:0},depth:4,light:0,reaeration:0});
 near(a.residual);near(a.oxygen.residual);near(b.residual);near(b.oxygen.residual);assert.ok(a.stock.fish>b.stock.fish);assert.ok(b.stress>a.stress);
 const dry=aquaticHabitatStep({stock:water,depth:0});near(dry.residual);near(dry.oxygen.residual);assert.equal(dry.stock.oxygen,0);assert.ok(dry.stock.fish<a.stock.fish);
});
test("forest maturation and disturbance recycle biomass, no spontaneous colonization",()=>{
 const a=forestPatchStep({stock:forest,water:20}),b=forestPatchStep({stock:forest,water:20,disturbance:.8});near(a.residual);near(b.residual);assert.ok(b.cover<a.cover&&b.killed>0);
 let s={seeds:5,young:0,saplings:0,mature:0,litter:0,nutrients:100};for(let i=0;i<260;i++){const r=forestPatchStep({stock:s,water:20});near(r.residual);s=r.stock}assert.ok(s.mature>0);
 const empty=forestPatchStep({stock:{...forest,seeds:0,young:0,saplings:0,mature:0},water:20});assert.equal(empty.stock.mature,0);assert.equal(empty.stock.young,0);
});
test("cross-habitat exchanges share opening stock and cannot cascade within a tick",()=>{
 const habitats=[{id:"land",stocks:{litter:3}},{id:"stream",stocks:{detritus:0}},{id:"lake",stocks:{detritus:0}}],links=[{from:"land",source:"litter",to:"stream",destination:"detritus",request:3},{from:"land",source:"litter",to:"lake",destination:"detritus",request:3},{from:"stream",source:"detritus",to:"lake",destination:"detritus",request:3}];
 const r=ecosystemExchange({habitats,links});near(r.residual);near(r.habitats[1].stocks.detritus,1.5);near(r.habitats[2].stocks.detritus,1.5);near(r.transfers[2].amount);
});
test("six-patch regional simulation is deterministic and conserves nutrients under stress",()=>{
 const a=simulateRegionalEcology(),b=simulateRegionalEcology({disturbance:true,enrichment:2,drought:true});assert.deepEqual(a,simulateRegionalEcology());assert.ok(a.exchanged>0&&a.history.at(-1).regrowthMature>0);assert.ok(b.forestKilled>0&&b.added===520);assert.ok(a.maxResidual<1e-7&&b.maxResidual<1e-7);
});

test("open watershed exports real stock and bounded producer space prevents unbounded growth",()=>{
 const a=simulateRegionalEcology({outflow:.08,enrichment:2});assert.ok(a.exported>0);near(a.initial+a.added-a.exported,a.finalTotal);
 const capped=aquaticHabitatStep({stock:water,depth:4,producerCapacity:6});near(capped.growth);near(capped.residual);
});
