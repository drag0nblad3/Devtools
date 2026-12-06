import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {summarizeHistory,historyHotspots} from "../studio/codebase-atlas/history.mjs";
import {buildDevelopmentIndex} from "../lib/development-index.mjs";
import {buildHealth} from "../studio/codebase-atlas/health.mjs";
const revision="a".repeat(40);
test("bounded history excludes paths and counts each commit once",()=>{
 const raw=["","atlas-commit:"+revision+":120","","\na.ts","a.ts","secrets/key.ts","atlas-commit:"+"b".repeat(40)+":100","\na.ts","b.ts","atlas-commit:"+"c".repeat(40)+":90","a.ts"].join("\0");
 const h=summarizeHistory(raw,{revision,maxCommits:2});
 assert.equal(h.commits,2);assert.equal(h.truncated,true);assert.equal(h.oldest,100);assert.equal(h.newest,120);
 assert.deepEqual(h.files,[{path:"a.ts",commits:2,lastChanged:120},{path:"b.ts",commits:1,lastChanged:100}]);
 const index={...buildDevelopmentIndex({files:[{path:"a.ts",source:"export const a=1;"}]}),revision,dirty:false};
 assert.equal(historyHotspots(index,buildHealth(index),h).rows[0].commits,2);
 assert.equal(historyHotspots({...index,dirty:true},buildHealth(index),h).aligned,false);
 assert.equal(historyHotspots({...index,revision:"b".repeat(40)},buildHealth(index),h).aligned,false);
});
test("history CLI parses actual Git name-only NUL records and refuses overwrite",()=>{
 const root=mkdtempSync(join(tmpdir(),"atlas-history-"));
 try{
  const git=(...args)=>execFileSync("git",["-C",root,...args],{encoding:"utf8",stdio:["ignore","pipe","pipe"]});
  git("init","-q");git("config","user.name","Atlas test");git("config","user.email","atlas@example.invalid");
  writeFileSync(join(root,"a.ts"),"export const a=1;");git("add","a.ts");git("commit","-qm","first");
  writeFileSync(join(root,"a.ts"),"export const a=2;");writeFileSync(join(root,"b.ts"),"export const b=2;");
  git("add","a.ts","b.ts");git("commit","-qm","second");
  const cli=fileURLToPath(new URL("../bin/atlas-history.mjs",import.meta.url)),out=join(root,"history.json");
  execFileSync(process.execPath,[cli,root,out,"2"]);
  const h=JSON.parse(readFileSync(out,"utf8"));assert.equal(h.revision,git("rev-parse","HEAD").trim());
  assert.equal(h.files.find(f=>f.path==="a.ts").commits,2);assert.equal(h.files.find(f=>f.path==="b.ts").commits,1);assert.equal(h.truncated,false);
  assert.throws(()=>execFileSync(process.execPath,[cli,root,out,"2"],{stdio:"pipe"}));
 }finally{rmSync(root,{recursive:true,force:true});}
});
