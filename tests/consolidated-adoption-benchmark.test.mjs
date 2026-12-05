import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {planAdvancedProfile} from "../lib/advanced-adoption-profiles.mjs";
import {createPack,verifyPack} from "../lib/pack.mjs";
import {auditToolLock} from "../lib/tool-lock.mjs";
import {runConsolidatedBenchmarks} from "../examples/consolidated-benchmark.mjs";
const root=fileURLToPath(new URL("../",import.meta.url)),revision="b".repeat(40);
test("standalone staged contact profile runs outside the source tree",async()=>{
 const temp=mkdtempSync(join(tmpdir(),"devtools-consolidated-"));
 try{
  const target=join(temp,"consumer"),plan=planAdvancedProfile(root,"contact-animation",{mode:"reference",revision});
  assert.ok(plan.files.some(f=>f.source==="lib/two-bone-ik.mjs"));assert.ok(plan.files.some(f=>f.source==="lib/support-polygon.mjs"));
  assert.equal(createPack(root,plan.recipe,target).ok,true);assert.equal(verifyPack(target).files,plan.files.length);
  assert.equal(auditToolLock(root,plan.lock,{revision,destination:target}).ok,true);
  const {realizeContactFrame}=await import(pathToFileURL(join(target,"lib","contact-ik-realization.mjs")).href);
  const result=realizeContactFrame({targets:[],chains:[],center:[0,0,0],supportContacts:[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1]],minimumMargin:.5});
  assert.equal(result.status,"complete");
 }finally{rmSync(temp,{recursive:true,force:true})}
});
test("benchmark cases exercise real modules and deterministic results",()=>{
 let time=0;const x=runConsolidatedBenchmarks({repeats:2,warmup:0,hardware:"synthetic clock test",clock:()=>++time});
 assert.equal(x.length,4);assert.ok(x.every(r=>r.samples_ms.length===2&&r.samples_ms.every(v=>v===1)));
 assert.equal(x.find(r=>r.case==="mixed-detail-migration").metrics.transfers,200);
 assert.equal(x.find(r=>r.case==="adaptive-score").metrics.frames,64000);
});
