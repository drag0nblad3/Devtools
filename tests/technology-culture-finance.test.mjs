import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceResearch} from '../lib/research-progress.mjs';
import {adoptTechnology} from '../lib/technology-adoption.mjs';
import {evaluateEnterprises} from '../lib/enterprise-lifecycle.mjs';
import {transitionHouseholds} from '../lib/household-transitions.mjs';
import {settleCredit} from '../lib/credit-contracts.mjs';
import {advanceMessages} from '../lib/local-message-network.mjs';
import {updateLocalBeliefs} from '../lib/local-belief-updates.mjs';
import {chooseAffiliations} from '../lib/tradition-affiliation.mjs';
import {holdCommunityPractices} from '../lib/community-practices.mjs';
import {branchTraditions} from '../lib/tradition-branches.mjs';
import {runExperiments} from '../lib/experimental-discovery.mjs';
import {formEnterprises} from '../lib/enterprise-formation.mjs';
import {financialPositions} from '../lib/financial-position.mjs';
import {receiveAndForward} from '../lib/message-inbox.mjs';
test('research consumes work and stock; prerequisites do not unlock in the same step',()=>{
 const projects=[{id:'a',tech:'smelting',units:2,progress:0,hours:2,requires:[],materials:[{id:'ore',quantity:1}]},{id:'b',tech:'steel',units:1,progress:0,hours:1,requires:['smelting'],materials:[]}];
 const r=advanceResearch({known:[],projects,inventory:[{id:'ore',quantity:2}],hours:5});
 assert.deepEqual(r.completed,['smelting']);assert.equal(r.hoursLeft,1);assert.equal(r.inventory[0].quantity,0);assert.equal(r.projects[1].status,'prerequisite');
 const b=advanceResearch({known:r.known,projects:r.projects,inventory:r.inventory,hours:r.hoursLeft});assert.deepEqual(b.completed,['steel']);
});
test('technical knowledge alone cannot install equipment without its resources',()=>{
 const a={known:['mill'],assets:[{id:'shop',tech:[]}],orders:[{id:'install',asset:'shop',tech:'mill',hours:2,materials:[{id:'wood',quantity:3}]}],hours:2};
 const blocked=adoptTechnology({...a,inventory:[]});assert.equal(blocked.receipts[0].status,'resources');assert.equal(blocked.hoursLeft,2);
 const done=adoptTechnology({...a,inventory:[{id:'wood',quantity:3}]});assert.deepEqual(done.assets[0].tech,['mill']);assert.equal(done.inventory[0].quantity,0);
});
test('business expansion and distress depend on sustained observations',()=>{
 const policy={distressTicks:2,expansionTicks:2,marginThreshold:2,minimumReserve:5};
 const initial={id:'shop',state:'active',cash:10,revenue:8,expenses:3,unmetDemand:4};
 const a=evaluateEnterprises({businesses:[initial],policy});assert.equal(a.proposals.length,0);
 const b=evaluateEnterprises({businesses:a.businesses,policy});assert.equal(b.proposals[0].kind,'expand');
 let c=b.businesses.map(x=>({...x,revenue:0}));for(let i=0;i<2;i++)c=evaluateEnterprises({businesses:c,policy}).businesses;
 assert.equal(c[0].state,'distressed');
});
test('household transfers preserve unique individuals and require consent',()=>{
 const households=[{id:'a',members:['p','q'],capacity:4,cash:10},{id:'b',members:[],capacity:1,cash:0}];
 const r=transitionHouseholds({households,requests:[{id:'no',from:'a',to:'b',members:['p'],consent:false},{id:'yes',from:'a',to:'b',members:['q'],consent:true},{id:'full',from:'a',to:'b',members:['p'],consent:true}]});
 assert.deepEqual(r.receipts.map(x=>x.status),['not_consented','moved','capacity']);assert.deepEqual(r.households.map(h=>h.members),[['p'],['q']]);assert.equal(r.households[0].cash,10);
});
test('loan origination transfers existing cash; interest accrues with fractional carry',()=>{
 const a=settleCredit({accounts:[{id:'a',cash:100,reserve:20},{id:'b',cash:0}],loans:[],offers:[{id:'l',lender:'a',borrower:'b',principal:50,rateBps:100,accepted:true}]});
 assert.deepEqual(a.accounts.map(x=>x.cash),[50,50]);
 const b=settleCredit({accounts:a.accounts,loans:a.loans});assert.equal(b.loans[0].carry,5000);assert.equal(b.loans[0].interest,0);
 const c=settleCredit({accounts:b.accounts,loans:b.loans,payments:[{id:'p',loan:'l',amount:11}]});
 assert.equal(c.receipts[0].interest,1);assert.equal(c.loans[0].principal,40);assert.equal(c.accounts.reduce((s,x)=>s+x.cash,0),100);
});
test('communication respects bandwidth, delay, expiry and explicit forwarding',()=>{
 const agents=['a','b','c'],links=[{from:'a',to:'b',capacity:1,delay:2},{from:'b',to:'c',capacity:1,delay:1}];
 const messages=[{id:'x',from:'a',to:'b',topic:'tool',payload:'new design',units:1,expires:4},{id:'y',from:'a',to:'b',topic:'other',payload:'later',units:1,expires:1}];
 const a=advanceMessages({agents,links,messages,tick:0});assert.equal(a.starts,1);
 const b=advanceMessages({agents,links,messages:a.pending,tick:1});assert.equal(b.receipts[0].id,'y');assert.equal(b.receipts[0].status,'expired');
 const c=advanceMessages({agents,links,messages:b.pending,tick:2});assert.deepEqual(c.delivered.map(m=>m.to),['b']);assert.equal(c.pending.length,0);
});
test('private reports are weighted by local trust and reject expired information',()=>{
 const opts={beliefs:[],reports:[{id:'x',source:'a',topic:'claim',claim:1,reliability:1,observed:0,expires:4},{id:'y',source:'c',topic:'claim',claim:0,reliability:1,observed:0,expires:4},{id:'z',source:'a',topic:'old',claim:1,reliability:1,observed:0,expires:1}],trust:[{source:'a',weight:.5}],tick:2};
 const a=updateLocalBeliefs(opts);assert.equal(a.beliefs[0].confidence,.75);assert.equal(a.beliefs.length,1);assert.deepEqual(a.receipts.map(x=>x.status),['accepted','untrusted','expired']);
});
test('affiliation is voluntary and includes unaffiliated people',()=>{
 const r=chooseAffiliations({people:[{id:'a',affiliation:null,attachment:.1,switchCost:.1},{id:'b',affiliation:null,attachment:0,switchCost:0}],traditions:[{id:'t',capacity:1}],offers:[{id:'no',person:'b',tradition:'t',preference:1,consents:false,eligible:true},{id:'yes',person:'a',tradition:'t',preference:.8,consents:true,eligible:true}]});
 assert.deepEqual(r.people.map(p=>p.affiliation),['t',null]);assert.equal(r.traditions[0].count,1);
});
test('communal practices respect shared venue, personal hours and material bills',()=>{
 const r=holdCommunityPractices({people:[{id:'a',hours:2},{id:'b',hours:2}],venues:[{id:'hall',seats:2,hours:2}],inventory:[{id:'food',quantity:3}],events:[{id:'meal',venue:'hall',practice:'feast',hours:2,minimum:2,willing:['a','b'],materials:[{id:'food',fixed:1,perAttendee:1}]},{id:'second',venue:'hall',practice:'study',hours:1,minimum:1,willing:['a'],materials:[]}]});
 assert.deepEqual(r.receipts.map(x=>x.status),['held','unmet']);assert.equal(r.inventory[0].quantity,0);assert.equal(r.people[0].hours,0);
});
test('tradition branches preserve provenance and do not automatically convert people',()=>{
 const r=branchTraditions({traditions:[{id:'a',parents:[],traits:['study'],founded:0}],proposals:[{id:'reform',newId:'b',parents:['a'],traits:['study','service'],founded:2,support:4,minimum:3,approved:true}]});
 assert.equal(r.added,1);assert.deepEqual(r.traditions[1].parents,['a']);assert.equal(r.traditions[0].traits.length,1);
 assert.throws(()=>branchTraditions({traditions:[{id:'a',parents:['b'],traits:[],founded:0},{id:'b',parents:['a'],traits:[],founded:0}],proposals:[]}));
});
test('a financed research project creates knowledge that travels locally before installation',()=>{
 const money=settleCredit({accounts:[{id:'patron',cash:20},{id:'lab',cash:0}],loans:[],offers:[{id:'loan',lender:'patron',borrower:'lab',principal:10,rateBps:0,accepted:true}]});
 assert.equal(money.accounts[1].cash,10);
 const research=advanceResearch({known:[],projects:[{id:'r',tech:'pump',units:1,progress:0,hours:2,requires:[],materials:[{id:'metal',quantity:1}]}],inventory:[{id:'metal',quantity:1}],hours:2});assert.deepEqual(research.known,['pump']);
 const opts={agents:['lab','mill'],links:[{from:'lab',to:'mill',capacity:1,delay:2}]};
 const a=advanceMessages({...opts,tick:0,messages:[{id:'design',from:'lab',to:'mill',topic:'pump',payload:'design',units:1,expires:5}]});
 const b=advanceMessages({...opts,tick:2,messages:a.pending});assert.equal(b.delivered[0].topic,'pump');
 const installed=adoptTechnology({known:b.delivered.map(m=>m.topic),assets:[{id:'mill',tech:[]}],orders:[{id:'i',asset:'mill',tech:'pump',hours:2,materials:[{id:'metal',quantity:1}]}],inventory:[{id:'metal',quantity:1}],hours:2});assert.equal(installed.receipts[0].status,'installed');
});

