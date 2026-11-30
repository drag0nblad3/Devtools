import test from "node:test";
import assert from "node:assert/strict";
import {firstReplayDivergence,inspectReplayState,diffState} from "../lib/replay-diff.mjs";
import {fingerprint} from "../lib/simulation.mjs";
const row=(step,v)=>({step,hash:fingerprint(v)});
test("replay traces distinguish first divergence, unaligned samples and truncated trace",()=>{
 const a=[row(0,0),row(4,4),row(8,8)],b=[row(0,0),row(4,5),row(8,8)];
 assert.deepEqual(firstReplayDivergence(a,b),{status:"diverged",step:4,lastMatchingStep:0,beforeHash:a[1].hash,afterHash:b[1].hash});
 assert.equal(firstReplayDivergence(a,a.slice(0,2)).status,"length_mismatch");
 assert.equal(firstReplayDivergence(a,[row(0,0),row(3,3)]).status,"unaligned");
 assert.deepEqual(firstReplayDivergence(a,a),{status:"equal",lastMatchingStep:8});
 assert.throws(()=>firstReplayDivergence([a[1],a[0]],b));
});
test("state diff reports escaped paths, missing versus null and types without dumping data",()=>{
 const a={"a/b~":{x:null,secret:"before"},arr:[1,2]},b={"a/b~":{secret:"after",y:null},arr:[1,"2",3]};
 const r=inspectReplayState(a,b);assert.equal(r.status,"different");
 assert.deepEqual(r.differences.map(x=>[x.path,x.reason]),[["/a~1b~0/secret","value"],["/a~1b~0/x","removed"],["/a~1b~0/y","added"],["/arr/1","type"],["/arr/2","added"]]);
 assert.ok(r.differences.every(x=>!Object.hasOwn(x.before,"value")));
 assert.equal(diffState({a:1},{a:2},{includeValues:true}).differences[0].after.value,2);
 assert.equal(inspectReplayState({b:2,a:1},{a:1,b:2}).status,"equal");
});
test("bounded traversal never reports equality for an unfinished comparison",()=>{
 const a={x:{y:{z:1}}},b={x:{y:{z:2}}};
 assert.equal(diffState(a,b,{maxDepth:1}).status,"budget");
 assert.equal(diffState(a,b,{maxNodes:2}).status,"budget");
 assert.equal(diffState([1,2,3],[4,5,6],{maxDifferences:1}).differences.length,1);
 assert.equal(diffState([1,2,3],[4,5,6],{maxDifferences:1}).status,"budget");
});
