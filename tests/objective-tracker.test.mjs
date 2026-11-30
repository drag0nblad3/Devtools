import test from "node:test";import assert from "node:assert/strict";import {ObjectiveTracker} from "../lib/objective-tracker.mjs";
test("observed objectives are ordered, deduplicated, optional and resumable",()=>{
 const defs=[{id:"a",event:"done",match:{target:"x"},count:2},{id:"b",event:"inspect",optional:true},{id:"c",event:"finish"}],a=new ObjectiveTracker(defs),b=new ObjectiveTracker(defs);
 a.observe(1,"done",{target:"y"});a.observe(2,"done",{target:"x"});assert.equal(a.observe(2,"done",{target:"x"}).status,"duplicate");assert.equal(a.view().progress[0],1);
 assert.equal(a.observe(3,"done",{target:"x"}).completed,"a");assert.equal(a.skip().skipped,"b");assert.ok(b.restore(a.checkpoint()));assert.deepEqual(a.observe(4,"finish"),b.observe(4,"finish"));
 assert.equal(a.view().status,"complete");a.dismiss();assert.equal(a.view().status,"dismissed");a.restart();assert.equal(a.observe(4,"done",{target:"x"}).status,"duplicate");assert.equal(a.view().current,"a");
});
