import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forecastMaintenance} from '../lib/maintenance-forecast.mjs';
import {inspectAssets} from '../lib/asset-inspection.mjs';
import {applyMaterialReceipts} from '../lib/embodied-materials.mjs';
import {compareAssetAlternatives} from '../lib/asset-replacement.mjs';
import {planHouseholdDemand} from '../lib/household-demand.mjs';
import {planEnterprise} from '../lib/enterprise-planning.mjs';
import {adjustLocalPrices} from '../lib/local-price-adjustment.mjs';
import {matchLaborMarket} from '../lib/labor-market.mjs';
import {settleTreasury} from '../lib/treasury-transfers.mjs';
import {allocateServices} from '../lib/shared-service-flow.mjs';
import {dispatchFleet} from '../lib/fleet-dispatch.mjs';
import {foundSettlements} from '../lib/settlement-founding.mjs';
import {diffuseKnowledge} from '../lib/knowledge-diffusion.mjs';
import {selectCapitalProjects} from '../lib/capital-project-selection.mjs';
import {ageAndConsumeStock} from '../lib/stock-aging.mjs';
import {evaluateSettlementContinuity} from '../lib/settlement-continuity.mjs';
import {salvageAssets} from '../lib/salvage-materials.mjs';
import {performMaintenance} from '../lib/maintenance-work.mjs';
import {settleRegionalTrade} from '../lib/regional-trade.mjs';
import {productionTick} from '../lib/production-tick.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
test('maintenance forecast inverts exponential wear and accounts for procurement lead time',()=>{
 const a={id:'road',condition:.8,failure:.2,service:.4,target:.9,hazard:Math.log(2)/10,repairGain:.2};
 const r=forecastMaintenance({assets:[a],horizon:6,leadTime:5})[0];
 near(r.serviceAt,10);near(r.failureAt,20);near(r.atLead,.8/Math.sqrt(2));assert.equal(r.due,true);assert.equal(r.urgent,false);assert.equal(r.batches,2);
 const b=forecastMaintenance({assets:[{...a,hazard:0}],horizon:100})[0];assert.equal(b.serviceAt,null);assert.equal(b.due,false);
});
test('inspections are reproducible, bounded and prioritize scarce hours',()=>{
 const opts={assets:[{id:'a',condition:.8},{id:'b',condition:.2}],requests:[{asset:'a',hours:2,error:.1},{asset:'b',hours:2,error:.2,priority:1}],hours:2,seed:41,inspectionId:'day1'};
 const r=inspectAssets(opts);assert.deepEqual(r,inspectAssets(opts));assert.deepEqual(r.blocked,['a']);assert.equal(r.hoursLeft,0);assert.ok(r.observations[0].lower<=.2&&r.observations[0].upper>=.2);assert.equal('condition' in r.observations[0],false);
});
test('embodied work receipts survive replay and conserve material into salvage',()=>{
 const assets=[{id:'road',condition:1,materials:[]}],receipt={id:'work1',asset:'road',materials:[{id:'stone',quantity:10,embodied:8,recovery:.5}]};
 const a=applyMaterialReceipts({assets,receipts:[receipt,receipt]});
 assert.equal(a.assets[0].materials[0].quantity,8);assert.equal(a.waste[0].quantity,2);assert.equal(a.results[1].status,'duplicate');
 const b=applyMaterialReceipts({assets:a.assets,receipts:[receipt],applied:a.applied});assert.deepEqual(b.assets,a.assets);
 const s=salvageAssets({assets:b.assets,requests:[{id:'end',asset:'road',efficiency:1}]});
 assert.equal(s.recovered[0].quantity,4);assert.equal(s.waste[0].quantity+a.waste[0].quantity+s.recovered[0].quantity,10);
});
test('replacement analysis compares capital, failure cost, service and terminal salvage',()=>{
 const period=(failure,service)=>({maintenance:0,operation:0,failure,service});
 const r=compareAssetAlternatives({horizon:2,alternatives:[{id:'keep',kind:'keep',capital:0,periods:[period(4,2),period(4,2)]},{id:'new',kind:'replace',capital:5,salvage:2,periods:[period(0,4),period(0,4)]}]});
 assert.equal(r[0].id,'new');assert.equal(r[0].net,5);assert.equal(r[1].net,-4);
});
test('households reserve cash and never use unknown prices or double-order same stock',()=>{
 const r=planHouseholdDemand({cash:20,reserve:4,inventory:[{id:'food',quantity:1}],needs:[{id:'eat',good:'food',target:4,priority:3,maxPrice:5},{id:'extra',good:'food',target:5,priority:2,maxPrice:5},{id:'tools',good:'tools',target:2,priority:1,maxPrice:9}],prices:[{id:'food',price:4}]});
 assert.deepEqual(r.orders.map(x=>[x.id,x.quantity,x.spend]),[['eat',3,12],['extra',1,4]]);assert.equal(r.uncommittedBudget,0);assert.equal(r.unmet[0].reason,'unknown_price');
});
test('enterprise chooses profitable batches under cash, labor, input and demand limits',()=>{
 const r=planEnterprise({cash:12,reserve:2,hours:10,stock:[{id:'ore',quantity:10}],prices:[{id:'ore',buy:1,sell:1,demand:0},{id:'metal',buy:6,sell:6,demand:4}],recipes:[{id:'smelt',limit:10,hours:2,wage:1,inputs:[{id:'ore',quantity:2}],outputs:[{id:'metal',quantity:1}]}]});
 assert.equal(r.plans[0].batches,4);assert.equal(r.plans[0].expectedMargin,8);assert.equal(r.hoursLeft,2);assert.equal(r.uncommittedBudget,2);
});
test('local prices adapt gradually and accumulate fractional movement at price floors',()=>{
 let g={id:'food',price:1,min:1,max:10,requested:10,sold:0,stock:0,target:5};
 for(let i=0;i<4;i++)g=adjustLocalPrices({goods:[g],response:.2})[0];
 assert.equal(g.price,2);
 const surplus=adjustLocalPrices({goods:[{...g,price:10,carry:0,requested:0,sold:0,stock:10,target:0}],response:.2})[0];assert.equal(surplus.price,8);
});
test('labor market respects acceptable wages, skills, competing worker hours and cash commitments',()=>{
 const workers=[{id:'a',hours:8,minWage:2,skills:['smith']}],employers=[{id:'shop',budget:9,hours:8},{id:'town',budget:20,hours:8}];
 const offers=[{id:'low',worker:'a',employer:'town',wage:1,hours:8,requires:[],preference:5},{id:'shop',worker:'a',employer:'shop',wage:3,hours:8,requires:['smith']},{id:'town',worker:'a',employer:'town',wage:2,hours:8,requires:[]}];
 const r=matchLaborMarket({workers,employers,offers});assert.deepEqual(r.contracts.map(x=>[x.id,x.hours,x.payment]),[['shop',3,9],['town',5,10]]);assert.equal(r.workers[0].hoursLeft,0);
});
test('treasury transfers conserve cash and honor reserves, priority, and partial payment',()=>{
 const r=settleTreasury({accounts:[{id:'shop',cash:20,reserve:5},{id:'worker',cash:0},{id:'town',cash:0}],obligations:[{id:'wage',from:'shop',to:'worker',amount:10,priority:2},{id:'tax',from:'shop',to:'town',amount:9,partial:true}]});
 assert.deepEqual(r.accounts.map(x=>x.cash),[5,10,5]);assert.equal(r.receipts[1].unpaid,4);assert.equal(r.accounts.reduce((s,a)=>s+a.cash,0),20);
});
test('shared services cannot promise the same capacity twice',()=>{
 const r=allocateServices({providers:[{id:'power',capacity:8}],consumers:[{id:'clinic',demand:6,priority:1},{id:'factory',demand:6}],links:[{id:'a',provider:'power',consumer:'clinic',capacity:6},{id:'b',provider:'power',consumer:'factory',capacity:6}]});
 assert.deepEqual(r.consumers.map(x=>x.served),[6,2]);assert.equal(r.providers[0].remaining,0);assert.equal(r.allocations.reduce((s,a)=>s+a.quantity,0),8);
});
test('fleet uses fitting vehicles, tracks busy time and prevents duplicate active dispatch',()=>{
 const vehicles=[{id:'small',at:'a',capacity:4,availableAt:0},{id:'large',at:'a',capacity:10,availableAt:0}];
 const jobs=[{id:'food',from:'a',to:'b',load:3,duration:2,priority:2},{id:'stone',from:'a',to:'b',load:8,duration:3}];
 const a=dispatchFleet({vehicles,jobs,tick:0});assert.deepEqual(a.receipts.map(x=>x.vehicle),['small','large']);
 const b=dispatchFleet({vehicles:a.vehicles,jobs,tick:1});assert.equal(b.arrivals.length,0);assert.ok(b.receipts.every(x=>x.status==='already_dispatched'));
 const c=dispatchFleet({vehicles:b.vehicles,jobs,tick:2});assert.equal(c.arrivals[0].job,'food');assert.equal(c.vehicles[0].at,'b');
});
test('founding transfers actual willing population and supplies and claims a unique site',()=>{
 const r=foundSettlements({sources:[{id:'a',population:10,willing:6,cash:20,goods:[{id:'food',quantity:12}]}],sites:[{id:'x',capacity:5,occupied:false}],proposals:[{id:'good',source:'a',site:'x',people:4,cash:5,suitability:.9,risk:.1,goods:[{id:'food',quantity:6}]},{id:'later',source:'a',site:'x',people:2,cash:3,suitability:.7,risk:.1,goods:[]}]});
 assert.equal(r.founded.length,1);assert.equal(r.sources[0].population+r.founded[0].population,10);assert.equal(r.sources[0].cash+r.founded[0].cash,20);assert.equal(r.sources[0].goods[0].quantity+r.founded[0].goods[0].quantity,12);assert.equal(r.receipts[1].status,'occupied');
});
test('knowledge diffusion uses opening teacher knowledge and consumes explicit effort',()=>{
 const agents=[{id:'a',effort:2,knowledge:[{id:'smith',level:1}]},{id:'b',effort:2,knowledge:[]},{id:'c',effort:2,knowledge:[]}];
 const contacts=[{id:'ab',from:'a',to:'b',topic:'smith',effort:2,rate:.5},{id:'bc',from:'b',to:'c',topic:'smith',effort:1,rate:1}];
 const r=diffuseKnowledge({agents,contacts});assert.equal(r.agents[1].knowledge[0].level,.5);assert.equal(r.agents[2].knowledge.length,0);assert.equal(r.agents[0].effort,0);
 const next=diffuseKnowledge({agents:r.agents,contacts});assert.equal(next.agents[2].knowledge[0].level,.5);
});
test('capital selection matches exhaustive subset oracle across 100 small portfolios',()=>{
 for(let seed=0;seed<100;seed++){
  const projects=Array.from({length:6},(_,i)=>({id:String(i),cost:1+(seed*7+i*3)%9,value:1+(seed*11+i*7)%19}));
  const budget=10+seed%8;let best=0;
  for(let mask=0;mask<64;mask++){let cost=0,value=0;for(let i=0;i<6;i++)if(mask>>i&1){cost+=projects[i].cost;value+=projects[i].value}if(cost<=budget)best=Math.max(best,value)}
  const r=selectCapitalProjects({projects,budget});assert.equal(r.value,best);assert.ok(r.cost<=budget);assert.equal(r.selected.reduce((s,id)=>s+projects[Number(id)].value,0),best);assert.equal(r.selected.reduce((s,id)=>s+projects[Number(id)].cost,0),r.cost);
 }
});
test('stock aging prioritizes earliest expiry and accounts for expired and consumed goods',()=>{
 const lots=[{id:'old',good:'food',quantity:2,created:0,expires:2},{id:'next',good:'food',quantity:3,created:1,expires:4},{id:'later',good:'food',quantity:5,created:0,expires:null}];
 const r=ageAndConsumeStock({lots,requests:[{id:'eat',good:'food',quantity:4}],tick:2});
 assert.equal(r.expired[0].quantity,2);assert.deepEqual(r.receipts[0].used,[{lot:'next',quantity:3},{lot:'later',quantity:1}]);assert.equal(r.lots[0].quantity,4);
});
test('settlement decline is hysteretic and abandonment never erases existing people',()=>{
 const policy={minimumPopulation:3,declineBelow:.3,recoverAbove:.6,declineTicks:2,abandonTicks:3};
 let s=[{id:'a',population:1,viability:.1,state:'active'}];for(let i=0;i<4;i++)s=evaluateSettlementContinuity({settlements:s,policy}).settlements;
 assert.equal(s[0].state,'declining');assert.equal(s[0].population,1);
 const abandoned=evaluateSettlementContinuity({settlements:[{...s[0],population:0}],policy});assert.equal(abandoned.settlements[0].state,'abandoned');
 const recovered=evaluateSettlementContinuity({settlements:[{...s[0],population:5,viability:.8}],policy});assert.equal(recovered.settlements[0].state,'active');
});
test('private business plans and labor contracts produce stock, pay wages and fund maintenance',()=>{
 const plan=planEnterprise({cash:20,hours:4,stock:[{id:'ore',quantity:4}],prices:[{id:'ore',buy:1,sell:1,demand:0},{id:'tool',buy:10,sell:10,demand:2}],recipes:[{id:'forge',limit:2,hours:2,wage:2,inputs:[{id:'ore',quantity:2}],outputs:[{id:'tool',quantity:1}]}]});
 assert.equal(plan.plans[0].batches,2);
 const labor=matchLaborMarket({workers:[{id:'worker',hours:4,minWage:2,skills:['smith']}],employers:[{id:'shop',budget:20,hours:4}],offers:[{id:'job',worker:'worker',employer:'shop',hours:4,wage:2,requires:['smith']}]});
 const output=productionTick({inventory:[{id:'ore',quantity:4}],recipes:[{id:'forge',batches:Math.floor(labor.contracts[0].hours/2),inputs:[{id:'ore',quantity:2}],outputs:[{id:'tool',quantity:1}]}]});
 const payments=settleTreasury({accounts:[{id:'shop',cash:20},{id:'worker',cash:0},{id:'town',cash:20}],obligations:[{id:'pay',from:'shop',to:'worker',amount:8},{id:'tax',from:'worker',to:'town',amount:2,priority:-1}]});
 const account=id=>payments.accounts.find(a=>a.id===id).cash;
 const trade=settleRegionalTrade({accounts:[{id:'shop',cash:account('shop'),goods:[{id:'tool',stock:output.inventory.find(x=>x.id==='tool').quantity,reserve:0,target:0,ask:10,bid:0}]},{id:'town',cash:account('town'),goods:[{id:'tool',stock:0,reserve:0,target:2,ask:0,bid:10}]}],links:[{seller:'shop',buyer:'town',carrier:'shop',good:'tool',freight:0,capacity:2}]});
 assert.equal(trade.trades[0].quantity,2);
 const maintenance=performMaintenance({assets:[{id:'road',condition:.5,level:1,capacity:10}],inventory:[{id:'tool',quantity:2}],orders:[{id:'repair',asset:'road',kind:'repair',remaining:2,labor:1,gain:.2,materials:[{id:'tool',quantity:1}]}],labor:2});
 near(maintenance.assets[0].condition,.9);assert.equal(maintenance.inventory[0].quantity,0);assert.equal(trade.accounts.reduce((s,a)=>s+a.cash,0)+account('worker'),40);
});
