import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditNetwork} from '../lib/network-audit.mjs';
import {rankNetworkUpgrades} from '../lib/network-upgrades.mjs';
import {classifyNetwork} from '../lib/network-hierarchy.mjs';
import {assignTerritories} from '../lib/territory-field.mjs';
import {subdivideFrontage} from '../lib/frontage-parcels.mjs';
import {buildParcelFootprint} from '../lib/parcel-footprint.mjs';
import {roundRoute} from '../lib/route-rounding.mjs';
import {buildJunctionPatch} from '../lib/junction-patch.mjs';
import {settleRegionalTrade} from '../lib/regional-trade.mjs';
import {buildRouteRibbon} from '../lib/route-ribbon.mjs';

function componentCount(n,edges,skipEdge=-1,skipNode=-1){
 const seen=new Set();let count=0;
 for(let i=0;i<n;i++){
  if(i===skipNode||seen.has(i))continue;
  count++;seen.add(i);const q=[i];
  for(let k=0;k<q.length;k++)for(let j=0;j<edges.length;j++){
   if(j===skipEdge)continue;
   const e=edges[j],other=e.a===q[k]?e.b:e.b===q[k]?e.a:-1;
   if(other>=0&&other!==skipNode&&!seen.has(other)){seen.add(other);q.push(other)}
  }
 }
 return count;
}
test('critical network audit matches all 1024 simple five-node graphs',()=>{
 const possible=[];for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)possible.push({a,b});
 for(let mask=0;mask<1024;mask++){
  const edges=possible.filter((_,i)=>mask&(1<<i)),actual=auditNetwork({nodeCount:5,edges}),base=componentCount(5,edges);
  assert.equal(actual.components,base);
  assert.deepEqual(actual.bridges.map(x=>x.edge),edges.map((_,i)=>i).filter(i=>componentCount(5,edges,i)>base));
  assert.deepEqual(actual.cutVertices,[0,1,2,3,4].filter(i=>componentCount(5,edges,-1,i)>base));
  assert.equal(actual.cycleRank,edges.length-5+base);
  for(const b of actual.bridges)assert.equal(b.side+b.otherSide,actual.sizes[b.component]);
 }
});
test('critical network handles parallel links and long chains iteratively',()=>{
 const result=auditNetwork({nodeCount:3,edges:[{a:0,b:1},{a:1,b:0},{a:1,b:2}]});
 assert.deepEqual(result.bridges.map(x=>x.edge),[2]);assert.deepEqual(result.cutVertices,[1]);
 const n=20000,chain=auditNetwork({nodeCount:n,edges:Array.from({length:n-1},(_,a)=>({a,b:a+1}))});
 assert.equal(chain.bridges.length,n-1);assert.equal(chain.cutVertices.length,n-2);
});
test('upgrade ranking uses served demand and rejects partial evaluations',()=>{
 const edges=[{a:0,b:1,cost:1,capacity:2},{a:1,b:2,cost:1,capacity:2}],demands=[{from:0,to:2,quantity:8}];
 const projects=[{id:'bridge',cost:3,edge:{a:0,b:2,cost:2,capacity:6}},{id:'one-lane',cost:1,replace:0,edge:{a:0,b:1,cost:1,capacity:8}},{id:'expensive',cost:20,edge:{a:0,b:2,cost:1,capacity:8}}];
 const opts={nodeCount:3,edges,demands,projects,budget:5};
 const result=rankNetworkUpgrades(opts);
 assert.equal(result.baseline.served,2);assert.equal(result.ranked[0].id,'bridge');assert.equal(result.ranked[0].gain,6);assert.equal(result.ranked[1].gain,0);assert.equal(result.unaffordable,1);
 assert.equal(rankNetworkUpgrades({...opts,maxExpansions:0}).baseline,null);
 assert.equal(rankNetworkUpgrades({...opts,maxProjects:1}).status,'budget');
});
test('road hierarchy hysteresis and minimum service tier',()=>{
 const tiers=[{id:'trail',promote:0,demote:0},{id:'road',promote:10,demote:7},{id:'highway',promote:30,demote:20}];
 const result=classifyNetwork({loads:[9,9,6,35,0],tiers,previous:[0,1,1,0,0],minimum:[0,0,0,0,1]});
 assert.deepEqual([...result.tier],[0,1,0,2,1]);assert.deepEqual([...result.counts],[2,2,1]);
 assert.deepEqual(classifyNetwork({loads:[9,9,6,35,0],tiers,previous:result.tier,minimum:[0,0,0,0,1]}).changes,[]);
});
test('weighted territory labels match independent shortest-distance oracle',()=>{
 for(let seed=0;seed<40;seed++){
  const width=5,height=4,n=20,costs=Array.from({length:n},(_,i)=>i===0||i===19?1:(i*7+seed*3+i*seed)%5);
  const seeds=[{id:8,cell:0,bias:seed%3},{id:3,cell:19,bias:0}];
  const actual=assignTerritories({width,height,costs,seeds});
  const ds=seeds.map(s=>{const d=Array(n).fill(Infinity);d[s.cell]=s.bias;
   for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    if(!costs[i]||!costs[j]||Math.abs(i%width-j%width)+Math.abs(Math.floor(i/width)-Math.floor(j/width))!==1)continue;
    d[j]=Math.min(d[j],d[i]+(costs[i]+costs[j])/2);
   }return d});
  for(let i=0;i<n;i++){const best=Math.min(ds[0][i],ds[1][i]);assert.equal(actual.distance[i],best);assert.equal(actual.labels[i],best===Infinity?-1:ds[1][i]===best?3:8)}
 }
 const partial=assignTerritories({width:3,height:1,costs:[1,1,1],seeds:[{id:0,cell:0}],maxExpansions:1});
 assert.deepEqual([...partial.labels],[0,-1,-1]);assert.equal(partial.status,'budget');
});
test('frontage parcels tile exact blocks on all sides, with valid widths',()=>{
 for(const side of ['north','south','east','west'])for(let seed=0;seed<40;seed++){
  const opts={x:-4,y:7,width:19,height:17,side,minFrontage:3,maxFrontage:6,seed},out=subdivideFrontage(opts);
  assert.equal(out.status,'complete');assert.deepEqual(out,subdivideFrontage(opts));
  const cells=new Set();
  for(const p of out.plots){
   const f=side==='north'||side==='south'?p.width:p.height;assert.ok(f>=3&&f<=6);
   for(let y=p.y;y<p.y+p.height;y++)for(let x=p.x;x<p.x+p.width;x++){assert.ok(x>=-4&&x<15&&y>=7&&y<24);const k=x+':'+y;assert.ok(!cells.has(k));cells.add(k)}
  }assert.equal(cells.size,19*17);
 }
 assert.equal(subdivideFrontage({width:7,height:10,minFrontage:4,maxFrontage:4}).status,'shortfall');
});
test('building footprints and rear wings stay inside setbacks and share a wall',()=>{
 for(const frontage of ['north','south','east','west'])for(let seed=0;seed<20;seed++){
  const plot={x:5,y:-2,width:14,height:14,frontage};
  const result=buildParcelFootprint({plot,setbacks:{front:2,back:1,left:1,right:1},core:{width:5,depth:4},wing:{side:'rear',width:3,depth:3},seed});
  assert.equal(result.status,'complete');assert.equal(result.wingStatus,'complete');assert.equal(result.cells.length,29);
  const seen=new Set(result.cells.map(p=>p.join(':')));assert.equal(seen.size,29);
  const [a,b]=result.rectangles;
  assert.ok(a.x+a.width===b.x||b.x+b.width===a.x||a.y+a.height===b.y||b.y+b.height===a.y);
  for(const [x,y] of result.cells)assert.ok(x>5&&x<18&&y>-2&&y<11);
 }
 assert.equal(buildParcelFootprint({plot:{x:0,y:0,width:3,height:3,frontage:'north'},core:{width:5,depth:4}}).status,'shortfall');
});
function up(mesh,f){const [a,b,c]=f.map(i=>mesh.vertices[i]);return (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])}
test('rounded centerlines preserve ends and support ribbon surfaces',()=>{
 const points=[[0,0,0],[8,1,0],[8,2,8]],rounded=roundRoute({points,trim:2,samples:8});
 assert.deepEqual(rounded.points[0],points[0]);assert.deepEqual(rounded.points.at(-1),points.at(-1));assert.equal(rounded.corners,1);
 assert.ok(rounded.points.length>points.length);
 const mesh=buildRouteRibbon({points:rounded.points,width:.4});assert.ok(mesh.faces.every(f=>up(mesh,f)>0));
 assert.throws(()=>roundRoute({points:[[0,0,0],[1,0,0],[0,0,0]]}));
});
test('junction mouths match ribbon end vertices, positive faces and overlap rejection',()=>{
 const approaches=[{id:'n',direction:[0,-1],width:2},{id:'e',direction:[1,0],width:3},{id:'s',direction:[0,1],width:2},{id:'w',direction:[-1,0],width:2}];
 const patch=buildJunctionPatch({center:[0,2,0],approaches,radius:3});
 assert.equal(patch.faces.length,8);assert.ok(patch.faces.every(f=>up(patch,f)>0));
 for(const a of approaches){
  const m=patch.mouths.find(m=>m.id===a.id),end=[m.center[0]+a.direction[0]*10,2,m.center[2]+a.direction[1]*10];
  const mesh=buildRouteRibbon({points:[m.center,end],width:a.width});assert.deepEqual(mesh.vertices[0],m.left);assert.deepEqual(mesh.vertices[1],m.right);
 }
 assert.throws(()=>buildJunctionPatch({center:[0,0,0],radius:1,approaches:[{id:'a',direction:[1,0],width:2},{id:'b',direction:[1,.1],width:2}]}));
});
test('regional trade conserves goods, cash, reserves and carrier fees',()=>{
 const accounts=[{id:'farm',cash:0,goods:[{id:'food',stock:20,reserve:5,target:5,ask:2,bid:1}]},{id:'town',cash:30,goods:[{id:'food',stock:0,reserve:0,target:12,ask:6,bid:5}]},{id:'carrier',cash:0,goods:[]}];
 const links=[{seller:'farm',buyer:'town',carrier:'carrier',good:'food',freight:1,capacity:12}];
 const result=settleRegionalTrade({accounts,links});
 assert.equal(result.trades[0].quantity,10);assert.equal(result.accounts[0].cash,20);assert.equal(result.accounts[1].cash,0);assert.equal(result.accounts[2].cash,10);
 assert.equal(result.accounts.reduce((s,a)=>s+a.cash,0),30);assert.equal(result.accounts.flatMap(a=>a.goods).reduce((s,g)=>s+g.stock,0),20);
 assert.equal(accounts[0].goods[0].stock,20);
 assert.equal(settleRegionalTrade({accounts,links,maxTrades:0}).status,'budget');
});
