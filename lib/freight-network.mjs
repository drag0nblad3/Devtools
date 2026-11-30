// Tick-based queued freight through explicit route legs. Unlike aggregate
// transit, each new leg competes for actual departure capacity at that tick.
// No implicit rerouting, splitting or physical movement between nodes.
export function advanceFreightNetwork({locations,edges,shipments,maxStarts=100000,maxPathEdges=2000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(locations)||locations.length>100000||!Array.isArray(edges)||edges.length>1000000||!Array.isArray(shipments)||shipments.length>100000||!qty(maxStarts)||!qty(maxPathEdges))throw Error("invalid network freight");
 const stock=new Map(),links=new Map(),seen=new Set(),work=[];
 for(const l of locations){
  if(!l||typeof l.id!=="string"||!l.id||stock.has(l.id)||!Array.isArray(l.goods)||l.goods.length>10000)throw Error("invalid depot");
  const goods=new Map();for(const g of l.goods){if(!g||typeof g.id!=="string"||!g.id||goods.has(g.id)||!qty(g.quantity))throw Error("invalid depot goods");goods.set(g.id,{...g})}stock.set(l.id,goods);
 }
 for(const e of edges){
  if(!e||typeof e.id!=="string"||!e.id||links.has(e.id)||!stock.has(e.from)||!stock.has(e.to)||e.from===e.to||!qty(e.capacity)||!qty(e.ticks)||e.ticks===0||typeof(e.directed??false)!=="boolean")throw Error("invalid freight link");
  links.set(e.id,{...e,load:0});
 }
 let pathEdges=0;
 for(const s of shipments){
  if(!s||typeof s.id!=="string"||!s.id||seen.has(s.id)||!stock.has(s.from)||!stock.has(s.to)||s.from===s.to||typeof s.good!=="string"||!s.good||!qty(s.quantity)||s.quantity===0||!qty(s.unitLoad??1)||(s.unitLoad??1)===0||!qty(s.quantity*(s.unitLoad??1))||!Array.isArray(s.path)||!s.path.length||!qty(s.leg??0)||(s.leg??0)>=s.path.length||!qty(s.legRemaining??0)||!Number.isFinite(s.priority??0))throw Error("invalid routed shipment");
  seen.add(s.id);pathEdges+=s.path.length;if(pathEdges>maxPathEdges)return {status:"budget",locations:null,shipments:null,receipts:[]};
  let node=s.from;const nodes=[node],visited=new Set([node]);
  for(const id of s.path){
   const e=links.get(id);if(!e)throw Error("missing route link");
   if(node===e.from)node=e.to;else if(!e.directed&&node===e.to)node=e.from;else throw Error("discontinuous route");
   if(visited.has(node))throw Error("cyclic freight route");visited.add(node);nodes.push(node);
  }
  if(node!==s.to)throw Error("wrong freight destination");
  work.push({s:{...s,path:s.path.slice(),leg:s.leg??0,legRemaining:s.legRemaining??0},nodes});
 }
 const pending=[],receipts=[],waiting=[];
 for(const w of work){
  const s=w.s;
  if(!s.legRemaining){waiting.push(w);continue}
  s.legRemaining--;
  if(s.legRemaining>0){pending.push(s);continue}
  const edge=s.path[s.leg];s.leg++;
  if(s.leg<s.path.length){pending.push(s);receipts.push({id:s.id,status:"leg_arrived",edge,at:w.nodes[s.leg],quantity:s.quantity});continue}
  const goods=stock.get(s.to),g=goods.get(s.good)??{id:s.good,quantity:0,reserve:0},next=g.quantity+s.quantity;
  if(!qty(next))throw Error("freight arrival overflow");
  goods.set(s.good,{...g,quantity:next});receipts.push({id:s.id,status:"delivered",at:s.to,good:s.good,quantity:s.quantity});
 }
 let starts=0;
 waiting.sort((a,b)=>(b.s.priority??0)-(a.s.priority??0)||(a.s.id<b.s.id?-1:a.s.id>b.s.id?1:0));
 for(const {s,nodes} of waiting){
  const e=links.get(s.path[s.leg]),load=s.quantity*(s.unitLoad??1);
  if(starts>=maxStarts||load>e.capacity-e.load){pending.push(s);receipts.push({id:s.id,status:"waiting",at:nodes[s.leg],reason:starts>=maxStarts?"budget":"capacity"});continue}
  e.load+=load;starts++;s.legRemaining=e.ticks;pending.push(s);receipts.push({id:s.id,status:"departed",edge:e.id,from:nodes[s.leg],to:nodes[s.leg+1],quantity:s.quantity});
 }
 pending.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 return {status:"complete",locations:[...stock].map(([id,g])=>({id,goods:[...g.values()]})),shipments:pending,receipts,loads:[...links].map(([id,e])=>({id,load:e.load})),starts,pathEdges};
}
