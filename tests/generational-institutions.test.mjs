import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceLifeCourse} from '../lib/life-course.mjs';
import {distributeEstates} from '../lib/estate-distribution.mjs';
import {exchangeOwnership} from '../lib/ownership-exchange.mjs';
import {advanceObligations} from '../lib/scheduled-obligations.mjs';
import {resolveDebt} from '../lib/debt-resolution.mjs';
import {budgetInstitution} from '../lib/institution-budgets.mjs';
import {assignSuccessors} from '../lib/role-succession.mjs';
import {enumerateOccurrences} from '../lib/recurring-calendar.mjs';
import {updateMemberships} from '../lib/plural-affiliations.mjs';
import {retainKnowledge} from '../lib/knowledge-retention.mjs';
import {enumerateDesigns} from '../lib/design-combinations.mjs';
import {fundInstitutions} from '../lib/patronage-funding.mjs';
import {planPilgrimages} from '../lib/pilgrimage-planning.mjs';
import {generateTraditions} from '../lib/procedural-traditions.mjs';
import {updateRelationships} from '../lib/relationship-history.mjs';
import {holdCommunityPractices} from '../lib/community-practices.mjs';
import {settleTreasury} from '../lib/treasury-transfers.mjs';
test('life course preserves identity, death records and newborn age',()=>{
 const people=[{id:'a',age:17,alive:true},{id:'b',age:70,alive:true}],stages=[{id:'child',age:0},{id:'adult',age:18}];
 const r=advanceLifeCourse({people,stages,ticks:2,deaths:[{id:'d',person:'b',cause:'age'}],births:[{id:'birth',person:'c',parents:['a'],household:'home'}]});
 assert.equal(r.people[0].stage,'adult');assert.equal(r.people[1].alive,false);assert.equal(r.people[1].age,70);assert.equal(r.people[2].age,0);assert.equal(r.people.filter(p=>p.alive).length,2);
});
test('estate distribution conserves indivisible stock and cannot be repeated',()=>{
 const r=distributeEstates({estates:[{id:'e',cleared:true,goods:[{id:'cash',quantity:11},{id:'tool',quantity:1}]}],distributions:[{id:'x',estate:'e',approved:true,heirs:[{id:'b',weight:1},{id:'a',weight:1}]},{id:'y',estate:'e',approved:true,heirs:[{id:'a',weight:1}]}]});
 assert.equal(r.receipts[1].status,'already_distributed');assert.deepEqual(r.receipts[0].allocations.map(x=>[x.heir,x.goods]),[['b',[{id:'cash',quantity:5}]],['a',[{id:'cash',quantity:6},{id:'tool',quantity:1}]]]);assert.ok(r.estates[0].goods.every(g=>g.quantity===0));
});
test('share exchange conserves cash and equity, respecting reserve and consent',()=>{
 const r=exchangeOwnership({accounts:[{id:'a',cash:0},{id:'b',cash:20,reserve:5}],holdings:[{firm:'shop',owner:'a',shares:10}],orders:[{id:'x',firm:'shop',seller:'a',buyer:'b',shares:4,price:3,accepted:true},{id:'y',firm:'shop',seller:'a',buyer:'b',shares:2,price:3,accepted:true}]});
 assert.deepEqual(r.accounts.map(a=>a.cash),[12,8]);assert.equal(r.holdings.reduce((s,h)=>s+h.shares,0),10);assert.equal(r.receipts[1].status,'cash');
});
test('obligations catch up elapsed installments, track arrears and avoid duplicate accrual',()=>{
 const contracts=[{id:'rent',from:'a',to:'b',amount:3,interval:2,nextDue:2,arrears:0,remaining:4,grace:3,oldestUnpaid:null}];
 const a=advanceObligations({contracts,tick:6});assert.equal(a.due[0].amount,9);assert.equal(a.due[0].delinquent,true);assert.equal(a.dueCount,3);
 const partial=advanceObligations({contracts:a.contracts,tick:6,payments:[{id:'partial',contract:'rent',paid:6}]});assert.equal(partial.contracts[0].oldestUnpaid,6);assert.equal(partial.due[0].delinquent,false);
 const b=advanceObligations({contracts:a.contracts,tick:6,payments:[{id:'p',contract:'rent',paid:9}]});assert.equal(b.due.length,0);assert.equal(b.dueCount,0);
 assert.equal(advanceObligations({contracts,tick:6,maxDue:2}).status,'budget');
});
test('debt resolution needs authorization and property ownership',()=>{
 const loans=[{id:'l',lender:'a',borrower:'b',principal:10,interest:2,carry:4000}],assets=[{id:'cart',owner:'b'}];
 const r=resolveDebt({loans,assets,orders:[{id:'no',loan:'l',asset:'cart',amount:12,approved:false},{id:'yes',loan:'l',asset:'cart',amount:12,approved:true}]});
 assert.equal(r.receipts[0].status,'not_approved');assert.equal(r.assets[0].owner,'a');assert.equal(r.loans[0].principal,0);assert.equal(r.loans[0].interest,0);assert.equal(r.loans[0].carry,0);
});
test('institution reserves compete for physical stock and cash',()=>{
 const r=budgetInstitution({cash:20,reserve:5,inventory:[{id:'grain',quantity:5}],programs:[{id:'aid',units:3,cash:4,priority:2,materials:[{id:'grain',quantity:1}]},{id:'festival',units:3,cash:3,priority:1,materials:[{id:'grain',quantity:1}]}]});
 assert.deepEqual(r.reservations.map(x=>x.units),[3,1]);assert.equal(r.uncommittedCash,0);assert.equal(r.uncommittedStock[0].quantity,1);
});
test('role succession retains incumbents and fills expired seats once',()=>{
 const r=assignSuccessors({tick:5,roles:[{id:'leader',holder:'a',until:5,term:4,priority:2},{id:'teacher',holder:'b',until:6,term:4},{id:'helper',holder:null,until:0,term:4}],candidates:[{id:'x',role:'leader',person:'b',eligible:true,willing:true,score:10},{id:'y',role:'leader',person:'c',eligible:true,willing:true,score:8},{id:'z',role:'helper',person:'c',eligible:true,willing:true,score:9}]});
 assert.deepEqual(r.roles.map(x=>x.holder),['c','b',null]);assert.equal(r.roles[0].until,9);
});
test('calendar windows compose without duplicate occurrences',()=>{
 const rules=[{id:'f',kind:'festival',start:2,period:3,end:11},{id:'m',kind:'meeting',start:0,period:2,end:null}];
 const a=enumerateOccurrences({rules,from:0,to:12}),b=enumerateOccurrences({rules,from:0,to:6}),c=enumerateOccurrences({rules,from:6,to:12});
 assert.deepEqual(a.events,[...b.events,...c.events]);assert.equal(a.events.filter(e=>e.rule==='f').length,4);assert.equal(enumerateOccurrences({rules,from:3,to:3}).events.length,0);assert.equal(enumerateOccurrences({rules,from:0,to:12,maxEvents:1}).status,'budget');
});
test('plural memberships support overlapping groups without involuntary switching',()=>{
 const r=updateMemberships({people:[{id:'p',groups:['a'],limit:3}],groups:[{id:'a',capacity:1,excludes:[]},{id:'b',capacity:1,excludes:[]},{id:'c',capacity:1,excludes:['a']}],requests:[{id:'join',person:'p',group:'b',kind:'join',consent:true},{id:'excluded',person:'p',group:'c',kind:'join',consent:true},{id:'stay',person:'p',group:'a',kind:'leave',consent:false}]});
 assert.deepEqual(r.people[0].groups,['a','b']);assert.deepEqual(r.receipts.map(x=>x.status),['changed','incompatible','not_consented']);
});
test('knowledge decay is time-composable, practice and preservation matter',()=>{
 const records=[{owner:'a',topic:'tech',level:1,floor:.2,decay:Math.log(2),practice:0,threshold:.5},{owner:'b',topic:'tech',level:1,floor:0,decay:1,practice:1,threshold:.5}];
 const r=retainKnowledge({records,dt:2});assert.ok(Math.abs(r.records[0].level-.4)<1e-12);assert.equal(r.records[1].level,1);assert.deepEqual(r.changes,[{owner:'a',topic:'tech',known:false}]);
 const next=retainKnowledge({records:retainKnowledge({records}).records});assert.ok(Math.abs(next.records[0].level-r.records[0].level)<1e-12);
});
test('technology designs enumerate only known compatible component combinations',()=>{
 const r=enumerateDesigns({slots:['power','tool'],components:[{id:'a',slot:'power',known:true,value:2},{id:'b',slot:'power',known:false,value:3},{id:'c',slot:'tool',known:true,value:1},{id:'d',slot:'tool',known:true,value:3}],forbidden:[['a','c']]});
 assert.deepEqual(r.designs,[{id:JSON.stringify(['a','d']),components:['a','d'],value:5}]);
});
test('patronage respects reserves and earmarked purposes',()=>{
 const r=fundInstitutions({donors:[{id:'a',cash:10,reserve:4}],institutions:[{id:'hall',funds:[]}],pledges:[{id:'x',donor:'a',institution:'hall',purpose:'education',amount:5,consent:true},{id:'y',donor:'a',institution:'hall',purpose:'aid',amount:3,consent:true}]});
 assert.equal(r.donors[0].cash,4);assert.deepEqual(r.institutions[0].funds,[{purpose:'education',cash:5},{purpose:'aid',cash:1}]);
});
test('pilgrimage proposals respect known options, consent, capacity, time and money',()=>{
 const r=planPilgrimages({travelers:[{id:'a',cash:10,reserve:4,hours:8},{id:'b',cash:10,hours:8}],sites:[{id:'site',capacity:1}],options:[{id:'unknown',person:'a',site:'site',cost:1,hours:1,value:10,willing:true,known:false},{id:'yes',person:'a',site:'site',cost:6,hours:8,value:8,willing:true,known:true},{id:'later',person:'b',site:'site',cost:1,hours:1,value:5,willing:true,known:true}]});
 assert.deepEqual(r.reservations.map(x=>x.id),['yes']);assert.equal(r.sites[0].unreserved,0);
});
test('procedural traditions are deterministic, distinct and constraint-compatible',()=>{
 const opts={categories:['practice','organization'],traits:[{id:'a',category:'practice',weight:1},{id:'b',category:'practice',weight:1},{id:'c',category:'organization',weight:1},{id:'d',category:'organization',weight:1}],forbidden:[['a','c']],count:3,seed:19};
 const r=generateTraditions(opts);assert.equal(r.status,'complete');assert.deepEqual(r,generateTraditions(opts));assert.equal(new Set(r.profiles.map(p=>p.id)).size,3);assert.ok(r.profiles.every(p=>!(p.traits.includes('a')&&p.traits.includes('c'))));
});
test('relationships remain directed and decay only when updated',()=>{
 const r=updateRelationships({relationships:[{from:'a',to:'b',trust:1,affinity:-1,updated:0}],events:[{id:'enc',from:'a',to:'b',trust:0,affinity:1,weight:.5}],tick:1,decay:.5});
 assert.equal(r.relationships[0].trust,.25);assert.equal(r.relationships[0].affinity,.25);assert.equal(r.relationships.length,1);
});
test('calendar, patronage, budgeting and practices compose without double spending',()=>{
 const funded=fundInstitutions({donors:[{id:'a',cash:12}],institutions:[{id:'hall',funds:[]}],pledges:[{id:'gift',donor:'a',institution:'hall',purpose:'aid',amount:8,consent:true}]});
 const cash=funded.institutions[0].funds[0].cash;
 const budget=budgetInstitution({cash,inventory:[{id:'food',quantity:4}],programs:[{id:'meal',units:1,cash:2,priority:1,materials:[{id:'food',quantity:4}]}]});
 const dates=enumerateOccurrences({rules:[{id:'meal',kind:'aid',start:2,period:3,end:null}],from:2,to:3});
 const practice=holdCommunityPractices({people:[{id:'a',hours:1},{id:'b',hours:1}],venues:[{id:'hall',seats:2,hours:1}],inventory:[{id:'food',quantity:4}],events:[{id:dates.events[0].id,venue:'hall',practice:'meal',hours:1,minimum:2,willing:['a','b'],materials:[{id:'food',perAttendee:2}]}]});
 assert.equal(practice.receipts[0].status,'held');assert.equal(practice.inventory[0].quantity,0);
 const payment=settleTreasury({accounts:[{id:'hall',cash},{id:'cook',cash:0}],obligations:[{id:'pay',from:'hall',to:'cook',amount:budget.reservations[0].cash}]});
 assert.equal(payment.accounts[0].cash,6);assert.equal(payment.accounts[1].cash,2);
});
