import test from "node:test";
import assert from "node:assert/strict";
import {Graph,PortalRouter,graphRoute,verifyGraphPath} from "../lib/graph-route.mjs";
import {Random} from "../lib/simulation.mjs";
function fixture(){
 const nodes=Array.from({length:24},(_,i)=>({at:[i,0,0],region:Math.floor(i/8)})),edges=[];
 for(let i=0;i<23;i++){edges.push({from:i,to:i+1,cost:1},{from:i+1,to:i,cost:1})}
 for(let i=0;i<21;i++)if(nodes[i].region===nodes[i+3].region)edges.push({from:i,to:i+3,cost:4},{from:i+3,to:i,cost:4});
 return {nodes,edges}
}
test("dynamic portal updates preserve unrelated trees and cross-region updates retain all",()=>{
 const {nodes,edges}=fixture(),router=new PortalRouter(nodes,edges,{capacity:100});
 router.query(0,23);router.query(8,15);router.query(16,23);
 let r=router.updateCosts([{id:0,cost:10}],1);
 assert.deepEqual(r.dirtyRegions,[0]);assert.ok(r.evicted>0&&r.retained>0);
 edges[0].cost=10;
 const a=router.query(0,23),b=graphRoute(new Graph(nodes,edges),0,23,{weight:0});
 assert.equal(a.cost,b.cost);assert.ok(a.hits>0);
 const cross=edges.findIndex(e=>nodes[e.from].region!==nodes[e.to].region);
 r=router.updateCosts([{id:cross,cost:20}],2);assert.equal(r.evicted,0);assert.ok(r.retained>0);
 edges[cross].cost=20;
 assert.equal(router.query(0,23).cost,graphRoute(new Graph(nodes,edges),0,23,{weight:0}).cost);
});
test("random cost changes including decreases retain exact oracle routes",()=>{
 const {nodes,edges}=fixture(),router=new PortalRouter(nodes,edges,{capacity:100}),rng=new Random(517);
 for(let rev=1;rev<=100;rev++){
  const id=rng.int(edges.length),cost=1+rng.int(20);
  router.updateCosts([{id,cost}],rev);edges[id].cost=cost;
  const g=new Graph(nodes,edges);
  for(let j=0;j<5;j++){
   const a=rng.int(nodes.length),b=rng.int(nodes.length),actual=router.query(a,b),expected=graphRoute(g,a,b,{weight:0});
   assert.equal(actual.status,expected.status);assert.equal(actual.cost,expected.cost);
   assert.equal(verifyGraphPath(g,a,b,actual.edges),actual.cost);assert.equal(actual.revision,rev);
  }
 }
});
test("invalid batch leaves graph, cache and revision unchanged",()=>{
 const {nodes,edges}=fixture(),router=new PortalRouter(nodes,edges);
 const before=router.query(0,23);
 assert.throws(()=>router.updateCosts([{id:0,cost:9},{id:1,cost:0}],1));
 assert.throws(()=>router.updateCosts([{id:0,cost:9},{id:0,cost:2}],1));
 assert.throws(()=>router.updateCosts([],0));
 const after=router.query(0,23);assert.equal(after.revision,before.revision);assert.equal(after.cost,before.cost);assert.ok(after.hits>0);
});
