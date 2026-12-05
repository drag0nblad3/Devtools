import {EditorHistory} from "../lib/editor-history.mjs";
import {inspectFields} from "../lib/inspector-fields.mjs";
import {editGraphEdges} from "../lib/graph-edit-transactions.mjs";
import {planTerrainStroke,applyTerrainPatch} from "../lib/terrain-brush.mjs";
import {affectedTerrainChunks} from "../lib/terrain-edit-chunks.mjs";

// Small example of an authoritative editor adapter, not a persistent store.
// All changes are prepared on detached data then committed together.
export function createWorkshopAuthoringSession(){
 const width=9,height=9,chunkSize=4;
 const nodes=["a","b","c"].map(id=>({id,ports:[{id:"in",type:"flow",direction:"in",capacity:1},{id:"out",type:"flow",direction:"out",capacity:2}]}));
 const fields=[{id:"strength",type:"number",min:0,max:10,editable:true},{id:"locked",type:"boolean",editable:false}];
 const history=new EditorHistory({record:{strength:5,locked:true},edges:[],heights:new Int32Array(width*height)},8);
 function dirty(patch){const result=affectedTerrainChunks({width,height,chunkSize,patch,halo:1});if(result.status!=="complete")throw Error("dirty chunk budget");return result.chunks}
 function commit({expected,edits=[],graphChanges=[],stamps=[],maxCells=100000}){
  const current=history.view();if(expected!==current.revision)return {status:"stale",revision:current.revision,chunks:[]};
  const state=current.state,proposals=inspectFields({record:state.record,fields,edits,expectedRevision:expected,currentRevision:current.revision});
  if(proposals.receipts.some(x=>x.status!=="proposed")||new Set(proposals.receipts.map(x=>x.field)).size!==proposals.receipts.length)return {status:"invalid_fields",revision:current.revision,chunks:[]};
  const graph=editGraphEdges({nodes,edges:state.edges,revision:current.revision,expected,changes:graphChanges});if(graph.status!=="committed")return {status:graph.status,revision:current.revision,chunks:[]};
  const stroke=planTerrainStroke({width,height,heights:state.heights,stamps,maxCells});if(stroke.status!=="complete")return {status:stroke.status,revision:current.revision,chunks:[]};
  const changes=[];
  const record={...state.record};for(const p of proposals.receipts)record[p.field]=p.value;
  if(proposals.receipts.length)changes.push({field:"record",value:record});
  if(graphChanges.length)changes.push({field:"edges",value:graph.edges});
  const chunks=dirty(stroke.patch);
  if(stroke.patch.length){const applied=applyTerrainPatch({heights:state.heights,patch:stroke.patch});if(applied.status!=="committed")throw Error("detached patch conflict");changes.push({field:"heights",value:state.heights})}
  const result=history.apply({expected,changes});
  return {...result,chunks:result.status==="committed"?chunks:[],terrainChanges:stroke.patch.length};
 }
 function travel(expected,redo){
  const before=history.view(),result=redo?history.redo(expected):history.undo(expected);
  if(result.status!=="committed")return {...result,chunks:[]};
  const after=history.view(),patch=[];for(let i=0;i<before.state.heights.length;i++)if(before.state.heights[i]!==after.state.heights[i])patch.push({index:i,from:before.state.heights[i],to:after.state.heights[i]});
  return {...result,chunks:dirty(patch)};
 }
 return {view:()=>history.view(),commit,undo:expected=>travel(expected,false),redo:expected=>travel(expected,true)};
}
