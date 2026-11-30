import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
const run=(...args)=>spawnSync(process.execPath,["bin/content-check.mjs",...args],{cwd:root,encoding:"utf8",timeout:10000});
test("CLI reports content hash or bounded errors without modifying source",()=>{
 const ok=run("examples/content-schema.json","examples/content-records.json");
 assert.equal(ok.status,0,ok.stderr);const report=JSON.parse(ok.stdout);assert.equal(report.records,3);assert.match(report.hash,/^[a-f0-9]{64}$/);
 const dir=mkdtempSync(join(tmpdir(),"devtools-content-"));
 try{
  const path=join(dir,"invalid.json");
  writeFileSync(path,JSON.stringify({groups:[{type:"transformation",records:[{id:"invalid",inputs:["missing"],output:"missing",cost:0}]}]}));
  const bad=run("examples/content-schema.json",path,"1");
  assert.equal(bad.status,1);assert.equal(JSON.parse(bad.stdout).total,3);assert.equal(JSON.parse(bad.stdout).truncated,true);
  assert.equal(run("examples/content-schema.json",path,"0").status,1);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
