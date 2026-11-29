import {test} from "node:test";
import assert from "node:assert/strict";
import {Grid,findPath,randomGrid} from "../lib/pathfinding.mjs";
import {RouteService,components} from "../lib/route-service.mjs";
test("components respect corner blocking",()=>{const c=components(new Grid(2,2,[1,0,0,1]));assert.equal(c.count,2);assert.equal(c.walkable,2)});
test("disconnected query uses no search",()=>{const s=new RouteService({width:3,height:1,costs:[1,0,1]});assert.equal(s.query(0,2).cache,"connectivity");assert.equal(s.stats().searches,0)});
test("snapshot cannot be mutated by original costs",()=>{const costs=[1,1,1],s=new RouteService({width:3,height:1,costs});costs[1]=0;assert.equal(s.query(0,2).cost,2)});
test("cached path cannot be corrupted by caller",()=>{const s=new RouteService({width:5,height:1});s.query(0,4).path.length=0;const r=s.query(0,4);assert.equal(r.cache,"hit");assert.equal(r.expanded,0);assert.deepEqual(r.path,[0,1,2,3,4])});
test("budget miss not cached",()=>{const s=new RouteService({width:5,height:5});assert.equal(s.query(0,24,{maxExpansions:1}).status,"budget");assert.equal(s.query(0,24).status,"found");assert.equal(s.stats().searches,2)});
test("new revision produces fresh routes",()=>{const s=new RouteService({width:3,height:1,revision:1}),next=new RouteService({width:3,height:1,revision:2,costs:[1,0,1]});assert.equal(s.query(0,2).status,"found");assert.equal(next.query(0,2).status,"unreachable");assert.equal(next.revision,2)});
test("field cache shares work across starts and goal ordering",()=>{const s=new RouteService({width:6,height:1});assert.equal(s.routeToAny(1,[0,5]).cost,1);assert.equal(s.routeToAny(4,[5,0]).cost,1);assert.equal(s.stats().fieldsBuilt,1);assert.equal(s.stats().fieldHits,1)});
test("exact and flow match independent Dijkstra",()=>{for(let seed=0;seed<10;seed++){const g=randomGrid(seed,18,18,.15),s=new RouteService({width:g.width,height:g.height,costs:g.costs});for(const start of [0,1,40,70]){const a=findPath(g,start,g.n-1,{weight:0}),b=s.query(start,g.n-1),c=s.routeToAny(start,[g.n-1]);assert.equal(a.status,b.status);assert.equal(a.status,c.status);if(a.cost!==null){assert.ok(Math.abs(a.cost-b.cost)<1e-8);assert.ok(Math.abs(a.cost-c.cost)<1e-8)}}}});

test("route cache separates guarded quality settings",()=>{const s=new RouteService({width:20,height:20});s.query(0,399,{strategy:"corridor"});const r=s.query(0,399,{strategy:"corridor",maxCostRatio:1});assert.equal(r.cache,"miss");assert.equal(r.status,"found");assert.ok(r.certifiedRatio<=1)});
