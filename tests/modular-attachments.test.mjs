import test from "node:test";import assert from "node:assert/strict";
import {assembleModules} from "../lib/modular-attachments.mjs";
const socket=(id,position,normal,type="joint")=>({id,type,position,normal,up:[0,1,0]});
const catalog=[{id:"block",bounds:{min:[-.5,-.5,-.5],max:[.5,.5,.5]},cost:2,sockets:[socket("front",[0,0,.5],[0,0,1]),socket("back",[0,0,-.5],[0,0,-1]),socket("right",[.5,0,0],[1,0,0]),socket("left",[-.5,0,0],[-1,0,0])]}];
test("explicit module socket alignment, twists, budget and deterministic results",()=>{
 const spec={catalog,root:{id:"root",part:"block"},attachments:[{id:"a",parent:"root",socket:"front",childSocket:"back",turns:[0]},{id:"b",parent:"a",socket:"front",childSocket:"back",turns:[0]},{id:"c",parent:"root",socket:"right",childSocket:"left",turns:[1]}],seed:7,budget:8};
 const a=assembleModules(spec);assert.equal(a.status,"complete");assert.deepEqual(a,assembleModules(spec));assert.equal(a.spent,8);assert.deepEqual(a.parts.map(p=>p.position.map(x=>Math.round(x*100)/100)),[[0,0,0],[0,0,1],[0,0,2],[1,0,0]]);
 assert.equal(assembleModules({...spec,budget:7}).status,"shortfall");assert.equal(assembleModules({...spec,maxChecks:1}).status,"budget")
});
test("socket reuse and overlap are rejected; no partial assembly asserted",()=>{
 const root={id:"root",part:"block"},attachments=[{id:"a",parent:"root",socket:"front",childSocket:"back",turns:[0]},{id:"b",parent:"a",socket:"back",childSocket:"front",turns:[0]}];
 assert.equal(assembleModules({catalog,root,attachments}).reason,"parent_socket");
 const bad=[...catalog,{id:"internal",bounds:{min:[-.5,-.5,-.5],max:[.5,.5,.5]},sockets:[socket("inside",[0,0,0],[0,0,-1])]}];
 const a=assembleModules({catalog:bad,root,attachments:[{id:"a",parent:"root",socket:"front",parts:["internal"],turns:[0]}]});assert.equal(a.status,"shortfall");assert.equal(a.parts,null);
});
