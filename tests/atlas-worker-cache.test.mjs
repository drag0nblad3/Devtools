import test from "node:test";
import assert from "node:assert/strict";
import {Worker} from "node:worker_threads";
import {buildStandalone} from "../studio/codebase-atlas/build.mjs";
import {executeAtlasTask} from "../studio/codebase-atlas/worker-client.mjs";
import {runAtlasTask} from "../studio/codebase-atlas/worker-tasks.mjs";
import {githubIndex,createPublicScanCache} from "../studio/codebase-atlas/sources.mjs";
const payload={files:[{path:"src/main.ts",source:'import "./dep.ts";'},{path:"src/dep.ts",source:"export function dep(){}"}]};
test("embedded worker computes real index and workspace reports equivalent to fallback",async()=>{
 const source=buildStandalone().match(/<script type="text\/plain" id="atlas-worker-source">([\s\S]*?)<\/script>/)[1];
 // Run the actual standalone worker code in a separate Node thread, adapting
 // only the message transport to the browser worker contract.
 const open=()=>{
  const thread=new Worker('const {parentPort}=require("node:worker_threads");const self={postMessage:v=>parentPort.postMessage(v)};'+source+'\nparentPort.on("message",data=>self.onmessage({data}));',{eval:true});
  const worker={postMessage:v=>thread.postMessage(v),terminate:()=>thread.terminate()};
  thread.on("message",data=>worker.onmessage?.({data}));thread.on("error",e=>worker.onerror?.(e));
  return {worker,release:()=>{}};
 };
 const modes=[],options={open,onMode:m=>modes.push(m),fallback:()=>{throw Error("unexpected fallback")}};
 const index=await executeAtlasTask("index",payload,options);
 assert.deepEqual(index,runAtlasTask("index",payload));
 const reportPayload={index,thresholds:{large:500,fanOut:12,fanIn:15},maxWorkers:4};
 assert.deepEqual(await executeAtlasTask("workspace",reportPayload,options),runAtlasTask("workspace",reportPayload));
 assert.deepEqual(modes,["worker","worker"]);
});
test("abort terminates worker and releases resources; unavailable worker falls back",async()=>{
 let terminated=0,released=0;
 const signal=new AbortController(),worker={postMessage(){},terminate(){terminated++;}};
 const promise=executeAtlasTask("index",payload,{signal:signal.signal,open:()=>({worker,release:()=>released++})});
 signal.abort();
 await assert.rejects(promise,{name:"AbortError"});assert.equal(terminated,1);assert.equal(released,1);
 const modes=[];
 assert.deepEqual(await executeAtlasTask("index",payload,{open:()=>{throw Error("blocked");},onMode:m=>modes.push(m)}),runAtlasTask("index",payload));
 assert.deepEqual(modes,["main-thread"]);
});
test("worker computation error is not retried on UI thread",async()=>{
 const worker={terminate(){},postMessage(){this.onmessage({data:{ok:false,error:"invalid index"}});}};
 await assert.rejects(executeAtlasTask("index",payload,{open:()=>({worker,release(){}}),fallback:()=>{throw Error("unexpected fallback")}}),/invalid index/);
});
test("public repeat scan caches blobs and refreshes resolved paths",async()=>{
 const sha=c=>c.repeat(40);
 let revision=sha("a"),paths=[{path:"src/main.ts",sha:sha("1"),size:20},{path:"src/dep.ts",sha:sha("2"),size:20}],raw=0;
 const cache=createPublicScanCache();
 const request=async(url,signal,json=true)=>{
  if(!json){raw++;return url.endsWith("/main.ts")?'import "./dep";':"export function dep(){}";}
  if(url.includes("/commits/"))return {sha:revision,commit:{tree:{sha:sha("f")}}};
  if(url.includes("/git/trees/"))return {tree:paths.map(p=>({...p,type:"blob",mode:"100644"})),truncated:false};
  return {default_branch:"main"};
 };
 const a=await githubIndex("owner/project",{cache,request});assert.equal(raw,2);
 assert.equal(a.scanStats.cacheHits,0);
 assert.deepEqual(a.files.find(f=>f.path==="src/main.ts").dependencies,["src/dep.ts"]);
 revision=sha("b");paths=[paths[0],{...paths[1],path:"src/other.ts"}];
 const b=await githubIndex("owner/project",{cache,request});
 assert.equal(raw,2);assert.equal(b.scanStats.cacheHits,2);assert.equal(b.scanStats.metadataReused,1);
 assert.deepEqual(b.files.find(f=>f.path==="src/main.ts").dependencies,["src/dep"]);
 assert.equal(cache.summary().blobs,2);
 cache.clear();await githubIndex("owner/project",{cache,request});assert.equal(raw,4);
 await githubIndex("owner/different",{cache,request});assert.equal(raw,6);
});
test("clearing cache invalidates a pending commit",()=>{
 const cache=createPublicScanCache(),ticket=cache.begin("owner/repo").ticket;
 cache.clear();cache.commit(ticket,"owner/repo",new Map([["sha","source"]]),{});
 assert.equal(cache.summary().blobs,0);
});
