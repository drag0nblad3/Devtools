import test from "node:test";
import assert from "node:assert/strict";
import {numericPatch,applyNumericPatch} from "../lib/numeric-patches.mjs";
test("sparse contiguous changes reproduce exact values including signed zero",()=>{
 const a=new Float64Array(100000),b=a.slice();b[0]=-0;b[8]=2;b[9]=3;b[99999]=5;
 const p=numericPatch(a,b,{base:7,to:9});assert.equal(p.changed,4);assert.deepEqual([...p.starts],[0,8,99999]);assert.deepEqual([...p.lengths],[1,2,1]);
 assert.equal(applyNumericPatch(a,6,p).status,"stale_or_invalid");assert.equal(applyNumericPatch(a,7,p).revision,9);assert.deepEqual(a,b);
 assert.equal(p.values.byteLength+p.starts.byteLength+p.lengths.byteLength,56);
});
test("invalid runs and nonfinite values do not partially update",()=>{
 const a=Float64Array.from([1,2,3,4]),b=Float64Array.from([9,2,8,4]),p=numericPatch(a,b),before=a.slice();
 p.starts[1]=0;assert.throws(()=>applyNumericPatch(a,0,p));assert.deepEqual(a,before);
 const q=numericPatch(a,b);q.values[1]=NaN;assert.throws(()=>applyNumericPatch(a,0,q));assert.deepEqual(a,before);
});
test("run cap explicit, unchanged buffers and aliasing safe",()=>{
 const a=Float64Array.from([1,2,3,4]),b=Float64Array.from([9,2,8,4]);
 assert.equal(numericPatch(a,b,{maxRuns:1}).status,"snapshot_required");
 const p=numericPatch(a,a);assert.equal(p.changed,0);assert.equal(applyNumericPatch(a,0,p).revision,1);
 const q={status:"delta",base:1,to:2,length:4,starts:Uint32Array.from([1]),lengths:Uint32Array.from([3]),values:a.subarray(0,3),changed:3};
 applyNumericPatch(a,1,q);assert.deepEqual([...a],[1,1,2,3]);
});
