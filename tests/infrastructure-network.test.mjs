import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectNetwork} from '../lib/network-backbone.mjs';
import {terrainNetworkCandidates} from '../lib/terrain-network.mjs';
import {networkSegments} from '../lib/network-segments.mjs';

const edge=(a,b,buildCost,travelCost=buildCost)=>({a,b,buildCost,travelCost});
test('minimum construction backbone, budget and detour shortcuts',()=>{
 const edges=[edge(0,1,1,5),edge(1,2,1,5),edge(0,2,3,2)];
 const base=selectNetwork({nodeCount:3,edges});
 assert.equal(base.totalCost,2);assert.equal(base.components,1);
 const loop=selectNetwork({nodeCount:3,edges,maxShortcuts:1,budget:5,minStretch:2});
 assert.equal(loop.totalCost,5);assert.equal(loop.shortcuts,1);assert.equal(loop.selected[2].stretch,5);
 assert.equal(selectNetwork({nodeCount:3,edges,budget:1}).components,2);
 assert.equal(selectNetwork({nodeCount:3,edges,maxShortcuts:1,maxExpansions:0}).shortcutBudget,true);
 assert.equal(selectNetwork({nodeCount:1,edges:[]}).status,'connected');
});
test('minimum backbone agrees with enumerated trees on 64 weighted complete graphs',()=>{
 for(let seed=0;seed<64;seed++){
  const edges=[];for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)edges.push(edge(a,b,1+(seed*31+a*7+b*13+seed*a*b)%19));
  let best=Infinity;
  for(let bits=0;bits<64;bits++){
   const es=edges.filter((_,i)=>bits&(1<<i));if(es.length!==3)continue;
   const seen=new Set([0]);for(let j=0;j<4;j++)for(const e of es)if(seen.has(e.a)||seen.has(e.b)){seen.add(e.a);seen.add(e.b)}
   if(seen.size===4)best=Math.min(best,es.reduce((a,e)=>a+e.buildCost,0));
  }
  assert.equal(selectNetwork({nodeCount:4,edges}).totalCost,best);
 }
});
test('terrain paths detour around water and merge at shared bridge',()=>{
 const costs=new Array(35).fill(1);for(let y=0;y<5;y++)costs[y*7+3]=0;costs[2*7+3]=1;
 const sites=[0,28,6,34],pairs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
 const result=terrainNetworkCandidates({width:7,height:5,costs,sites,pairs,diagonal:false});
 assert.equal(result.status,'complete');assert.equal(result.edges.length,6);
 for(const e of result.edges)if(e.a<2&&e.b>=2)assert.ok(e.path.includes(17));
 const selected=selectNetwork({nodeCount:4,edges:result.edges});
 const layout=networkSegments({width:7,height:5,paths:selected.selected.map(e=>result.edges[e.index].path),terminals:sites});
 assert.equal(selected.components,1);
 const full=networkSegments({width:7,height:5,paths:result.edges.map(e=>e.path),terminals:sites});
 assert.ok(full.nodes.some(n=>n.degree>=3));
 assert.ok(layout.edgeCount<=selected.selected.reduce((sum,e)=>sum+result.edges[e.index].path.length-1,0));
 assert.equal(layout.segments.reduce((sum,s)=>sum+s.cells.length-1,0),layout.edgeCount);
});
test('terrain grades, corner barriers, search and output budgets',()=>{
 const options={width:3,height:1,costs:[1,1,1],sites:[0,2],pairs:[[0,1]],elevations:[0,2,0]};
 assert.equal(terrainNetworkCandidates({...options,maxGrade:1}).unreachable.length,1);
 assert.equal(terrainNetworkCandidates({...options,maxGrade:2,gradePenalty:1}).edges[0].buildCost,6);
 assert.equal(terrainNetworkCandidates({...options,maxExpansions:0}).pending,1);
 assert.equal(terrainNetworkCandidates({...options,maxPathCells:2}).stop,'path_cells');
 assert.equal(terrainNetworkCandidates({width:2,height:2,costs:[1,0,0,1],sites:[0,3],pairs:[[0,1]]}).unreachable.length,1);
});
test('terrain costs equal independent relaxation oracle',()=>{
 for(let seed=0;seed<40;seed++){
  const width=5,height=4,n=width*height,costs=Array.from({length:n},(_,i)=>i===0||i===n-1?1:(i*17+seed*3+i*seed)%7),elevations=Array.from({length:n},(_,i)=>(i*11+seed)%5);
  const got=terrainNetworkCandidates({width,height,costs,elevations,sites:[0,n-1],pairs:[[0,1]],diagonal:false,maxGrade:3,gradePenalty:.5});
  const d=Array(n).fill(Infinity);d[0]=0;
  for(let k=0;k<n;k++)for(let a=0;a<n;a++)for(let b=0;b<n;b++){
   if(!costs[a]||!costs[b]||Math.abs(a%width-b%width)+Math.abs(Math.floor(a/width)-Math.floor(b/width))!==1)continue;
   const grade=Math.abs(elevations[a]-elevations[b]);if(grade>3)continue;
   d[b]=Math.min(d[b],d[a]+(costs[a]+costs[b])/2*(1+.5*grade));
  }
  assert.equal(got.edges[0]?.buildCost??Infinity,d[n-1]);
 }
});
test('segment deduplication, cycles, crossings and disconnected terminals',()=>{
 const cycle=networkSegments({width:3,height:3,paths:[[0,1,4,3,0],[1,0]],terminals:[8]});
 assert.equal(cycle.edgeCount,4);assert.equal(cycle.segments.length,1);assert.equal(cycle.segments[0].closed,true);assert.ok(cycle.nodes.some(n=>n.cell===8&&n.degree===0));
 const crossing=networkSegments({width:2,height:2,paths:[[0,3],[1,2]]});
 assert.deepEqual(crossing.crossings,[[0,1,2,3]]);assert.equal(crossing.edgeCount,2);
 assert.throws(()=>networkSegments({width:3,height:3,paths:[[0,8]]}));
});
test('reject duplicate candidate edges and invalid terrain inputs',()=>{
 assert.throws(()=>selectNetwork({nodeCount:2,edges:[edge(0,1,1),edge(1,0,1)]}));
 assert.throws(()=>terrainNetworkCandidates({width:2,height:1,costs:[1,1],sites:[0,1],pairs:[[0,1],[1,0]]}));
});
