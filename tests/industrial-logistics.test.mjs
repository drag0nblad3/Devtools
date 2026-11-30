import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceDeliveryContracts} from '../lib/delivery-contracts.mjs';
import {deriveMachineCapacity} from '../lib/machine-capacity.mjs';
import {planCapitalExpansion} from '../lib/capital-expansion.mjs';
import {reserveWarehouse} from '../lib/warehouse-capacity.mjs';
import {planIndustrialWork} from '../lib/industrial-work-planning.mjs';
import {reconcileInventory} from '../lib/inventory-reconciliation.mjs';
import {assessCargoLoss} from '../lib/delivery-risk.mjs';
import {planActorWakes} from '../lib/event-wake-planning.mjs';
import {settleStorage} from '../lib/storage-commitments.mjs';
import {interruptProduction} from '../lib/production-interruptions.mjs';
import {commissionProjects} from '../lib/project-commissioning.mjs';
test('funded purchase escrows cash, dispatch debits goods, arrivals pay only delivered units',()=>{
 const accounts=[{id:'b',cash:40,reserve:5,goods:[]},{id:'s',cash:0,goods:[{id:'ore',quantity:10,reserve:2}]}];
 const opened=advanceDeliveryContracts({accounts,actions:[{id:'open',kind:'open',contract:'c',buyer:'b',seller:'s',good:'ore',quantity:8,price:4,accepted:true}]});
 assert.equal(opened.accounts[0].cash,8);assert.equal(opened.contracts[0].escrow,32);
 const dispatched=advanceDeliveryContracts({...opened,actions:[{id:'send',kind:'dispatch',contract:'c',shipment:'x',quantity:5}]});
 assert.equal(dispatched.accounts[1].goods[0].quantity,5);assert.equal(dispatched.accounts[1].cash,0);assert.equal(dispatched.contracts[0].inTransit,5);
 const arrived=advanceDeliveryContracts({...dispatched,actions:[{id:'arrive',kind:'resolve',shipment:'x',delivered:4,lost:1},{id:'cancel',kind:'cancel',contract:'c'}]});
 assert.equal(arrived.accounts[0].cash,24);assert.equal(arrived.accounts[1].cash,16);assert.equal(arrived.accounts[0].goods[0].quantity,4);assert.equal(arrived.contracts[0].escrow,0);
 const repeated=advanceDeliveryContracts({...arrived,actions:[{id:'again',kind:'resolve',shipment:'x',delivered:4,lost:1}]});
 assert.equal(repeated.receipts[0].status,'already_resolved');assert.deepEqual(repeated.accounts,arrived.accounts);
 assert.throws(()=>advanceDeliveryContracts({...arrived,shipments:[],actions:[]}));
});
test('partial dispatch respects reserve and cancellation never confiscates in-transit goods',()=>{
 const accounts=[{id:'b',cash:20,goods:[]},{id:'s',cash:0,goods:[{id:'g',quantity:5,reserve:2}]}];
 const r=advanceDeliveryContracts({accounts,actions:[{id:'o',kind:'open',contract:'c',buyer:'b',seller:'s',good:'g',quantity:5,price:2,accepted:true},{id:'bad',kind:'dispatch',contract:'c',shipment:'bad',quantity:4},{id:'good',kind:'dispatch',contract:'c',shipment:'good',quantity:3},{id:'stop',kind:'cancel',contract:'c'}]});
 assert.deepEqual(r.receipts.map(x=>x.status),['committed','stock','committed','committed']);assert.equal(r.contracts[0].escrow,6);assert.equal(r.contracts[0].inTransit,3);assert.equal(r.accounts[0].cash,14);
 assert.throws(()=>advanceDeliveryContracts({...r,shipments:[],actions:[]}));
});
test('machine capacity and technology jointly determine eligibility',()=>{
 const r=deriveMachineCapacity({machines:[{id:'a',hours:10,condition:.5,failure:.2,full:.8,tech:['forge']},{id:'b',hours:10,condition:.1,failure:.2,full:.8,tech:['forge']}],requirements:[{id:'x',machine:'a',hours:4,tech:['forge']},{id:'y',machine:'a',hours:4,tech:['mill']}]});
 assert.ok(r.stations[0].hours>=4&&r.stations[0].hours<=5);assert.equal(r.stations[1].hours,0);assert.deepEqual(r.requirements.map(q=>q.eligible),[true,false]);
});
test('capital plans respect known opportunities, utilization, payback and cash reserve',()=>{
 const a={id:'a',cost:20,expectedNet:5,utilization:.9,threshold:.8,unfilled:3,maxPayback:5,known:true};
 const r=planCapitalExpansion({cash:40,reserve:15,proposals:[a,{...a,id:'b',cost:10,known:false},{...a,id:'c',cost:20,expectedNet:1}]});
 assert.deepEqual(r.selected.map(x=>x.id),['a']);assert.equal(r.uncommittedCash,5);assert.deepEqual(r.excluded.map(x=>x.reason),['unknown','payback']);
});
test('warehouse volume allocation competes over opening stock and commitments',()=>{
 const r=reserveWarehouse({warehouses:[{id:'a',capacity:12,occupied:4,reserved:2}],requests:[{id:'x',warehouse:'a',quantity:4,unitVolume:2,priority:1},{id:'y',warehouse:'a',quantity:3,unitVolume:1}]});
 assert.deepEqual(r.receipts.map(x=>x.quantity),[3,0]);assert.equal(r.warehouses[0].reserved,8);
});
test('work planner reserves machines and skilled labor only on feasible orders',()=>{
 const r=planIndustrialWork({stations:[{id:'a',hours:4,busy:false,tags:['mill']},{id:'b',hours:5,busy:false,tags:['mill']}],workers:[{id:'w',hours:3,skills:['smith']}],inventory:[{id:'ore',quantity:5}],orders:[{id:'bad',machineHours:4,workerHours:4,tags:['mill'],skills:['smith'],inputs:[{id:'ore',quantity:2}],priority:2},{id:'ok',machineHours:4,workerHours:3,tags:['mill'],skills:['smith'],inputs:[{id:'ore',quantity:2}],priority:1}]});
 assert.deepEqual(r.receipts.map(x=>x.status),['labor','planned']);assert.equal(r.receipts[1].station,'a');assert.equal(r.workers[0].hours,0);assert.equal(r.uncommittedStock[0].quantity,3);
});
test('stock reconciliation distinguishes custody transfer from loss',()=>{
 const opening=[{owner:'a',good:'ore',quantity:5}],closing=[{owner:'a',good:'ore',quantity:2},{owner:'cargo',good:'ore',quantity:2}];
 const changes=[{id:'ship',from:'a',to:'cargo',good:'ore',quantity:3},{id:'lost',from:'cargo',to:null,good:'ore',quantity:1}];
 assert.equal(reconcileInventory({opening,closing,changes}).balanced,true);assert.equal(reconcileInventory({opening,closing,changes:changes.slice(0,1)}).balanced,false);
});
test('cargo loss is seeded, order-independent and bounded',()=>{
 const shipments=[{id:'x',quantity:50,risk:.2,protection:0},{id:'y',quantity:10,risk:1,protection:1}];
 const a=assessCargoLoss({shipments,seed:4,journeyId:'j'}),b=assessCargoLoss({shipments:shipments.slice().reverse(),seed:4,journeyId:'j'});
 assert.deepEqual(a.receipts,b.receipts.slice().reverse());assert.equal(a.receipts[1].lost,0);assert.equal(a.receipts[0].lost+a.receipts[0].delivered,50);assert.equal(assessCargoLoss({shipments,journeyId:'j',maxUnits:20}).status,'budget');
});
test('actor wakes honor explicit invalidations, priorities and deferred work',()=>{
 const r=planActorWakes({actors:[{id:'a',nextWake:2},{id:'b',nextWake:20,priority:2},{id:'c',nextWake:8}],invalidations:['b'],tick:3,maxReady:1});
 assert.deepEqual(r.ready,['b']);assert.deepEqual(r.deferred,['a']);assert.equal(r.nextTick,3);assert.equal(r.status,'budget');
});
test('persistent storage receipts release unused capacity and reject repeated arrival',()=>{
 const a=settleStorage({warehouses:[{id:'w',capacity:10,occupied:2}],actions:[{id:'r',kind:'reserve',reservation:'x',warehouse:'w',volume:6}]});
 const b=settleStorage({...a,actions:[{id:'a',kind:'receive',reservation:'x',volume:4},{id:'again',kind:'receive',reservation:'x',volume:4}]});
 assert.equal(b.warehouses[0].occupied,6);assert.equal(b.warehouses[0].reserved,0);assert.equal(b.receipts[1].status,'already_closed');
});
test('interruption recovers inputs once and removes output commitment',()=>{
 const a=interruptProduction({jobs:[{id:'x',inputs:[{id:'ore',quantity:5}],outputs:[{id:'metal',quantity:3}]}],inventory:[],orders:[{id:'stop',job:'x',approved:true,recovery:.5},{id:'again',job:'x',approved:true,recovery:.5}]});
 assert.equal(a.jobs.length,0);assert.equal(a.inventory[0].quantity,2);assert.equal(a.receipts[0].waste[0].quantity,3);assert.equal(a.receipts[1].status,'missing');
});
test('commissioning requires completed construction and remembers prior project IDs',()=>{
 const asset={id:'forge',owner:'a',capacity:4,condition:1},requests=[{id:'c',project:'p',asset,approved:true}];
 const p={id:'p',stages:[{}],stage:0,progress:0};
 assert.equal(commissionProjects({assets:[],projects:[p],requests}).receipts[0].status,'incomplete');
 const r=commissionProjects({assets:[],projects:[{...p,stage:1}],requests});assert.equal(r.created,1);
 const b=commissionProjects({assets:r.assets,commissioned:r.commissioned,projects:[{...p,stage:1}],requests});assert.equal(b.receipts[0].status,'already_commissioned');
});
