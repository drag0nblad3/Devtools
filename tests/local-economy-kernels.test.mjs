import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearLocalMarket} from '../lib/local-market-clearing.mjs';
import {advanceProductionJobs} from '../lib/production-jobs.mjs';
import {liquidateBusiness} from '../lib/business-liquidation.mjs';
import {assessTaxes} from '../lib/tax-assessment.mjs';
import {allocateHousing} from '../lib/housing-allocation.mjs';
import {decideCollectively} from '../lib/collective-decisions.mjs';
import {forecastProductionInputs} from '../lib/production-input-forecast.mjs';
import {accumulateHistory} from '../lib/historical-aggregates.mjs';
import {distributeDividends} from '../lib/dividend-distribution.mjs';
import {summarizeCashflows} from '../lib/cashflow-history.mjs';
test('local market respects contact, limit prices, reserves and shared stock',()=>{
 const accounts=[{id:'a',cash:12,reserve:2,goods:[]},{id:'b',cash:12,goods:[]},{id:'s',cash:0,goods:[{id:'food',quantity:7,reserve:2}]},{id:'hidden',cash:0,goods:[{id:'food',quantity:20}]}];
 const orders=[{id:'sell',actor:'s',good:'food',kind:'sell',price:2,quantity:7},{id:'hidden',actor:'hidden',good:'food',kind:'sell',price:1,quantity:20},{id:'a',actor:'a',good:'food',kind:'buy',price:3,quantity:4,priority:1},{id:'b',actor:'b',good:'food',kind:'buy',price:3,quantity:4}];
 const r=clearLocalMarket({accounts,orders,contacts:[{buyer:'a',seller:'s'},{buyer:'b',seller:'s'}]});
 assert.deepEqual(r.receipts.map(x=>[x.buyer,x.quantity,x.cost]),[['a',4,8],['b',1,2]]);assert.equal(r.accounts.reduce((s,a)=>s+a.cash,0),24);assert.equal(r.accounts[2].goods[0].quantity,2);
});
test('goods received during clearing cannot be resold from opening stock',()=>{
 const r=clearLocalMarket({accounts:[{id:'a',cash:0,goods:[{id:'x',quantity:1}]},{id:'b',cash:2,goods:[]},{id:'c',cash:2,goods:[]}],orders:[{id:'s',actor:'a',good:'x',kind:'sell',price:1,quantity:1},{id:'b',actor:'b',good:'x',kind:'buy',price:1,quantity:1,priority:1},{id:'resell',actor:'b',good:'x',kind:'sell',price:2,quantity:1},{id:'c',actor:'c',good:'x',kind:'buy',price:2,quantity:1}],contacts:[{buyer:'b',seller:'a'},{buyer:'c',seller:'b'}]});
 assert.equal(r.receipts.length,1);
});
test('production jobs consume inputs immediately, produce only on completion and preserve station occupancy',()=>{
 const stations=[{id:'s',hours:2}],order={id:'a',station:'s',hours:2,duration:2,inputs:[{id:'ore',quantity:2}],outputs:[{id:'tool',quantity:1}]};
 const a=advanceProductionJobs({inventory:[{id:'ore',quantity:4}],jobs:[],orders:[order],stations,tick:0});assert.equal(a.inventory[0].quantity,2);assert.equal(a.jobs[0].finish,2);
 const b=advanceProductionJobs({inventory:a.inventory,jobs:a.jobs,orders:[{...order,id:'b'}],stations,tick:1});assert.equal(b.receipts[0].status,'busy');assert.equal(b.completed.length,0);
 const c=advanceProductionJobs({inventory:b.inventory,jobs:b.jobs,orders:[{...order,id:'b'}],stations,tick:2});assert.deepEqual(c.completed,['a']);assert.equal(c.receipts[0].status,'busy');assert.equal(c.inventory.find(g=>g.id==='tool').quantity,1);
});
test('liquidation blocks unsettled firms and splits exact residual cash and goods',()=>{
 const business={id:'s',state:'active',cash:11,liabilities:1,activeJobs:0,goods:[{id:'tool',quantity:3}]},owners=[{id:'a',shares:1},{id:'b',shares:1}];
 assert.equal(liquidateBusiness({business,owners,approved:true}).status,'unsettled');
 const r=liquidateBusiness({business:{...business,liabilities:0},owners,approved:true});assert.deepEqual(r.distributions.map(x=>x.cash),[6,5]);assert.equal(r.distributions.reduce((s,d)=>s+d.goods[0].quantity,0),3);assert.equal(r.business.cash,0);
});
test('tax assessment applies marginal rates and exact aggregate rounding',()=>{
 const r=assessTaxes({bases:[{id:'a',income:100,deduction:10},{id:'b',income:20}],allowance:10,brackets:[{upTo:20,rateBps:1000},{upTo:60,rateBps:2000},{upTo:null,rateBps:3000}]});
 assert.deepEqual(r,[{id:'a',taxable:80,assessed:16},{id:'b',taxable:10,assessed:1}]);
});
test('housing contracts respect incumbent occupancy and suitability',()=>{
 const units=[{id:'a',capacity:3,rent:4,occupant:'h1',until:3,habitable:true},{id:'b',capacity:2,rent:3,occupant:null,until:0,habitable:true}];
 const households=[{id:'h1',people:2,budget:8},{id:'h2',people:2,budget:5},{id:'h3',people:3,budget:5}];
 const r=allocateHousing({units,households,tick:2,requests:[{id:'wrong',household:'h3',unit:'b',term:2,preference:3,accepted:true},{id:'good',household:'h2',unit:'b',term:2,preference:2,accepted:true},{id:'incumbent',household:'h3',unit:'a',term:2,preference:1,accepted:true}]});
 assert.deepEqual(r.receipts.map(x=>x.status),['unsuitable','allocated','occupied']);assert.deepEqual(r.unhoused,['h3']);
});
test('collective decisions respect quorum, abstentions and weighted approval',()=>{
 const p={id:'p',voters:[{id:'a',weight:2},{id:'b',weight:1},{id:'c',weight:1}],quorumBps:7500,approvalBps:6600};
 const votes=[{id:'a',proposal:'p',voter:'a',choice:'yes'},{id:'b',proposal:'p',voter:'b',choice:'no'}];
 assert.equal(decideCollectively({proposals:[p],ballots:votes})[0].approved,true);assert.equal(decideCollectively({proposals:[p],ballots:votes.slice(0,1)})[0].approved,false);
});
test('production bills net opening stock once across dependent recipes and reject cycles',()=>{
 const r=forecastProductionInputs({demands:[{id:'tool',quantity:3},{id:'metal',quantity:1}],stock:[{id:'metal',quantity:2},{id:'ore',quantity:1}],recipes:[{output:'tool',quantity:1,inputs:[{id:'metal',quantity:2}]},{output:'metal',quantity:2,inputs:[{id:'ore',quantity:3}]}]});
 assert.deepEqual(r.orders.map(x=>[x.id,x.batches]),[['metal',3],['tool',3]]);assert.deepEqual(r.shortages,[{id:'ore',quantity:8}]);
 assert.equal(forecastProductionInputs({demands:[],stock:[],recipes:[{output:'a',quantity:1,inputs:[{id:'b',quantity:1}]},{output:'b',quantity:1,inputs:[{id:'a',quantity:1}]}]}).status,'cycle');
});
test('history buckets compose across incremental batches and expose exhausted budget',()=>{
 const samples=[{id:'a',tick:0,value:4},{id:'a',tick:2,value:2},{id:'a',tick:3,value:9}];const a=accumulateHistory({samples,width:3}),b=accumulateHistory({samples:samples.slice(0,1),width:3}),c=accumulateHistory({buckets:b.buckets,samples:samples.slice(1),width:3});
 assert.deepEqual(a.buckets,c.buckets);assert.deepEqual(a.buckets[0],{id:'a',start:0,count:2,sum:6,min:2,max:4});assert.equal(accumulateHistory({samples,width:3,maxBuckets:1}).omitted,1);
});
test('dividends respect working capital and exact ownership weights',()=>{
 const r=distributeDividends({accounts:[{id:'firm',cash:13,reserve:4},{id:'a',cash:0},{id:'b',cash:0}],holdings:[{firm:'firm',owner:'a',shares:1},{firm:'firm',owner:'b',shares:1}],orders:[{id:'d',firm:'firm',amount:20,approved:true}]});
 assert.deepEqual(r.accounts.map(x=>x.cash),[4,5,4]);assert.equal(r.receipts[0].status,'partial');assert.equal(r.receipts[0].paid,9);
});
test('cashflow history checks per-account residuals and category totals',()=>{
 const r=summarizeCashflows({opening:[{id:'a',cash:10},{id:'b',cash:0}],closing:[{id:'a',cash:7},{id:'b',cash:3}],transfers:[{id:'t',from:'a',to:'b',kind:'wage',paid:3}]});
 assert.equal(r.balanced,true);assert.equal(r.accounts[0].net,-3);assert.equal(r.accounts[1].categories[0].income,3);
 assert.equal(summarizeCashflows({opening:[{id:'a',cash:10}],closing:[{id:'a',cash:9}],transfers:[]}).balanced,false);
});
