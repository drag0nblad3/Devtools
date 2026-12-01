import {test} from "node:test";
import assert from "node:assert/strict";
import {dietStep} from "../lib/ecosystem-diet.mjs";
import {canopyLight,phenology} from "../lib/ecosystem-canopy.mjs";
import {soilProfileStep} from "../lib/ecosystem-soil-profile.mjs";
import {metabolismStep} from "../lib/ecosystem-metabolism.mjs";
import {conceiveClutch,resolveClutch} from "../lib/ecosystem-reproduction.mjs";
import {fireSpreadStep} from "../lib/ecosystem-disturbance-spread.mjs";
import {mutualismStep} from "../lib/ecosystem-mutualism.mjs";
import {contactDiseaseStep} from "../lib/ecosystem-contact.mjs";
import {promoteCohort,demoteCohort} from "../lib/ecosystem-cohort-detail.mjs";
import {habitatFeedback} from "../lib/ecosystem-habitat-feedback.mjs";
import {hydraulicStep} from "../lib/hydraulic-terrain.mjs";
import buildVoxelWindow,{captureVoxelWindow} from "../lib/voxel-window-worker.mjs";
import {voxelSurface} from "../lib/voxel-surface.mjs";
import {planRegionCommit,admitRegionManifest} from "../lib/region-commit-plan.mjs";
const near=(a,b=0)=>assert.ok(Math.abs(a-b)<1e-8, a+" != "+b);
test("generalist intake is shared and competing predators cannot consume refuges",()=>{
 const r=dietStep({biomass:[10,20,2,3],consumers:[{id:2,maxIntake:1,halfSaturation:1},{id:3,maxIntake:10,halfSaturation:1}],links:[{prey:0,predator:2,access:.1,efficiency:.5},{prey:1,predator:2,efficiency:.5},{prey:0,predator:3,access:.1,efficiency:.5}]});
 near(r.residual);assert.ok(r.transfers.filter(t=>t.predator===2).reduce((s,t)=>s+t.consumed,0)<=2+1e-9);assert.ok(r.transfers.filter(t=>t.prey===0).reduce((s,t)=>s+t.consumed,0)<=1+1e-9);
});
test("canopy light conserves radiation and heat/chill thresholds control phenology",()=>{
 const r=canopyLight({plants:[{id:"a",height:3,leafArea:1},{id:"b",height:3,leafArea:2},{id:"c",height:1,leafArea:1}]});
 near(r.residual);near(r.plants[1].absorbed,2*r.plants[0].absorbed);assert.ok(r.plants[2].incident<1);
 const p=phenology({day:1,temperature:3,light:.5,chillRequired:1});assert.equal(p.stage,"dormant");
 assert.equal(phenology({day:2,temperature:20,light:.5,chillDays:p.chillDays,degreeDays:150,chillRequired:1}).stage,"flower");
});
test("layered water and nutrient ledgers conserve drainage and competing roots",()=>{
 const r=soilProfileStep({layers:[{water:5,capacity:6,nutrients:4,drainage:2},{water:1,capacity:5,nutrients:2,drainage:1}],rain:2,evaporation:.5,roots:[[1,2],[2,1]]});
 near(r.waterResidual);near(r.nutrientResidual);assert.ok(r.uptake.every(v=>v>0));assert.ok(r.layers[1].nutrients>0);
});
test("metabolism separates structural growth from energy and reports starvation",()=>{
 const r=metabolismStep({mass:4,reserve:2,food:3,assimilation:.5,energyPerFood:2,maintenance:1,activity:1,reserveCapacity:4,growthLimit:2,growthEnergy:1});
 near(r.energyResidual);near(r.massResidual);near(r.grown,1.5);
 assert.equal(metabolismStep({mass:4,reserve:0,food:0,assimilation:.5,energyPerFood:2,maintenance:1,reserveCapacity:4}).starving,true);
});
test("gestation reserves existing parent material and unsuccessful eggs return detritus",()=>{
 const p=conceiveClutch({parent:{mass:10,reserve:6,minimumMass:4},offspringMass:2,offspringEnergy:2,requested:4,gestation:3,day:2,id:"egg"});
 assert.equal(p.clutch.count,3);near(p.parent.mass+p.clutch.mass,10);near(p.parent.reserve+p.clutch.energy,6);
 assert.equal(resolveClutch({clutch:p.clutch,day:4,surviving:2}).status,"pending");
 const r=resolveClutch({clutch:p.clutch,day:5,surviving:2});near(r.newborn.mass+r.detritus,6);near(r.newborn.energy+r.lostEnergy,6);
});
test("fire advances one local edge per tick and wet cells resist",()=>{
 const cells=[{fuel:1,moisture:0,burning:1,duration:1},{fuel:1,moisture:0,burning:0,duration:1},{fuel:1,moisture:1,burning:0,duration:1}],edges=[{from:0,to:1,probability:1},{from:1,to:2,probability:1}];
 const r=fireSpreadStep({cells,edges,rng:{next:()=>0}});assert.deepEqual(r.newly,[1]);assert.deepEqual(r.burning,[0,1,0]);assert.equal(r.damage[1],0);
 const next=fireSpreadStep({cells:cells.map((c,i)=>({...c,burning:r.burning[i]})),edges,rng:{next:()=>0}});assert.deepEqual(next.newly,[]);
});
test("symbiosis shares limited carbon and minerals without creating stocks",()=>{
 const r=mutualismStep({partners:[{carbon:4,minerals:0},{carbon:0,minerals:3},{carbon:0,minerals:6}],links:[{plant:0,symbiont:1,carbon:4,minerals:3},{plant:0,symbiont:2,carbon:4,minerals:6}]});
 near(r.partners.reduce((s,p)=>s+p.carbon,0),4);near(r.partners.reduce((s,p)=>s+p.minerals,0),9);near(r.partners[0].carbon);
});
test("disease spread uses opening local contact; no same tick cascade",()=>{
 const s=(infected)=>({susceptible:10-infected,infected,recovered:0,transmission:.2,recovery:.1,mortality:.1});
 const r=contactDiseaseStep({sites:[s(5),s(0),s(0)],contacts:[{from:0,to:1,probability:.5},{from:1,to:2,probability:1}]});
 assert.ok(r[1].newInfections>0);near(r[2].newInfections);r.forEach(x=>near(x.residual));
});
test("individual promotion and demotion preserve counts, biomass and energy",()=>{
 const cohort={count:8,mass:24,energy:12},p=promoteCohort({cohort,ids:["a","b","c"]});
 assert.equal(p.cohort.count,5);assert.deepEqual(demoteCohort(p),cohort);
});
test("roots reduce hydraulic erosion without changing the conservation ledger",()=>{
 const a=habitatFeedback({leafArea:0,rootMass:0,litter:0,waterDepth:0}),b=habitatFeedback({leafArea:2,rootMass:2,litter:1,waterDepth:0});
 assert.ok(b.erosionMultiplier<a.erosionMultiplier&&b.refuge>a.refuge);
 const opts={width:2,height:1,ground:[3,0],water:[2,0],sediment:[0,0],bedrock:[0,0]},r=hydraulicStep(opts),s=hydraulicStep({...opts,erosionMultiplier:[b.erosionMultiplier,1]});
 assert.ok(s.eroded<r.eroded);near(s.solidResidual);near(s.waterResidual);
});
test("voxel ghost windows match global reference, including signed coordinates",()=>{
 const sample=(x,y,z)=>y<0&&x!==-1?1:0,origin=[-2,-2,0],size=[3,3,3],input=captureVoxelWindow({origin,size,sample});
 assert.deepEqual(buildVoxelWindow(input),voxelSurface({origin,size,sample}));
 assert.equal(buildVoxelWindow({...input,maxFaces:0}).status,"budget");
});
test("region manifest waits for every staged receipt and retains untouched references",()=>{
 const current={generation:2,regions:[{id:"a",file:"g2_a",generation:2},{id:"b",file:"g1_b",generation:1}]},plan=planRegionCommit({current,expected:2,changes:[{id:"a",remove:false},{id:"c",remove:false}]});
 assert.equal(admitRegionManifest({plan,receipts:[{...plan.writes[0],status:"stored"}]}).status,"incomplete");
 const r=admitRegionManifest({plan,receipts:plan.writes.map(w=>({...w,status:"stored"}))});assert.equal(r.status,"ready");assert.equal(r.manifest.regions.find(x=>x.id==="b").file,"g1_b");assert.equal(current.generation,2);
});
