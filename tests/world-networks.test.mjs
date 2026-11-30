import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spatialCandidatePairs} from '../lib/spatial-candidates.mjs';
import {growCorridors} from '../lib/corridor-growth.mjs';
import {terrainNetworkCandidates} from '../lib/terrain-network.mjs';
import {assignNetworkDemand} from '../lib/network-demand.mjs';
import {growSettlement} from '../lib/settlement-growth.mjs';
import {streamNetwork} from '../lib/stream-network.mjs';
import {crossingCandidates} from '../lib/crossing-candidates.mjs';
import {buildRouteRibbon} from '../lib/route-ribbon.mjs';
import {networkSegments} from '../lib/network-segments.mjs';
import {squaredDistanceField} from '../lib/distance-field.mjs';
import {drainage} from '../lib/drainage.mjs';
import {selectNetwork} from '../lib/network-backbone.mjs';

test('sparse candidate repair respects distance and comparison budgets',()=>{
 const points=[[0,0],[1,0],[10,0],[11,0]];
 assert.equal(spatialCandidatePairs(points,{neighbors:1,repair:false}).components,2);
 const fixed=spatialCandidatePairs(points,{neighbors:1});
 assert.equal(fixed.components,1);assert.equal(fixed.pairs.length,3);
 assert.equal(fixed.pairs.filter(p=>p.kind==='repair').length,1);
 assert.equal(spatialCandidatePairs(points,{neighbors:1,maxDistance:2}).components,2);
 assert.equal(spatialCandidatePairs(points,{neighbors:1,maxComparisons:5}).status,'budget');
 assert.equal(spatialCandidatePairs(points,{neighbors:1,maxComparisons:6}).status,'budget');
});
test('sparse candidate repair matches brute force radius connectivity',()=>{
 for(let seed=0;seed<50;seed++){
  const points=Array.from({length:12},(_,i)=>[(i*17+seed*11+i*seed)%31,(i*7+seed*13)%23]);
  const maxDistance=seed%13,seen=new Set();let components=0;
  for(let i=0;i<points.length;i++){
   if(seen.has(i))continue;components++;const q=[i];seen.add(i);
   for(let k=0;k<q.length;k++)for(let j=0;j<points.length;j++)if(!seen.has(j)&&Math.hypot(points[q[k]][0]-points[j][0],points[q[k]][1]-points[j][1])<=maxDistance){seen.add(j);q.push(j)}
  }
  const out=spatialCandidatePairs(points,{neighbors:1,maxDistance});assert.equal(out.components,components);assert.deepEqual(out,spatialCandidatePairs(points,{neighbors:1,maxDistance}));
 }
});
test('corridor reuse is edge specific and unique construction is conserved',()=>{
 const base={width:5,height:1,costs:[1,1,1,1,1],sites:[0,4,2],diagonal:false};
 const out=growCorridors({...base,projects:[[0,1],[0,2],[1,2]],reuseFactor:.25});
 assert.equal(out.totalCost,5);assert.equal(out.newConstructionCost,4);assert.equal(out.uniqueEdges,4);
 assert.equal(out.built[1].reusedEdges,2);assert.equal(out.built[2].newEdges,0);
 const stopped=growCorridors({...base,projects:[[0,1],[0,2]],budget:3});
 assert.equal(stopped.rejected[0].reason,'cost');assert.equal(stopped.newConstructionCost,2);
 assert.equal(growCorridors({...base,projects:[[0,1]],maxExpansions:0}).pending,1);
 assert.throws(()=>terrainNetworkCandidates({...base,pairs:[[0,1]],edgeFactors:new Map([['0:4',.1]])}));
});
test('demand respects shared capacity, directed links and conservation',()=>{
 const edges=[{a:0,b:1,cost:1,capacity:3},{a:1,b:2,cost:1,capacity:3},{a:0,b:2,cost:5,capacity:4,directed:true}];
 const demands=[{from:0,to:2,quantity:6},{from:2,to:0,quantity:2}];
 const out=assignNetworkDemand({nodeCount:3,edges,demands,batchSize:2});
 assert.deepEqual(out.loads,[3,3,3]);assert.equal(out.served,6);assert.equal(out.unmet,2);
 assert.equal(out.results[1].reason,'capacity_or_route');
 assert.equal(assignNetworkDemand({nodeCount:3,edges,demands,maxSearches:0}).status,'budget');
 const alt=assignNetworkDemand({nodeCount:3,edges:[{a:0,b:2,cost:2,capacity:10},{a:0,b:1,cost:1.1,capacity:10},{a:1,b:2,cost:1.1,capacity:10}],demands:[{from:0,to:2,quantity:10}],batchSize:1,congestion:10});
 assert.ok(alt.loads[0]>0&&alt.loads[1]>0);assert.equal(alt.loads[0]+alt.loads[1],10);assert.equal(alt.loads[1],alt.loads[2]);
});
test('settlement growth prefers accessible cells and never crosses blocked cells',()=>{
 const costs=[1,1,0,1,1,1,0,1,1,1,0,1],suitability=costs.map(()=>0),roadDistance=[4,0,0,0,4,0,0,0,4,0,0,0];
 const opts={width:4,height:3,costs,suitability,seeds:[5],roadDistance,roadWeight:2,area:6};
 const result=growSettlement(opts);
 assert.equal(result.cells[1],1);assert.equal(result.cells.length,6);
 for(const i of result.cells)assert.ok(i%4<2);
 assert.equal(growSettlement({...opts,budget:2}).totalCost,2);
 assert.equal(growSettlement({...opts,area:7}).status,'shortfall');
 assert.equal(growSettlement({...opts,maxChecks:0}).status,'budget');
});
test('stream ordering and reach coverage, cycle rejection',()=>{
 const receiver=[2,2,4,4,5,-1],flow=[1,1,3,1,5,6];
 const out=streamNetwork({receiver,flow});
 assert.equal(out.edgeCount,5);assert.equal(out.segments.reduce((a,s)=>a+s.cells.length-1,0),5);
 assert.deepEqual([...out.order],[1,1,2,1,2,0]);
 assert.equal(out.nodes.filter(n=>n.kind==='confluence').length,2);
 assert.equal(streamNetwork({receiver:[1,0],flow:[1,1]}).status,'cycle');
 assert.equal(streamNetwork({receiver,flow,threshold:4}).edgeCount,1);
});
test('crossings require landing cells and grade limits',()=>{
 const opts={width:5,height:1,blocked:[0,1,1,0,0],elevations:[0,0,0,3,0]};
 assert.deepEqual(crossingCandidates(opts).candidates,[{from:0,to:3,blockedCells:2,span:3,grade:1,step:1}]);
 assert.equal(crossingCandidates({...opts,maxGrade:.5}).candidates.length,0);
 assert.equal(crossingCandidates({...opts,landing:[1,0,0,0,1]}).candidates.length,0);
 assert.equal(crossingCandidates({...opts,maxCandidates:0}).status,'budget');
});
test('ribbon geometry has positive upward winding, width and longitudinal UV',()=>{
 const mesh=buildRouteRibbon({points:[[0,0,0],[5,1,0],[5,2,5]],width:[2,2,1],uvScale:2});
 assert.equal(mesh.length,10);assert.equal(mesh.faces.length,4);
 assert.deepEqual(mesh.vertices[0],[0,0,1]);assert.deepEqual(mesh.uv.at(-1),[1,5]);
 for(const f of mesh.faces){const [a,b,c]=f.map(i=>mesh.vertices[i]);assert.ok((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0)}
 assert.throws(()=>buildRouteRibbon({points:[[0,0,0],[1,0,0],[0,0,0]],width:1}));
});
test('composed terrain, settlements, road topology, demand and river network',()=>{
 const width=24,height=16,n=width*height,sites=[26,330,45,350];
 const elevations=Array.from({length:n},(_,i)=>Math.abs(i%width-12)+Math.floor(i/width)*.1);
 const water=elevations.map((_,i)=>i%width===12?1:0),costs=water.map(v=>v?0:1);
 const bridges=crossingCandidates({width,height,blocked:water,maxSpan:1}).candidates;
 assert.equal(bridges.length,height);const bridge=bridges[7];costs[bridge.from+1]=2;
 const points=sites.map(i=>[i%width,Math.floor(i/width)]);
 const pairs=spatialCandidatePairs(points,{neighbors:2}).pairs.map(p=>[p.a,p.b]);
 const candidates=terrainNetworkCandidates({width,height,costs,sites,pairs,diagonal:false});
 const backbone=selectNetwork({nodeCount:sites.length,edges:candidates.edges});
 assert.equal(backbone.components,1);
 const roads=growCorridors({width,height,costs,sites,projects:backbone.selected.map(e=>[e.a,e.b]),diagonal:false});
 assert.equal(roads.built.length,3);
 const paths=roads.built.map(e=>e.path),layout=networkSegments({width,height,paths,terminals:sites});
 assert.equal(layout.edgeCount,roads.uniqueEdges);assert.equal(layout.crossings.length,0);
 const mask=new Uint8Array(n);for(const path of paths)for(const cell of path)mask[cell]=1;
 const distance=Array.from(squaredDistanceField(width,height,mask),Math.sqrt);
 const growth=growSettlement({width,height,costs,suitability:new Array(n).fill(0),seeds:[sites[0]],roadDistance:distance,roadWeight:1,area:20});
 assert.equal(growth.status,'complete');
 const rivers=drainage({width,height,elevation:elevations});
 const reaches=streamNetwork({receiver:rivers.receiver,flow:rivers.flow,threshold:4});assert.equal(reaches.status,'complete');
 assert.ok(reaches.edgeCount>0);
 const demand=assignNetworkDemand({nodeCount:sites.length,edges:backbone.selected.map(e=>({a:e.a,b:e.b,cost:e.travelCost,capacity:100})),demands:[{from:0,to:3,quantity:20}]});
 assert.equal(demand.served,20);
 for(const segment of layout.segments){if(segment.closed)continue;const mesh=buildRouteRibbon({points:segment.cells.map(i=>[i%width*4,elevations[i],Math.floor(i/width)*4]),width:.5});assert.equal(mesh.faces.length,2*(segment.cells.length-1))}
});
