import {test} from 'node:test';
import assert from 'node:assert/strict';
import {transactLand} from '../lib/land-tenure.mjs';
import {planParcelDevelopment} from '../lib/parcel-development.mjs';
import {reviseCharters} from '../lib/institution-charters.mjs';
import {assessAgreements} from '../lib/agreement-compliance.mjs';
import {clearCreditNetwork} from '../lib/credit-clearing.mjs';
import {appendHistory} from '../lib/historical-records.mjs';
import {maintainArchives} from '../lib/archive-preservation.mjs';
import {evolveCulture} from '../lib/cultural-divergence.mjs';
import {harvestRenewables} from '../lib/renewable-harvest.mjs';
import {updateOpportunityMemory} from '../lib/local-opportunity-memory.mjs';
test('land sale and lease conserve cash, titles, and authority',()=>{
 const r=transactLand({parcels:[{id:'p',owner:'a'}],accounts:[{id:'a',cash:0},{id:'b',cash:10},{id:'c',cash:10}],tick:0,orders:[{id:'lease',parcel:'p',seller:'a',buyer:'b',kind:'lease',until:3,price:4,accepted:true},{id:'sale',parcel:'p',seller:'a',buyer:'c',kind:'sale',price:5,accepted:true}]});
 assert.equal(r.receipts[1].status,'encumbered');assert.equal(r.parcels[0].lease.tenant,'b');
 const s=transactLand({parcels:r.parcels,accounts:r.accounts,tick:3,orders:[{id:'sale',parcel:'p',seller:'a',buyer:'c',kind:'sale',price:5,accepted:true}]});
 assert.equal(s.parcels[0].owner,'c');assert.equal(s.accounts.reduce((n,a)=>n+a.cash,0),20);
});
test('parcel development competes for land and service reservations',()=>{
 const r=planParcelDevelopment({parcels:[{id:'p',controller:'a',area:10,used:0,uses:['home'],service:5,committedService:0}],proposals:[{id:'first',parcel:'p',actor:'a',use:'home',area:6,service:4,approved:true,priority:2},{id:'second',parcel:'p',actor:'a',use:'home',area:3,service:2,approved:true}]});
 assert.deepEqual(r.receipts.map(x=>x.status),['reserved','service']);assert.equal(r.parcels[0].used,6);
});
test('institutions cannot dissolve while obligations or holdings remain',()=>{
 const i={id:'i',kind:'guild',state:'active',members:0,assets:0,cash:0,liabilities:3,rules:[]};
 const p={id:'d',institution:'i',kind:'dissolve',support:3,required:2,authorized:true,rules:[]};
 assert.equal(reviseCharters({institutions:[i],proposals:[p]}).receipts[0].status,'unsettled');
 assert.equal(reviseCharters({institutions:[{...i,liabilities:0}],proposals:[p]}).institutions[0].state,'dissolved');
});
test('agreement unknown evidence differs from breach',()=>{
 const agreements=[{id:'a',clauses:[{id:'c',party:'p',metric:'stock',min:3,max:10}]}];
 assert.equal(assessAgreements({agreements,observations:[]}).results[0].status,'unknown');
 assert.equal(assessAgreements({agreements,observations:[{party:'p',metric:'stock',value:2}]}).results[0].status,'breach');
});
test('credit clearing propagates shortfalls and conserves opening money',()=>{
 const accounts=[{id:'a',cash:5},{id:'b',cash:0},{id:'c',cash:0}],claims=[{id:'a',from:'a',to:'b',amount:10},{id:'b',from:'b',to:'c',amount:10}];
 const r=clearCreditNetwork({accounts,claims});assert.deepEqual(r.receipts.map(c=>c.paid),[5,5]);assert.deepEqual(r.accounts.map(a=>a.cash),[0,0,5]);
 assert.equal(clearCreditNetwork({accounts,claims,maxRounds:1}).accounts,null);
});
test('credit clearing uses least funded fixed point and stable claim priority',()=>{
 const accounts=[{id:'a',cash:0},{id:'b',cash:0},{id:'c',cash:0}],claims=[{id:'a',from:'a',to:'b',amount:5},{id:'b',from:'b',to:'a',amount:5}];
 assert.deepEqual(clearCreditNetwork({accounts,claims}).receipts.map(c=>c.paid),[0,0]);
 const r=clearCreditNetwork({accounts:[{...accounts[0],cash:6},...accounts.slice(1)],claims:[{id:'z',from:'a',to:'c',amount:5},{id:'a',from:'a',to:'b',amount:5}]});
 assert.deepEqual(r.receipts.map(c=>c.paid),[1,5]);
});
test('history preserves causal order, detects replay and missing parents',()=>{
 const e={id:'a',tick:1,kind:'birth',actors:['p'],causes:[],summary:'born'};
 const r=appendHistory({records:[],events:[e,{...e,id:'b',tick:2,causes:['a']},e,{...e,id:'c',causes:['missing']}]});
 assert.deepEqual(r.receipts.map(x=>x.status),['recorded','recorded','duplicate','missing_cause']);
});
test('archive maintenance consumes stock, and decay can make a record unreadable',()=>{
 const archives=[{id:'a',condition:1,threshold:.8,decay:Math.log(2)}];
 const a=maintainArchives({archives,orders:[],inventory:[],hours:0});assert.equal(a.archives[0].readable,false);
 const b=maintainArchives({archives,orders:[{id:'r',archive:'a',hours:2,gain:.4,materials:[{id:'paper',quantity:1}]}],inventory:[{id:'paper',quantity:1}],hours:2});
 assert.equal(b.archives[0].readable,true);assert.equal(b.inventory[0].quantity,0);
});
test('culture uses opening traits; isolated communities do not receive contacts',()=>{
 const communities=[{id:'a',traits:[{id:'x',frequency:1}]},{id:'b',traits:[]},{id:'c',traits:[]}];
 const r=evolveCulture({communities,contacts:[{id:'ab',from:'a',to:'b',trait:'x',weight:.5},{id:'bc',from:'b',to:'c',trait:'x',weight:1}]});
 assert.equal(r.communities[1].traits[0].frequency,.5);assert.equal(r.communities[2].traits[0].frequency,0);
});
test('renewable harvest accounts for growth, stock, reserve, and labor',()=>{
 const r=harvestRenewables({stocks:[{id:'forest',stock:10,capacity:20,growth:Math.log(2)}],requests:[{id:'cut',stock:'forest',quantity:20,hours:2,reserve:4}],hours:12});
 assert.equal(r.stocks[0].regenerated,5);assert.equal(r.receipts[0].quantity,6);assert.equal(r.stocks[0].stock,9);assert.equal(r.hoursLeft,0);
});
test('local opportunity memory rejects stale observations and preserves unknowns',()=>{
 const r=updateOpportunityMemory({memory:[{id:'trade',estimate:10,samples:1,updated:2}],observations:[{id:'old',opportunity:'trade',value:99,observed:1},{id:'new',opportunity:'trade',value:2,observed:3}],tick:3,learning:.5});
 assert.equal(r.memory[0].estimate,6);assert.deepEqual(r.receipts.map(x=>x.status),['stale','learned']);
});
