import test from "node:test";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {parallelMap} from "../lib/parallel-map.mjs";
import task from "./fixtures/map-kernel.mjs";
const modulePath=fileURLToPath(new URL("./fixtures/map-kernel.mjs",import.meta.url));
test("dynamic worker map preserves input order and isolates task errors",async()=>{
 const inputs=Array.from({length:31},(_,id)=>({id,count:1000+id*47,factor:id%3,fail:id===13}));
 const result=await parallelMap(modulePath,inputs,{workers:3});
 for(let i=0;i<inputs.length;i++){
  if(i===13)assert.deepEqual(result[i],{status:"failed",error:"fixture failure"});
  else assert.deepEqual(result[i],{status:"complete",value:await task(inputs[i])});
 }
 assert.deepEqual(await parallelMap(modulePath,[],{workers:1}),[]);
});
test("worker map validates limits and missing module fails cleanly",async()=>{
 await assert.rejects(parallelMap(modulePath,[{}],{workers:0}));
 await assert.rejects(parallelMap(modulePath+".missing",[{}],{workers:1}));
});
