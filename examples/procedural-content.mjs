import {GenerationPipeline} from "../lib/generation-pipeline.mjs";
import {generateTopology,placeRooms} from "../lib/scenario-topology.mjs";
import {realizeRooms,auditRoomRealization} from "../lib/room-realization.mjs";
import {occupancyRegions,boundaryWalls} from "../lib/occupancy-regions.mjs";
import {solveContent} from "../lib/constraint-content.mjs";
import {ContentGrammar} from "../lib/content-grammar.mjs";
import {capabilityReachability} from "../lib/state-reachability.mjs";
import {curateContent} from "../lib/content-portfolio.mjs";
const complete=content=>({status:"complete",content});
// Synthetic abstract content pack: spatial roles, compatible attribute sets,
// geometry occupancy and nested records. No consumer game rules or assets.
const grammar=new ContentGrammar([
 {id:"record",variants:[{id:"base",children:[{slot:"form",rule:"form"},{slot:"detail",rule:"detail",min:1,max:3}]}]},
 {id:"form",variants:[{id:"compact",data:{form:"compact"}},{id:"elongated",data:{form:"elongated"}}]},
 {id:"detail",variants:[{id:"smooth",data:{surface:"smooth"}},{id:"ribbed",data:{surface:"ribbed"}},{id:"layered",data:{surface:"layered"}}]}
]);
export const pipeline=new GenerationPipeline("abstract-content",1,[
 {id:"topology",generate:({seed,config})=>complete(generateTopology({width:6,height:6,rooms:20,loops:3,...config,seed})),validate:g=>g.rooms.length>=4},
 {id:"layout",requires:["topology"],generate:({seed,config,dependencies:{topology:g}})=>{
  const a=realizeRooms(g,{corridor:3,...config,seed}),audit=auditRoomRealization(g,a,{footprint:3});
  if(!audit.ok)return {status:"invalid_geometry"};
  return complete({...a,floorRegions:occupancyRegions(a.width,a.height,a.floor),wallRegions:occupancyRegions(a.width,a.height,boundaryWalls(a.width,a.height,a.floor)),audit})
 }},
 {id:"roles",requires:["topology"],generate:({seed,dependencies:{topology:g}})=>{
  const placement=placeRooms(g,{count:3,minDistance:2,anchors:[g.start],seed});
  if(placement.status!=="complete")return {status:placement.status};
  const values=[{id:"support"},{id:"resource"},{id:"destination"}],ids=placement.selected.map(String);
  const p=solveContent({values,variables:ids.map(id=>({id,domain:values.map(v=>v.id)})),limits:values.map(v=>({costs:{[v.id]:1},min:1,max:1}))},{seed});
  return p.status==="solved"?complete(p.assignment):{status:p.status}
 }},
 {id:"solvability",requires:["roles","topology"],generate:({dependencies:{roles,topology:g}})=>{
  const destination=roles.find(r=>r.value==="destination").id,resource=roles.find(r=>r.value==="resource").id;
  // Gate entry to destination; the resource must be reachable before that.
  const nodes=g.rooms.map(i=>({id:String(i),grants:String(i)===resource?["permit"]:[]}));
  const edges=g.edges.flatMap(([a,b],i)=>[[a,b],[b,a]].map(([from,to],j)=>({id:i+":"+j,from:String(from),to:String(to),requires:String(to)===destination?["permit"]:[]})));
  const result=capabilityReachability({nodes,edges,start:String(g.start),goal:destination});
  return result.status==="reachable"?complete(result):{status:result.status}
 }},
 {id:"records",generate:({seed})=>{
  const result=grammar.generate("record",{seed});
  return result.status==="complete"?complete(result.tree):{status:result.status}
 }}
]);
export function contentBatch(seed,attempts=24){
 return curateContent({
  generate:child=>{const r=pipeline.run(child,{});return r.status==="complete"?complete({seed:child,...r.content}):{status:r.status+":"+r.stage}},
  evaluate:c=>({valid:c.layout.audit.ok&&c.solvability.status==="reachable",score:c.solvability.witness.length,bin:Math.min(5,Math.floor(c.solvability.witness.length/3))+":"+c.records.children[0].node.variant})
 },{seed,attempts,capacity:8})
}
