import test from "node:test";import assert from "node:assert/strict";
import {searchReachability,capabilityReachability} from "../lib/state-reachability.mjs";
test("state search includes inventory, shortest witness and bounded uncertainty",()=>{
 const spec={nodes:[{id:"start"},{id:"key",grants:["permit"]},{id:"end"}],edges:[{id:"a",from:"start",to:"key"},{id:"b",from:"key",to:"start"},{id:"c",from:"start",to:"end",requires:["permit"]}],start:"start",goal:"end"};
 const r=capabilityReachability(spec);assert.equal(r.status,"reachable");assert.deepEqual(r.witness,["a","b","c"]);
 assert.equal(capabilityReachability({...spec,nodes:spec.nodes.map(n=>({id:n.id}))}).status,"unreachable");
 assert.equal(capabilityReachability(spec,{maxStates:1}).status,"budget");
});
test("consumable state and dead ends: exact full state rather than room-only visited",()=>{
 const rules={goal:s=>s.n===3,transitions:s=>s.n===0?[{action:"take",state:{n:0,key:1}},...(s.key?[{action:"use",state:{n:3,key:0}}]:[])]:[]};
 assert.deepEqual(searchReachability({n:0,key:0},rules).witness,["take","use"]);
 assert.equal(searchReachability({n:0,key:0},{...rules,maxEdges:1}).status,"budget")
});
