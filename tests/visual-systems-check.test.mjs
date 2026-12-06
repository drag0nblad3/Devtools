import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
test("CLI returns 0 on passed checks, 1 on failures, 2 on invalid input",()=>{
 const dir=mkdtempSync(join(tmpdir(),"systems-check-")),path=join(dir,"model.json"),cli=fileURLToPath(new URL("../studio/visual-systems/check.mjs",import.meta.url));
 try{
  const model={version:1,name:"Check",stocks:[{id:"fuel",name:"Fuel",initial:0,capacity:10}],flows:[{id:"make",name:"Make",rate:1,priority:0,inputs:[],outputs:[{stock:"fuel",units:1}]}],checks:[{id:"goal",target:"fuel",metric:"final",op:"gte",value:2}]};
  const run=(...args)=>spawnSync(process.execPath,[cli,path,...args],{encoding:"utf8"});
  writeFileSync(path,JSON.stringify(model));
  const passed=run("--ticks","3");assert.equal(passed.status,0);assert.equal(JSON.parse(passed.stdout).checks.rows[0].actual,3);
  const failed=run("--ticks","1");assert.equal(failed.status,1);assert.equal(JSON.parse(failed.stdout).checks.failedCount,1);
  assert.equal(run("--unknown").status,2);assert.equal(run("--seed","-1").status,2);
  writeFileSync(path,JSON.stringify({...model,checks:[]}));assert.equal(run().status,2);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
