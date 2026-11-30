import test from "node:test";import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,rmSync,readFileSync,mkdirSync,symlinkSync} from "node:fs";
import {tmpdir} from "node:os";import {join} from "node:path";
import {runSceneRegression,validateScenePlan} from "../lib/scene-regression.mjs";
test("scene plan is bounded and strict, logs failures and continues",()=>{
 const dir=mkdtempSync(join(tmpdir(),"devtools-scene-test-")),root=join(dir,"project");mkdirSync(root);
 let report;
 try{
  writeFileSync(join(root,"project.godot"),"config_version=5");writeFileSync(join(root,"check.gd"),"extends SceneTree");
  writeFileSync(join(dir,"other.gd"),"outside");symlinkSync(join(dir,"other.gd"),join(root,"escape.gd"));
  const c={id:"a",script:"check.gd",marker:"CHECK_OK"},plan={version:1,cases:[c,{...c,id:"b"}]};
  assert.throws(()=>validateScenePlan(root,{version:1,cases:[{...c,script:"../other.gd"}]}));
  assert.throws(()=>validateScenePlan(root,{version:1,cases:[{...c,script:"escape.gd"}]}));
  assert.throws(()=>validateScenePlan(root,{version:1,cases:[c,c]}));
  let calls=0;report=runSceneRegression(root,plan,{run:(exe,args,opts)=>{
   assert.deepEqual(args.slice(0,2),["--headless","--path"]);assert.equal(opts.timeout,30000);
   calls++;return {status:0,stdout:calls===1?"CHECK_OK\nSCRIPT ERROR: injected":"CHECK_OK",stderr:""}
  }});
  assert.equal(calls,2);assert.equal(report.ok,false);assert.equal(report.results[0].ok,false);assert.equal(report.results[1].ok,true);assert.match(readFileSync(report.results[0].log,"utf8"),/injected/);
 }finally{if(report)rmSync(report.logs,{recursive:true,force:true});rmSync(dir,{recursive:true,force:true})}
});
