import test from "node:test";
import assert from "node:assert/strict";
import {runAssuranceExample} from "../examples/feature-completion.mjs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {planRecommendedAdoption,listToolkitProfiles} from "../lib/toolkit-adoption-advisor.mjs";
import {createPack,verifyPack} from "../lib/pack.mjs";
import {auditToolLock} from "../lib/tool-lock.mjs";
test("actual game playtest, tournament and restored coordination compose",()=>{
 const r=runAssuranceExample();assert.equal(r.campaign.runs,48);assert.equal(r.campaign.counts.complete,24);assert.equal(r.campaign.counts.failed,24);assert.equal(r.campaign.failures[0].reproducible,true);assert.deepEqual(r.campaign.failures[0].reduced,["exploit"]);
 assert.equal(r.balance.trainGames,2448);assert.equal(r.balance.holdoutGames,2448);assert.equal(r.ownership,true);assert.equal(r.coordinator.jobs,122);assert.equal(r.coordinator.restoredParity,true);
});
test("all profile catalogs resolve; isolated assurance bundle executes",async()=>{
 const root=fileURLToPath(new URL("../",import.meta.url)),revision="a".repeat(40),temp=mkdtempSync(join(tmpdir(),"devtools-assurance-"));
 try{
  for(const p of listToolkitProfiles()){const plan=planRecommendedAdoption(root,p.id,{mode:"both",revision});assert.ok(plan.files.length);assert.equal(auditToolLock(root,plan.lock,{revision}).ok,true)}
  const plan=planRecommendedAdoption(root,"development-assurance",{mode:"reference",revision}),dest=join(temp,"bundle");assert.equal(createPack(root,plan.recipe,dest).ok,true);assert.equal(verifyPack(dest).files,plan.files.length);assert.equal(auditToolLock(root,plan.lock,{revision,destination:dest}).ok,true);
  const {MultirateSystems}=await import(pathToFileURL(join(dest,"lib/multirate-systems.mjs")).href);const a=new MultirateSystems([{id:"job",version:1,period:5,initial:0,step:({state})=>state+1}]);assert.equal(a.advance(50).jobs,11);
 }finally{rmSync(temp,{recursive:true,force:true})}
});
