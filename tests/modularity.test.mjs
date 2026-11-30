import test from "node:test";import assert from "node:assert/strict";
import {fileURLToPath,pathToFileURL} from "node:url";import {mkdtempSync,rmSync} from "node:fs";import {join} from "node:path";import {tmpdir} from "node:os";
import {planToolBundle} from "../lib/tool-bundle.mjs";import {createPack,verifyPack} from "../lib/pack.mjs";
import {Random as OldRandom,fingerprint as oldFingerprint} from "../lib/simulation.mjs";import {Random} from "../lib/random.mjs";import {fingerprint} from "../lib/state-fingerprint.mjs";
import {sealCheckpoint as oldSeal,openCheckpoint as oldOpen} from "../lib/checkpoint.mjs";import {sealCheckpoint,openCheckpoint} from "../lib/checkpoint-format.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
test("legacy primitive exports remain identical, no forked implementation",()=>{
 assert.equal(OldRandom,Random);assert.equal(oldFingerprint,fingerprint);assert.equal(oldSeal,sealCheckpoint);assert.equal(oldOpen,openCheckpoint);
 const rng=new Random(1);assert.equal(rng.nextUint(),1015568748);
 assert.equal(fingerprint({b:2,a:1}),fingerprint({a:1,b:2}));
 assert.deepEqual(openCheckpoint(oldSeal("x",1,{a:3}),"x",1),{a:3})
});
test("selected leaf tools have explicit minimal dependency closures",()=>{
 const contracts={
  "lib/geology-noise.mjs":[],
  "lib/tectonic-plates.mjs":[],
  "lib/geological-evolution.mjs":[],
  "lib/crust-transport.mjs":[],
  "lib/geological-epochs.mjs":[],
  "lib/stratigraphic-column.mjs":[],
  "lib/structural-geology.mjs":[],
  "lib/fracture-growth.mjs":[],
  "lib/lithology-rules.mjs":[],
  "lib/mineral-formation.mjs":[],
  "lib/mineral-veins.mjs":[],
  "lib/placer-transport.mjs":[],
  "lib/karst-dissolution.mjs":[],
  "lib/geological-solids.mjs":[],
  "lib/geological-voxels.mjs":[],
  "lib/resource-prospecting.mjs":[],
  "lib/resource-depletion.mjs":[],
  "godot-lab/runtime/voxel_realization.gd":[],
  "lib/voxel-surface.mjs":[],
  "lib/groundwater-exchange.mjs":[],
  "lib/trophic-transfer.mjs":[],
  "lib/dirty-chunks.mjs":[],
  "lib/information-value.mjs":[],
  "lib/swept-box.mjs":[],
  "lib/production-tick.mjs":[],
  "lib/interior-partition.mjs":[],
  "lib/visibility-bounds.mjs":[],
  "lib/revision-cache.mjs":[],
  "lib/asset-deterioration.mjs":[],
  "lib/maintenance-work.mjs":[],
  "lib/maintenance-priority.mjs":[],
  "lib/salvage-materials.mjs":[],
  "lib/stock-replenishment.mjs":[],
  "lib/supply-dispatch.mjs":["lib/pathfinding.mjs"],
  "lib/freight-transit.mjs":[],
  "lib/service-dependencies.mjs":[],
  "lib/workforce-allocation.mjs":[],
  "lib/essential-consumption.mjs":[],
  "lib/settlement-demography.mjs":[],
  "lib/settlement-migration.mjs":[],
  "lib/construction-projects.mjs":[],
  "lib/infrastructure-condition.mjs":[],
  "lib/skill-cohorts.mjs":[],
  "lib/freight-network.mjs":[],
  "lib/material-bills.mjs":[],
  "lib/maintenance-forecast.mjs":[],
  "lib/asset-inspection.mjs":[],
  "lib/embodied-materials.mjs":[],
  "lib/asset-replacement.mjs":[],
  "lib/household-demand.mjs":[],
  "lib/enterprise-planning.mjs":[],
  "lib/local-price-adjustment.mjs":[],
  "lib/labor-market.mjs":[],
  "lib/treasury-transfers.mjs":[],
  "lib/shared-service-flow.mjs":[],
  "lib/fleet-dispatch.mjs":[],
  "lib/settlement-founding.mjs":[],
  "lib/knowledge-diffusion.mjs":[],
  "lib/capital-project-selection.mjs":[],
  "lib/stock-aging.mjs":[],
  "lib/settlement-continuity.mjs":[],
  "lib/research-progress.mjs":[],
  "lib/experimental-discovery.mjs":[],
  "lib/technology-adoption.mjs":[],
  "lib/enterprise-lifecycle.mjs":[],
  "lib/enterprise-formation.mjs":[],
  "lib/household-transitions.mjs":[],
  "lib/credit-contracts.mjs":[],
  "lib/financial-position.mjs":[],
  "lib/local-message-network.mjs":[],
  "lib/message-inbox.mjs":[],
  "lib/local-belief-updates.mjs":[],
  "lib/tradition-affiliation.mjs":[],
  "lib/community-practices.mjs":[],
  "lib/tradition-branches.mjs":[],
  "lib/life-course.mjs":[],
  "lib/estate-distribution.mjs":[],
  "lib/ownership-exchange.mjs":[],
  "lib/scheduled-obligations.mjs":[],
  "lib/debt-resolution.mjs":[],
  "lib/institution-budgets.mjs":[],
  "lib/role-succession.mjs":[],
  "lib/recurring-calendar.mjs":[],
  "lib/plural-affiliations.mjs":[],
  "lib/knowledge-retention.mjs":[],
  "lib/design-combinations.mjs":[],
  "lib/patronage-funding.mjs":[],
  "lib/pilgrimage-planning.mjs":[],
  "lib/procedural-traditions.mjs":[],
  "lib/relationship-history.mjs":[],
  "lib/land-tenure.mjs":[],
  "lib/parcel-development.mjs":[],
  "lib/institution-charters.mjs":[],
  "lib/agreement-compliance.mjs":[],
  "lib/credit-clearing.mjs":[],
  "lib/historical-records.mjs":[],
  "lib/archive-preservation.mjs":[],
  "lib/cultural-divergence.mjs":[],
  "lib/renewable-harvest.mjs":[],
  "lib/local-opportunity-memory.mjs":[],
  "lib/local-market-clearing.mjs":[],
  "lib/production-jobs.mjs":[],
  "lib/business-liquidation.mjs":[],
  "lib/tax-assessment.mjs":[],
  "lib/housing-allocation.mjs":[],
  "lib/collective-decisions.mjs":[],
  "lib/production-input-forecast.mjs":[],
  "lib/historical-aggregates.mjs":[],
  "lib/dividend-distribution.mjs":[],
  "lib/cashflow-history.mjs":[],
  "lib/delivery-contracts.mjs":[],
  "lib/machine-capacity.mjs":[],
  "lib/capital-expansion.mjs":[],
  "lib/warehouse-capacity.mjs":[],
  "lib/industrial-work-planning.mjs":[],
  "lib/inventory-reconciliation.mjs":[],
  "lib/delivery-risk.mjs":[],
  "lib/event-wake-planning.mjs":[],
  "lib/storage-commitments.mjs":[],
  "lib/production-interruptions.mjs":[],
  "lib/project-commissioning.mjs":[],
  "lib/industrial-throughput.mjs":[],
  "lib/industrial-counterfactual.mjs":["lib/industrial-throughput.mjs"],
  "lib/fuel-conversion.mjs":[],
  "lib/energy-storage.mjs":[],
  "lib/purchase-negotiation.mjs":[],
  "lib/carrier-settlement.mjs":[],
  "lib/household-time-budget.mjs":[],
  "lib/actor-agenda.mjs":["lib/event-agenda.mjs","lib/checkpoint-format.mjs","lib/state-fingerprint.mjs"],
  "lib/fleet-throughput.mjs":[],
  "lib/household-wealth.mjs":[],
  "lib/service-work-gating.mjs":[],
  "lib/utility-network.mjs":[],
  "lib/utility-outages.mjs":[],
  "lib/investment-scenarios.mjs":[],
  "lib/occupational-choice.mjs":[],
  "lib/apprenticeship-contracts.mjs":[],
  "lib/local-observation-index.mjs":[],
  "lib/revisioned-entities.mjs":[],
  "lib/public-project-finance.mjs":[],
  "lib/utility-billing.mjs":[],
  "lib/enterprise-performance.mjs":[],
  "lib/labor-mobility.mjs":[],
  "lib/development-index.mjs":[],
  "lib/distance-field.mjs":[],
  "lib/cell-boundaries.mjs":[],
  "lib/grid-regions.mjs":[],
  "lib/spatial-candidates.mjs":[],
  "lib/network-audit.mjs":[],
  "lib/network-hierarchy.mjs":[],
  "lib/frontage-parcels.mjs":[],
  "lib/parcel-footprint.mjs":[],
  "lib/route-rounding.mjs":[],
  "lib/junction-patch.mjs":[],
  "lib/regional-trade.mjs":[],
  "lib/stream-network.mjs":[],
  "lib/crossing-candidates.mjs":[],
  "lib/route-ribbon.mjs":[],
  "lib/network-segments.mjs":[],
  "lib/terrain-network.mjs":["lib/pathfinding.mjs"],
  "lib/network-backbone.mjs":["lib/pathfinding.mjs"],
  "lib/network-demand.mjs":["lib/pathfinding.mjs"],
  "lib/settlement-growth.mjs":["lib/pathfinding.mjs"],
  "lib/territory-field.mjs":["lib/pathfinding.mjs"],
  "lib/network-upgrades.mjs":["lib/network-demand.mjs","lib/pathfinding.mjs"],
  "lib/corridor-growth.mjs":["lib/terrain-network.mjs","lib/pathfinding.mjs"],
  "godot-lab/runtime/route_surface.gd":[],
  "lib/population-process.mjs":[],
  "lib/local-offers.mjs":[],
  "lib/drainage.mjs":[],
  "lib/depression-fill.mjs":[],
  "lib/flow-accumulation.mjs":[],
  "lib/thermal-erosion.mjs":[],
  "lib/claim-verification.mjs":[],
  "godot-lab/runtime/flow_accumulation.gd":[],
  "lib/flow-accumulation.mjs":[],
  "lib/thermal-erosion.mjs":[],
  "lib/weighted-tree.mjs":[],
  "godot-lab/runtime/social_memory.gd":[],
  "lib/social-memory.mjs":["lib/checkpoint-format.mjs","lib/state-fingerprint.mjs"],
  "lib/generation-seeds.mjs":["lib/random.mjs","lib/state-fingerprint.mjs"]
 };
 for(const [entry,deps] of Object.entries(contracts)){
  const plan=planToolBundle(root,[entry]);assert.deepEqual(plan.files.map(x=>x.source).sort(),[entry,...deps].sort(),entry);assert.deepEqual(plan.external,[],entry)
 }
});
test("social memory and population kernel run in a minimal isolated staged pack",async()=>{
 const temp=mkdtempSync(join(tmpdir(),"devtools-modular-")),dest=join(temp,"bundle");
 try{
  const plan=planToolBundle(root,["lib/social-memory.mjs","lib/population-process.mjs","lib/random.mjs"]);
  assert.equal(plan.files.length,5);createPack(root,plan.recipe,dest);assert.equal(verifyPack(dest).files,5);
  const {SocialMemory}=await import(pathToFileURL(join(dest,"lib/social-memory.mjs")).href);
  const {populationStep}=await import(pathToFileURL(join(dest,"lib/population-process.mjs")).href);
  const {Random:StagedRandom}=await import(pathToFileURL(join(dest,"lib/random.mjs")).href);
  const m=new SocialMemory();assert.equal(m.verify("a","x",1,0,2).trust,.75);
  assert.equal(populationStep({groups:[{id:"a",count:1,capacity:2,births:1}],transitions:[]},new StagedRandom(1)).after,2)
 }finally{rmSync(temp,{recursive:true,force:true})}
});

test("independent terrain and verification leaf bundles run without the toolkit checkout",async()=>{
 const temp=mkdtempSync(join(tmpdir(),"devtools-leaves-"));
 try{
  const cases=[
   ["lib/flow-accumulation.mjs",m=>assert.equal(m.accumulateFlow({receiver:[1,-1]}).totalHeld,2)],
   ["lib/thermal-erosion.mjs",m=>assert.deepEqual(m.thermalErosion({width:2,height:1,elevation:[3,1],talus:0,rate:.5}).elevation,[2,2])],
   ["lib/claim-verification.mjs",m=>{const x=new m.ClaimVerification();const a=x.track({sender:"p",claim:"a",context:"c",key:"k",value:1,observedAt:0});assert.equal(x.resolve(a.token,1).status,"verified")}]
  ];
  for(const [i,[entry,verify]] of cases.entries()){
   const dest=join(temp,String(i)),plan=planToolBundle(root,[entry]);
   assert.equal(plan.files.length,1);createPack(root,plan.recipe,dest);assert.equal(verifyPack(dest).files,1);
   verify(await import(pathToFileURL(join(dest,entry)).href))
  }
 }finally{rmSync(temp,{recursive:true,force:true})}
});
