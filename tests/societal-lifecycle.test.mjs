import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceFreightNetwork} from '../lib/freight-network.mjs';
import {forecastMaterialBills} from '../lib/material-bills.mjs';
import {deteriorateAssets} from '../lib/asset-deterioration.mjs';
import {performMaintenance} from '../lib/maintenance-work.mjs';
import {rankMaintenance} from '../lib/maintenance-priority.mjs';
import {salvageAssets} from '../lib/salvage-materials.mjs';
import {planReplenishment} from '../lib/stock-replenishment.mjs';
import {dispatchSupplies} from '../lib/supply-dispatch.mjs';
import {advanceFreight} from '../lib/freight-transit.mjs';
import {evaluateServices} from '../lib/service-dependencies.mjs';
import {allocateWorkforce} from '../lib/workforce-allocation.mjs';
import {consumeEssentials} from '../lib/essential-consumption.mjs';
import {evolveSettlement} from '../lib/settlement-demography.mjs';
import {migrateSettlements} from '../lib/settlement-migration.mjs';
import {advanceConstruction} from '../lib/construction-projects.mjs';
import {conditionInfrastructure} from '../lib/infrastructure-condition.mjs';
import {trainCohorts} from '../lib/skill-cohorts.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
const road={id:'road',condition:1,age:0,baseWear:.02,useWear:.04,weatherWear:.03,overloadWear:.02,failureThreshold:.25,operatingThreshold:.75,capacity:10,level:1};
const exposure=[{use:1,weather:1,overload:1}];
const healthy={essentials:1,health:1,safety:1,employment:1};
const rates={birth:.2,death:0,shortageDeath:.2,unsafeDeath:.1};
test('deterioration is time-composable absent shocks and reports failure thresholds',()=>{
 const a=deteriorateAssets({assets:[road],exposure,dt:3});
 const b=deteriorateAssets({assets:deteriorateAssets({assets:[road],exposure,dt:1}).assets,exposure,dt:2});
 near(a.assets[0].condition,b.assets[0].condition);near(a.assets[0].condition,Math.exp(-.33));
 const failed=deteriorateAssets({assets:[road],exposure:[{...exposure[0],shock:.9}],dt:0});
 assert.equal(failed.receipts[0].to,'failed');assert.equal(failed.receipts[0].capacity,0);assert.equal(failed.receipts[0].changed,true);
 assert.equal(road.condition,1);
});
test('repair and upgrades atomically consume both labor and every required material',()=>{
 const assets=[{...road,condition:.25}],inventory=[{id:'stone',quantity:5},{id:'tools',quantity:1}];
 const orders=[{id:'repair',asset:'road',kind:'repair',remaining:3,labor:2,materials:[{id:'stone',quantity:2},{id:'tools',quantity:1}],gain:.25},{id:'upgrade',asset:'road',kind:'upgrade',remaining:2,labor:3,materials:[{id:'stone',quantity:3}],capacityGain:4,levelGain:1}];
 const r=performMaintenance({assets,inventory,orders,labor:5});
 assert.deepEqual(r.receipts.map(x=>x.batches),[1,1]);assert.equal(r.assets[0].condition,.5);assert.equal(r.assets[0].capacity,14);assert.equal(r.assets[0].level,2);assert.equal(r.laborLeft,0);assert.ok(r.inventory.every(x=>x.quantity===0));
 assert.equal(assets[0].condition,.25);assert.equal(inventory[0].quantity,5);
 const r2=performMaintenance({assets:[road],inventory:[],orders:[orders[0]],labor:9});
 assert.equal(r2.receipts[0].remaining,0);assert.equal(r2.receipts[0].batches,0);
});
test('maintenance ranking prioritizes emergencies and filters impossible projects',()=>{
 const r=rankMaintenance({projects:[{id:'urgent',cost:10,service:1,risk:1,growth:0,emergency:true},{id:'high',cost:1,service:9,risk:0,growth:0},{id:'blocked',cost:1,service:99,risk:0,growth:0,feasible:false},{id:'costly',cost:50,service:99,risk:0,growth:0}],maxCost:20});
 assert.deepEqual(r.ranked.map(x=>x.id),['urgent','high']);assert.deepEqual(r.excluded.map(x=>x.reason),['infeasible','cost']);
});
test('salvage conserves embodied material and cannot decommission twice',()=>{
 const r=salvageAssets({assets:[{id:'shed',condition:.5,materials:[{id:'wood',quantity:20,recovery:.8}]}],requests:[{id:'a',asset:'shed',efficiency:1},{id:'b',asset:'shed',efficiency:1}]});
 assert.equal(r.recovered[0].quantity,8);assert.equal(r.waste[0].quantity,12);assert.equal(r.assets.length,0);assert.equal(r.receipts[1].status,'missing');
});
test('replenishment accounts for inbound commitments and exports above local reserve',()=>{
 const r=planReplenishment({locations:[{id:'town',goods:[{id:'food',onHand:4,inbound:3,committed:2}]},{id:'farm',goods:[{id:'food',onHand:20,committed:3}]}],policies:[{location:'town',good:'food',reorder:6,target:10,reserve:2,priority:3},{location:'farm',good:'food',reorder:6,target:10,reserve:4}]});
 assert.equal(r.requests.length,1);assert.equal(r.requests[0].quantity,5);assert.deepEqual(r.surplus,[{location:'farm',good:'food',quantity:13}]);
});
const depots=[{id:'mine',goods:[{id:'ore',quantity:10,reserve:2},{id:'wood',quantity:6}]},{id:'junction',goods:[]},{id:'town',goods:[]}];
const links=[{id:'a',from:'mine',to:'junction',capacity:8,cost:1,ticks:2,directed:true},{id:'b',from:'junction',to:'town',capacity:6,cost:1,ticks:3,directed:true}];
test('priority freight honors reserves, shared load units, path capacity, directions and delay',()=>{
 const r=dispatchSupplies({locations:depots,edges:links,requests:[{id:'low',to:'town',good:'wood',quantity:4,priority:0},{id:'high',to:'town',good:'ore',quantity:3,priority:5,unitLoad:2}],dispatchId:'day1'});
 assert.deepEqual(r.results.map(x=>[x.id,x.sent]),[['high',3],['low',0]]);assert.deepEqual([...r.loads],[6,6]);assert.equal(r.shipments[0].remaining,5);assert.equal(r.locations[0].goods[0].quantity,7);assert.equal(depots[0].goods[0].quantity,10);
 const a=advanceFreight({locations:r.locations,shipments:r.shipments,ticks:4});assert.equal(a.shipments[0].remaining,1);assert.equal(a.locations[2].goods.length,0);
 const b=advanceFreight({locations:a.locations,shipments:a.shipments,ticks:1,losses:[{id:a.shipments[0].id,quantity:1}]});assert.equal(b.shipments.length,0);assert.equal(b.locations[2].goods[0].quantity,2);assert.equal(b.receipts[0].lost,1);
 const blocked=dispatchSupplies({locations:[{id:'mine',goods:[]},{id:'junction',goods:[]},{id:'town',goods:[{id:'ore',quantity:5}]}],edges:links,requests:[{id:'reverse',to:'mine',good:'ore',quantity:1}],dispatchId:'day2'});
 assert.equal(blocked.results[0].sent,0);
});
test('freight uses cheaper sources then alternate routes and respects work caps',()=>{
 const locations=[{id:'a',goods:[{id:'x',quantity:3,reserve:1}]},{id:'b',goods:[{id:'x',quantity:6}]},{id:'c',goods:[]}];
 const edges=[{id:'cheap',from:'a',to:'c',cost:1,ticks:1,capacity:9},{id:'expensive',from:'b',to:'c',cost:2,ticks:2,capacity:9}];
 const opts={locations,edges,requests:[{id:'q',to:'c',good:'x',quantity:6}],dispatchId:'x'};
 const r=dispatchSupplies(opts);assert.deepEqual(r.shipments.map(s=>[s.from,s.quantity]),[['a',2],['b',4]]);
 assert.equal(dispatchSupplies({...opts,maxSearches:1}).results[0].sent,2);
 assert.equal(dispatchSupplies({...opts,maxExpansions:0}).status,'budget');
 assert.equal(dispatchSupplies({...opts,maxRouteEdges:0}).shipments.length,0);
});
test('service dependency cascades and cycle rejection',()=>{
 const services=[{id:'power',capacity:5,demand:10},{id:'water',capacity:20,demand:20,requires:[{id:'power',minimum:10}]},{id:'clinic',capacity:10,demand:10,requires:[{id:'water',minimum:20}]}];
 const r=evaluateServices({services});assert.deepEqual(r.services.map(x=>x.available),[5,10,5]);assert.equal(r.services[2].coverage,.5);
 assert.equal(evaluateServices({services:[{...services[0],requires:[{id:'clinic',minimum:1}]},...services.slice(1)]}).status,'cycle');
});
test('workforce preserves specialists and never overallocates hours',()=>{
 const r=allocateWorkforce({pools:[{id:'multi',hours:5,skills:['build','medical']},{id:'builder',hours:4,skills:['build']}],jobs:[{id:'build',hours:4,requires:['build'],priority:2},{id:'clinic',hours:6,requires:['medical'],priority:1}]});
 assert.deepEqual(r.assignments.map(x=>[x.pool,x.hours]),[['builder',4],['multi',5]]);assert.equal(r.results[1].unmet,1);
});
test('essential needs compete explicitly for goods and report minimum coverage',()=>{
 const r=consumeEssentials({population:5,inventory:[{id:'water',quantity:8}],needs:[{id:'drinking',good:'water',perPerson:1,priority:10},{id:'washing',good:'water',perPerson:1}]});
 assert.deepEqual(r.receipts.map(x=>x.used),[5,3]);near(r.coverage,.8);near(r.minimum,.6);assert.equal(r.inventory[0].quantity,0);
});
test('demography accumulates fractions, respects housing and reacts to scarcity',()=>{
 let s={population:1,housing:10};for(let i=0;i<5;i++)s=evolveSettlement({state:s,conditions:healthy,rates}).state;
 assert.equal(s.population,2);
 const crowded=evolveSettlement({state:{population:10,housing:5},conditions:healthy,rates});
 assert.equal(crowded.births,0);assert.equal(crowded.state.population,10);assert.equal(crowded.crowding,.5);
 const hungry=evolveSettlement({state:{population:10,housing:20},conditions:{...healthy,essentials:0},rates});
 assert.equal(hungry.births,0);assert.equal(hungry.deaths,2);assert.equal(hungry.state.population,8);
});
test('migration conserves population and opening vacancy, without same-tick cascades',()=>{
 const r=migrateSettlements({settlements:[{id:'a',population:10,housing:10,jobs:0,willing:6,attractiveness:.1},{id:'b',population:5,housing:8,jobs:3,willing:2,attractiveness:.6},{id:'c',population:1,housing:4,jobs:2,willing:0,attractiveness:.9}],links:[{id:'ab',from:'a',to:'b',capacity:10,friction:0},{id:'bc',from:'b',to:'c',capacity:10,friction:0}]});
 assert.deepEqual(r.settlements.map(x=>x.population),[7,6,3]);assert.equal(r.settlements.reduce((s,x)=>s+x.population,0),16);assert.equal(r.settlements[1].jobs,0);assert.equal(r.settlements[0].willing,3);
});
test('construction stages and prerequisite completion do not cascade during same tick',()=>{
 const stage={batches:1,labor:2,materials:[{id:'stone',quantity:1}]};
 const projects=[{id:'foundation',stage:0,progress:0,stages:[stage,stage]},{id:'house',stage:0,progress:0,stages:[stage],requires:['foundation'],priority:5}];
 let state={projects,inventory:[{id:'stone',quantity:3}],labor:10};
 const a=advanceConstruction(state);assert.equal(a.projects[0].stage,1);assert.equal(a.projects[1].stage,0);
 const b=advanceConstruction({...state,projects:a.projects,inventory:a.inventory});assert.deepEqual(b.completed,['foundation']);assert.equal(b.projects[1].stage,0);
 const c=advanceConstruction({...state,projects:b.projects,inventory:b.inventory});assert.deepEqual(c.completed,['house']);assert.equal(c.inventory[0].quantity,0);
 assert.equal(advanceConstruction({...state,projects:[{...projects[0],requires:['house']},projects[1]]}).status,'cycle');
});
test('conditioned infrastructure closes, restores and penalizes nominal routes',()=>{
 const e={id:'road',from:'a',to:'b',assets:['bridge','surface'],capacity:10,ticks:2,cost:2,failureThreshold:.2,fullThreshold:.8,maxPenalty:3};
 const at=v=>conditionInfrastructure({edges:[e],conditions:[{id:'bridge',condition:v},{id:'surface',condition:1}]}).edges[0];
 assert.equal(at(.2).capacity,0);assert.equal(at(.8).capacity,10);assert.equal(at(.8).ticks,2);assert.equal(at(.5).capacity,5); // avoid one-unit loss at a floating boundary
 assert.equal(at(.5).ticks,4);
});
test('training conserves workers, seats and teacher-hours without cascade',()=>{
 const cohorts=[{id:'novice',count:10},{id:'skilled',count:0},{id:'expert',count:0}];
 const r=trainCohorts({cohorts,programs:[{id:'basic',from:'novice',to:'skilled',seats:6,hours:2,materials:[{id:'book',quantity:1}]},{id:'advanced',from:'skilled',to:'expert',seats:6,hours:1,materials:[]}],teacherHours:20,inventory:[{id:'book',quantity:4}]});
 assert.deepEqual(r.cohorts.map(x=>x.count),[6,4,0]);assert.equal(r.hoursLeft,12);assert.equal(r.trained,4);
});
test('composed regional lifecycle: failure, salvage, repair, shipment, construction, population growth',()=>{
 const initial=deteriorateAssets({assets:[road],exposure:[{use:0,weather:0,shock:.8}],dt:0});
 const nominal={id:'link',from:'farm',to:'town',assets:['road'],capacity:12,ticks:2,cost:1,failureThreshold:.25,fullThreshold:.75,maxPenalty:2};
 const edge=a=>conditionInfrastructure({edges:[nominal],conditions:a}).edges[0];
 assert.equal(edge(initial.assets).capacity,0);
 const salvage=salvageAssets({assets:[{id:'shed',condition:1,materials:[{id:'stone',quantity:3,recovery:1}]}],requests:[{id:'salvage',asset:'shed',efficiency:1}]});
 const repair=performMaintenance({assets:initial.assets,inventory:salvage.recovered,orders:[{id:'fix',asset:'road',kind:'repair',remaining:1,labor:2,gain:.6,materials:[{id:'stone',quantity:3}]}],labor:2});
 assert.equal(edge(repair.assets).capacity,12);
 const supply=dispatchSupplies({locations:[{id:'farm',goods:[{id:'food',quantity:20},{id:'stone',quantity:10}]},{id:'town',goods:[]}],edges:[edge(repair.assets)],requests:[{id:'food',to:'town',good:'food',quantity:10,priority:1},{id:'build',to:'town',good:'stone',quantity:2}],dispatchId:'repairday'});
 assert.deepEqual(supply.results.map(x=>x.sent),[10,2]);
 const arrival=advanceFreight({locations:supply.locations,shipments:supply.shipments,ticks:2});
 const inv=arrival.locations.find(l=>l.id==='town').goods;
 const consume=consumeEssentials({population:5,inventory:inv,needs:[{id:'eat',good:'food',perPerson:1}]});assert.equal(consume.minimum,1);
 const built=advanceConstruction({projects:[{id:'housing',stage:0,progress:0,stages:[{batches:1,labor:2,materials:[{id:'stone',quantity:2}]}]}],inventory:consume.inventory,labor:2});
 assert.deepEqual(built.completed,['housing']);
 const growth=evolveSettlement({state:{population:5,housing:9},conditions:{...healthy,essentials:consume.minimum},rates});assert.equal(growth.state.population,6);
});

