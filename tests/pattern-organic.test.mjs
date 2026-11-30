import test from "node:test";import assert from "node:assert/strict";
import {learnPatterns,synthesizePatterns} from "../lib/pattern-synthesis.mjs";import {organicLayout} from "../lib/organic-layout.mjs";
test("every overlapping window comes from learned catalog and pins remain exact",()=>{
 const example=[["a","b","a"],["b","a","b"],["a","b","a"]],catalog=learnPatterns(example),a=synthesizePatterns(catalog,{width:9,height:7,pins:[{x:0,y:0,symbol:"a"}],seed:8});
 assert.equal(a.status,"solved");assert.deepEqual(a,synthesizePatterns(catalog,{width:9,height:7,pins:[{x:0,y:0,symbol:"a"}],seed:8}));assert.equal(a.cells[0],"a");
 const allowed=new Set(catalog.patterns.map(p=>JSON.stringify(p.pattern)));
 for(let y=0;y<6;y++)for(let x=0;x<8;x++)assert.ok(allowed.has(JSON.stringify([a.cells[y*9+x],a.cells[y*9+x+1],a.cells[(y+1)*9+x],a.cells[(y+1)*9+x+1]])));
 assert.equal(synthesizePatterns(catalog,{width:3,height:3,pins:[{x:0,y:0,symbol:"a"},{x:1,y:0,symbol:"a"}]}).status,"unsatisfiable");
});
test("organic connectivity, closed boundary, repeatability and explicit empty",()=>{
 for(let seed=0;seed<50;seed++){
  const opts={width:40,height:30,seed,density:.55,iterations:3,minArea:2},a=organicLayout(opts);assert.deepEqual(a,organicLayout(opts));assert.equal(a.status,"complete");assert.equal(a.components,1);
  assert.ok(a.floor.every((v,i)=>i%40===0||i%40===39||i<40||i>=1160?v===0:true))
 }
 assert.equal(organicLayout({width:10,height:10,density:0}).status,"empty");
 const a=organicLayout({width:20,height:20,density:.5,iterations:0,connectivity:"largest"});assert.equal(a.components,1);
});
