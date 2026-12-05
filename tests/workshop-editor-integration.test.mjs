import {test} from "node:test";
import assert from "node:assert/strict";
import {planTerrainBrush,planTerrainStroke,applyTerrainPatch} from "../lib/terrain-brush.mjs";
import {createWorkshopAuthoringSession} from "../examples/workshop-authoring-session.mjs";
test("stroke matches sequential stamps including overlap and intermediate clamping",()=>{
 const heights=new Int32Array(25),stamps=[{x:2,y:2,radius:1,delta:8},{x:2,y:2,radius:1,delta:-3},{x:3,y:2,radius:1,delta:5}],args={width:5,height:5,min:-5,max:6};
 const expected=heights.slice();for(const s of stamps){const p=planTerrainBrush({...args,heights:expected,...s});assert.equal(applyTerrainPatch({heights:expected,patch:p.patch}).status,"committed")}
 const result=planTerrainStroke({...args,heights,stamps});assert.equal(result.status,"complete");assert.ok(heights.every(x=>x===0));assert.equal(new Set(result.patch.map(p=>p.index)).size,result.patch.length);assert.equal(applyTerrainPatch({heights,patch:result.patch}).status,"committed");assert.deepEqual(heights,expected);
 assert.equal(applyTerrainPatch({heights,patch:result.patch,reverse:true}).status,"committed");assert.ok(heights.every(x=>x===0));
});
test("stroke cancels net-zero stamps and does not publish partial budgeted results",()=>{
 const heights=new Int32Array(9),stamps=[{x:1,y:1,radius:0,delta:4},{x:1,y:1,radius:0,delta:-4}];
 const args={width:3,height:3,heights,stamps};assert.deepEqual(planTerrainStroke(args).patch,[]);assert.deepEqual(planTerrainStroke({...args,maxCells:1}),{status:"budget",patch:[],checks:1});assert.equal(planTerrainStroke({...args,maxChanges:0}).status,"budget");assert.ok(heights.every(x=>x===0));
});
test("stroke reverses only if every expected height still matches",()=>{
 const heights=new Int32Array(9),stroke=planTerrainStroke({width:3,height:3,heights,stamps:[{x:1,y:1,radius:1,delta:4}]});applyTerrainPatch({heights,patch:stroke.patch});heights[4]=7;const before=heights.slice();assert.equal(applyTerrainPatch({heights,patch:stroke.patch,reverse:true}).status,"conflict");assert.deepEqual(heights,before);
});
const edge=(id,from,to)=>({id,from,to,output:"out",input:"in"});
test("editor adapter commits graph, fields and terrain in one history revision",()=>{
 const s=createWorkshopAuthoringSession(),args={expected:0,edits:[{id:"field",field:"strength",value:8}],graphChanges:[{id:"edge",kind:"add",edge:edge("ab","a","b")}],stamps:[{x:4,y:4,radius:1,delta:4}]};
 const r=s.commit(args);assert.equal(r.status,"committed");assert.equal(r.revision,1);assert.equal(r.terrainChanges,5);assert.equal(r.chunks.length,4);const view=s.view();assert.equal(view.state.record.strength,8);assert.equal(view.state.edges.length,1);assert.equal(view.state.heights[40],4);
 assert.equal(s.commit(args).status,"stale");assert.equal(s.undo(1).revision,2);assert.equal(s.view().state.record.strength,5);assert.equal(s.view().state.edges.length,0);assert.ok(s.view().state.heights.every(x=>x===0));assert.equal(s.redo(2).revision,3);assert.deepEqual(s.view().state,view.state);
});
test("rejected graph, read-only field and stroke budget leave all editor state unchanged",()=>{
 const s=createWorkshopAuthoringSession(),initial=s.view(),stamps=[{x:4,y:4,radius:1,delta:4}];
 const cycle=[{id:"1",kind:"add",edge:edge("ab","a","b")},{id:"2",kind:"add",edge:edge("ba","b","a")}];
 assert.equal(s.commit({expected:0,stamps,graphChanges:cycle}).status,"cycle");assert.deepEqual(s.view(),initial);
 assert.equal(s.commit({expected:0,stamps,edits:[{id:"x",field:"locked",value:false}]}).status,"invalid_fields");assert.deepEqual(s.view(),initial);
 assert.equal(s.commit({expected:0,stamps,maxCells:1,edits:[{id:"x",field:"strength",value:9}]}).status,"budget");assert.deepEqual(s.view(),initial);
});
