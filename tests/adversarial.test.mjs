import {test} from "node:test";
import assert from "node:assert/strict";
import {tacticalSearch} from "../lib/adversarial.mjs";
const tree={
 root:{kind:"max",edges:["greedy","safe"],v:0},
 greedy:{kind:"min",edges:["gain","loss"],v:9},
 safe:{kind:"min",edges:["steady","good"],v:5},
 gain:{kind:"terminal",v:10},loss:{kind:"terminal",v:-10},
 steady:{kind:"terminal",v:4},good:{kind:"terminal",v:6}
};
const adapter={turn:s=>tree[s.at].kind,actions:s=>(tree[s.at].edges??[]).map(id=>({id})),apply:(s,id)=>({...s,at:id}),evaluate:s=>tree[s.at].v};
test("opponent response changes greedy choice",()=>{assert.equal(tacticalSearch(adapter,{at:"root"},{depth:1}).selected,"greedy");const r=tacticalSearch(adapter,{at:"root"},{depth:2});assert.equal(r.selected,"safe");assert.equal(r.score,4);assert.equal(r.actions[1].score,-10)});
test("budget preserves last complete horizon",()=>{const r=tacticalSearch(adapter,{at:"root"},{depth:4,maxNodes:3});assert.equal(r.status,"budget");assert.equal(r.depth,1);assert.equal(r.selected,"greedy");assert.equal(r.nodes,3)});
test("no partial root choice before full first layer",()=>{const r=tacticalSearch(adapter,{at:"root"},{maxNodes:1});assert.equal(r.selected,null);assert.equal(r.depth,0)});
test("chance outcomes use exact weighted expectation",()=>{const a={turn:s=>s.turn,actions:s=>s.turn==="max"?[{id:"risk"},{id:"safe"}]:[{id:"win",probability:.25},{id:"lose",probability:.75}],apply:(s,id)=>s.turn==="max"?id==="safe"?{turn:"terminal",v:2}:{turn:"chance",v:0}:{turn:"terminal",v:id==="win"?12:0},evaluate:s=>s.v};const r=tacticalSearch(a,{turn:"max",v:0},{depth:2});assert.equal(r.selected,"risk");assert.equal(r.score,3);assert.throws(()=>tacticalSearch({...a,actions:s=>s.turn==="chance"?[{id:"win",probability:.5}]:a.actions(s)},{turn:"max",v:0},{depth:2}))});
test("alpha-beta agrees with exhaustive minimax on seeded trees",()=>{let seed=7;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);for(let t=0;t<30;t++){const leaves=Array.from({length:81},()=>Math.floor(rand()*50)-25);const a={turn:s=>s.d===4?"terminal":s.d%2?"min":"max",actions:()=>["0","1","2"].map(id=>({id})),apply:(s,id)=>({d:s.d+1,i:s.i*3+Number(id)}),evaluate:s=>s.d===4?leaves[s.i]:0};function oracle(d,i){if(d===4)return leaves[i];const values=[0,1,2].map(j=>oracle(d+1,i*3+j));return d%2?Math.min(...values):Math.max(...values)}const r=tacticalSearch(a,{d:0,i:0},{depth:4});assert.equal(r.score,oracle(0,0));assert.equal(r.depth,4);assert.equal(r.status,"complete")}});