test('queued freight shares actual departure capacity and waits for reopened links',()=>{
 const locations=[{id:'a',goods:[]},{id:'b',goods:[]},{id:'c',goods:[]}],edges=[{id:'ab',from:'a',to:'b',capacity:4,ticks:1},{id:'bc',from:'b',to:'c',capacity:0,ticks:1}];
 const shipments=[{id:'low',from:'a',to:'c',good:'wood',quantity:4,path:['ab','bc']},{id:'high',from:'a',to:'c',good:'stone',quantity:4,path:['ab','bc'],priority:1}];
 const a=advanceFreightNetwork({locations,edges,shipments});assert.equal(a.starts,1);assert.equal(a.shipments.find(s=>s.id==='high').legRemaining,1);
 const b=advanceFreightNetwork({locations:a.locations,edges,shipments:a.shipments});assert.equal(b.shipments.find(s=>s.id==='high').leg,1);assert.equal(b.shipments.find(s=>s.id==='low').legRemaining,1);
 const c=advanceFreightNetwork({locations:b.locations,edges,shipments:b.shipments});assert.equal(c.starts,0);assert.ok(c.receipts.some(r=>r.id==='high'&&r.status==='waiting'));
 const open=[edges[0],{...edges[1],capacity:4}];let result=c;
 for(let i=0;i<3;i++)result=advanceFreightNetwork({locations:result.locations,edges:open,shipments:result.shipments});
 assert.equal(result.shipments.length,0);assert.equal(result.locations[2].goods.reduce((s,g)=>s+g.quantity,0),8);
});
test('material bill forecast allocates opening and inbound supplies without double promises',()=>{
 const jobs=[{id:'repair',priority:2,batches:2,materials:[{id:'wood',quantity:2}]},{id:'house',batches:3,materials:[{id:'wood',quantity:2}]}];
 const inventory=[{id:'wood',quantity:5}],inbound=[{id:'wood',quantity:3}];
 const r=forecastMaterialBills({jobs,inventory,inbound});
 assert.deepEqual(r.materials,[{id:'wood',demand:10,onHand:5,inbound:3,shortage:2}]);
 assert.equal(r.jobs[0].ready,true);assert.equal(r.jobs[1].covered,false);assert.equal(inventory[0].quantity,5);
});
