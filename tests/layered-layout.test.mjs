import test from "node:test";import assert from "node:assert/strict";
import {generateLayeredLayout,auditLayeredLayout} from "../lib/layered-layout.mjs";
test("stacked independent layers with explicit aligned links",()=>{
 for(let seed=0;seed<20;seed++){
  const spec={width:5,height:5,levels:3,rooms:23,linksPerPair:2,seed},p=generateLayeredLayout(spec);
  assert.equal(p.status,"complete");assert.deepEqual(p,generateLayeredLayout(spec));const a=auditLayeredLayout(p);assert.equal(a.ok,true);assert.equal(a.rooms,69);assert.equal(a.links,4);
  const cut=structuredClone(p);cut.links=cut.links.filter(l=>l.from.level===0);assert.equal(auditLayeredLayout(cut).status,"unreachable");
  const bad=structuredClone(p);bad.links[0].center[0]++;assert.equal(auditLayeredLayout(bad).status,"invalid_connector")
 }
});
test("connector scarcity has explicit shortfall",()=>assert.equal(generateLayeredLayout({width:1,height:1,levels:3,rooms:1}).status,"connector_shortfall"));
