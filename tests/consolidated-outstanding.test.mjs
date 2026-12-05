import test from "node:test";
import assert from "node:assert/strict";
import {solveContactWrench,contactFrictionRays} from "../lib/contact-wrench-support.mjs";
import {settleRegionalEstate} from "../lib/regional-estate-settlement.mjs";
import {commitRegionalDeathEstate} from "../lib/regional-estate-handoff.mjs";
function verifyWrench(){
 const check=(x,m)=>{if(!x)throw Error(m)};
 const floor=[{id:"left",position:[-1,0,0],maxForce:100,directions:contactFrictionRays({normal:[0,1,0],friction:.5})},{id:"right",position:[1,0,0],maxForce:100,directions:contactFrictionRays({normal:[0,1,0],friction:.5})}];
 const support=solveContactWrench({center:[0,1,0],contacts:floor,force:[10,100,0],torque:[0,0,0],tolerance:.05});check(support.status==="complete",JSON.stringify(support));
 const bad=solveContactWrench({center:[0,1,0],contacts:floor.map(c=>({...c,maxForce:10})),force:[0,100,0],maxIterations:100});check(bad.status==="unresolved","false support");
 const wall=[{id:"lower",position:[0,0,0],maxForce:200,directions:contactFrictionRays({normal:[1,0,0],friction:1,grip:true})},{id:"upper",position:[0,2,0],maxForce:200,directions:contactFrictionRays({normal:[1,0,0],friction:1,grip:true})}];
 const climb=solveContactWrench({center:[.4,1,0],contacts:wall,force:[0,100,0],tolerance:.05});check(climb.status==="complete",JSON.stringify(climb));
 check(solveContactWrench({center:[0,1,0],contacts:floor,force:[0,100,0],maxChecks:0}).status==="budget","budget");
 return {floorError:support.forceError,climbError:climb.forceError};
}
test("bounded wrench support for acceleration and explicit wall grips",verifyWrench);
test("death, debt payment and inheritance conserve exact cross-region stock",()=>{
 const state={world:{revision:0,regions:[{id:"a",mode:"individual",revision:0,changedAt:0,totals:{cash:13},roster:[{id:"dead",pinned:true,weights:{}},{id:"heir",pinned:true,weights:{}}],records:[{id:"dead",values:{cash:11}},{id:"heir",values:{cash:2}}]},{id:"b",mode:"aggregate",revision:0,changedAt:0,totals:{cash:7},roster:[{id:"creditor",pinned:true,weights:{}}],records:[{id:"creditor",values:{cash:7}}]}],receipts:[],retired:[]},households:[{id:"home",members:["dead","heir"],capacity:2}],estates:[]};
 const death=commitRegionalDeathEstate({state,regionId:"a",event:{id:"death",kind:"death",memberId:"dead"},expectedRevision:0,authorize:()=>true});assert.equal(death.status,"committed");
 const cleared={...death.state,estates:death.state.estates.map(e=>({...e,cleared:true}))};
 const req={state:cleared,distribution:{id:"settle",estate:cleared.estates[0].id,approved:true,heirs:[{id:"heir",weight:1}]},debts:[{id:"loan",creditor:"creditor",good:"cash",quantity:4,approved:true}],expectedRevision:1,authorize:()=>true};
 assert.equal(settleRegionalEstate({...req,debts:[{...req.debts[0],quantity:12}]}).status,"insolvent");
 assert.equal(settleRegionalEstate({...req,authorize:()=>false}).status,"unauthorized");
 const r=settleRegionalEstate(req);assert.equal(r.status,"committed");
 assert.deepEqual(r.state.world.regions.map(x=>x.totals.cash),[9,11]);assert.equal(r.state.estates[0].goods[0].quantity,0);
 assert.equal(r.state.world.regions[0].records[0].values.cash,9);assert.equal(r.state.world.regions[1].records[0].values.cash,11);
 assert.equal(r.state.world.revision,2);assert.equal(cleared.world.regions[0].totals.cash,2);
 assert.equal(settleRegionalEstate({...req,state:r.state,expectedRevision:2}).status,"duplicate");
});