test('experiments spend resources even on failure and stop on discovery',()=>{
 const opts={known:[],experiments:[{id:'a',tech:'bad',requires:[],trials:2,hours:1,chance:0,materials:[{id:'ore',quantity:1}]},{id:'b',tech:'good',requires:[],trials:4,hours:1,chance:1,materials:[{id:'ore',quantity:1}]}],inventory:[{id:'ore',quantity:5}],hours:5,seed:17,sessionId:'day1'};
 const r=runExperiments(opts);assert.deepEqual(r,runExperiments(opts));assert.deepEqual(r.known,['good']);assert.deepEqual(r.receipts.map(x=>x.trials),[2,1]);assert.equal(r.inventory[0].quantity,2);
});
test('business formation conserves cash and capital goods, respecting owner consent',()=>{
 const owners=[{id:'a',cash:10,reserve:4,goods:[{id:'tool',quantity:2}]},{id:'b',cash:5,goods:[]}];
 const r=formEnterprises({owners,businesses:[],proposals:[{id:'p',business:'shop',kind:'forge',minimumCash:5,contributions:[{owner:'a',cash:5,shares:5,goods:[{id:'tool',quantity:2}],consents:true},{owner:'b',cash:1,shares:1,goods:[],consents:true}]}]});
 assert.equal(r.founded[0].cash,6);assert.equal(r.owners.reduce((s,o)=>s+o.cash,0)+r.founded[0].cash,15);assert.equal(r.owners[0].goods[0].quantity,0);assert.equal(r.founded[0].goods[0].quantity,2);
});
test('financial positions balance receivables and debts without duplicating cash',()=>{
 const r=financialPositions({accounts:[{id:'a',cash:50},{id:'b',cash:50}],loans:[{id:'l',lender:'a',borrower:'b',principal:50,interest:2}],valuations:[{id:'shop',owner:'b',value:20}]});
 assert.equal(r[0].netWorth,102);assert.equal(r[1].netWorth,18);assert.equal(r.reduce((s,a)=>s+a.netWorth,0),120);
});
test('local inbox deduplicates origin across multiple paths and bounds forwarding hops',()=>{
 const m={id:'hop1',originId:'root',from:'a',to:'b',topic:'idea',payload:'design',expires:8,hops:2,units:1};
 const r=receiveAndForward({agent:'b',inbox:[],delivered:[m,{...m,id:'hop2',from:'c'}],neighbors:['a','c','d'],tick:2});
 assert.equal(r.accepted.length,1);assert.equal(r.duplicate,1);assert.deepEqual(r.forwards.map(x=>[x.to,x.hops]),[['c',1],['d',1]]);
 const next=receiveAndForward({agent:'b',inbox:r.inbox,delivered:[m],neighbors:['a','c','d'],tick:3});assert.equal(next.duplicate,1);assert.equal(next.forwards.length,0);
});
