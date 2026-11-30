import {generateTopology,topologyIndex} from "./scenario-topology.mjs";
import {realizeRooms,auditRoomRealization} from "./room-realization.mjs";
import {generationSeed,generationStream} from "./generation-seeds.mjs";
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
// Independent planar layers, explicit aligned connector reservations. A connector
// is an abstract traversal contract, not a physical hole/stair automatically.
export function generateLayeredLayout({width,height,levels,rooms,loops=0,pitch=11,corridor=3,footprint=3,linksPerPair=1,minLinkDistance=2,seed=1}){
 if(!int(width,1,64)||!int(height,1,64)||!int(levels,2,16)||!int(rooms,1,width*height)||!int(pitch,5,63)||!int(linksPerPair,1,32)||!int(minLinkDistance,0,4096)||width*height*levels*pitch*pitch>2000000)throw Error("invalid layered layout");
 const layers=[],links=[],used=new Map();
 for(let level=0;level<levels;level++){
  const graph=generateTopology({width,height,rooms,loops,seed:generationSeed(seed,["layer",level,"graph"])}),layout=realizeRooms(graph,{pitch,corridor,minRoom:Math.max(3,corridor),maxRoom:Math.min(pitch-2,Math.max(7,corridor)),seed:generationSeed(seed,["layer",level,"geometry"])}),audit=auditRoomRealization(graph,layout,{footprint});
  if(!audit.ok)return {status:"invalid_geometry",level,layers:null,links:null};
  layers.push({level,graph,layout});used.set(level,new Set())
 }
 for(let level=0;level<levels-1;level++){
  const a=layers[level],b=layers[level+1],other=new Set(b.graph.rooms),ia=topologyIndex(a.graph),ib=topologyIndex(b.graph),rng=generationStream(seed,"vertical",level);
  const candidates=a.graph.rooms.filter(id=>other.has(id)&&!used.get(level).has(id)&&!used.get(level+1).has(id)),chosen=[];
  for(let i=0;i<linksPerPair;i++){
   if(!candidates.length)return {status:"connector_shortfall",level,layers:null,links:null,found:i};
   const index=rng.int(candidates.length),id=candidates.splice(index,1)[0],da=ia.distances(id),db=ib.distances(id);
   chosen.push(id);used.get(level).add(id);used.get(level+1).add(id);
   for(let j=candidates.length-1;j>=0;j--)if(da.get(candidates[j])<minLinkDistance||db.get(candidates[j])<minLinkDistance)candidates.splice(j,1);
   links.push({id:`link-${level}-${i}`,from:{level,room:id},to:{level:level+1,room:id},center:a.layout.rooms.find(r=>r.id===id).center.slice(),direction:"both",kind:"reserved"})
  }
 }
 return {status:"complete",width,height,levels,pitch,footprint,layers,links}
}
export function auditLayeredLayout(pack,{maxRooms=65536}={}){
 if(pack?.status!=="complete"||!Array.isArray(pack.layers)||!Array.isArray(pack.links)||!int(pack.levels,2,16)||pack.layers.length!==pack.levels||!int(maxRooms,1,65536)||!int(pack.width,1,64)||!int(pack.height,1,64)||!int(pack.pitch,5,63)||pack.width*pack.height*pack.levels*pack.pitch*pack.pitch>2000000||pack.links.length>480)throw Error("invalid layered pack");
 const adjacency=new Map(),centers=new Map(),key=(l,r)=>l+":"+r;let total=0;
 for(let level=0;level<pack.levels;level++){
  const layer=pack.layers[level];
  if(layer.level!==level||layer.graph.width!==pack.width||layer.graph.height!==pack.height||layer.layout.pitch!==pack.pitch)throw Error("invalid layer identity");
  const audit=auditRoomRealization(layer.graph,layer.layout,{footprint:pack.footprint});
  if(!audit.ok)return {ok:false,status:"invalid_geometry",level,audit};
  total+=layer.graph.rooms.length;if(total>maxRooms)return {ok:false,status:"budget"};
  for(const r of layer.layout.rooms){const k=key(level,r.id);adjacency.set(k,[]);centers.set(k,r.center)}
  for(const [a,b] of layer.graph.edges){adjacency.get(key(level,a)).push(key(level,b));adjacency.get(key(level,b)).push(key(level,a))}
 }
 const occupied=new Set(),ids=new Set();
 for(const link of pack.links){
  const a=key(link.from?.level,link.from?.room),b=key(link.to?.level,link.to?.room);
  if(typeof link.id!=="string"||ids.has(link.id)||!adjacency.has(a)||!adjacency.has(b)||link.to.level!==link.from.level+1||link.from.room!==link.to.room||occupied.has(a)||occupied.has(b)||!["both","forward","reverse"].includes(link.direction)||!Array.isArray(link.center)||link.center.length!==2||![centers.get(a),centers.get(b)].every(c=>c.every((v,i)=>v===link.center[i])))return {ok:false,status:"invalid_connector",id:link.id};
  ids.add(link.id);occupied.add(a);occupied.add(b);
  if(link.direction!=="reverse")adjacency.get(a).push(b);
  if(link.direction!=="forward")adjacency.get(b).push(a)
 }
 const start=key(0,pack.layers[0].graph.start),seen=new Set([start]),queue=[start];
 for(let i=0;i<queue.length;i++)for(const b of adjacency.get(queue[i]))if(!seen.has(b)){seen.add(b);queue.push(b)}
 const unreachable=[...adjacency.keys()].filter(k=>!seen.has(k));
 return {ok:unreachable.length===0,status:unreachable.length?"unreachable":"reachable",rooms:total,reachable:seen.size,unreachable,links:pack.links.length}
}
