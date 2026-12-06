import {mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import {buildDevelopmentIndex} from "../lib/development-index.mjs";
import {buildHealth} from "../studio/codebase-atlas/health.mjs";
import {architectureReport,validateArchitecturePolicy,directoryView} from "../studio/codebase-atlas/architecture.mjs";
import {parseLcov,coverageReport} from "../studio/codebase-atlas/coverage.mjs";
import {buildAssignments,assignmentsMarkdown} from "../studio/codebase-atlas/assignments.mjs";
const revision="a".repeat(40);
const index={...buildDevelopmentIndex({files:[
 {path:"src/core/a.ts",source:'import "../ui/b.ts";\nimport "../other/c.ts";\nexport function a(){}'},
 {path:"src/core/sub/d.ts",source:'import "../a.ts";'},
 {path:"src/ui/b.ts",source:'export function b(){}'},
 {path:"src/other/c.ts",source:'export function c(){}'},
 {path:"tests/a.test.ts",source:'import "../src/core/a.ts";'},
 {path:"src/ui2/e.ts",source:'export function e(){}'}
]}),revision,dirty:false,label:"Fixture"};
const health=buildHealth(index);
test("architecture rule uses component prefixes and most specific layer",()=>{
 const policy={version:1,layers:[{id:"src",prefixes:["src"]},{id:"core",prefixes:["src/core"]},{id:"ui",prefixes:["src/ui"]}],rules:[{id:"core-only",from:"core",allow:["core"],severity:"error"}]};
 const r=architectureReport(index,health,policy);
 assert.equal(r.violationCount,2);assert.equal(r.errorCount,2);assert.equal(r.checked,3);assert.equal(r.unclassifiedEdges,1);
 assert.deepEqual(r.layerCounts,[{id:"src",files:2},{id:"core",files:2},{id:"ui",files:1}]);
 assert.throws(()=>validateArchitecturePolicy({...policy,layers:[...policy.layers,{id:"dup",prefixes:["src"]}]}));
 assert.throws(()=>validateArchitecturePolicy({...policy,rules:[{...policy.rules[0],allow:["unknown"]}]}));
});
test("directory drill-down counts boundary edges, not internal edges",()=>{
 const root=directoryView(health);assert.equal(root.children.find(x=>x.path==="src").files,5);
 assert.deepEqual(root.edges,[{from:"tests",to:"src",count:1}]);
 const src=directoryView(health,"src");
 assert.equal(src.children.find(x=>x.path==="src/core").files,2);assert.equal(src.externalIn,1);
 assert.equal(src.edges.length,2);assert.equal(src.children.find(x=>x.path==="src/core").outgoing,2);
});
test("LCOV matches explicit source root and separates missing from measured zero",()=>{
 const text=["TN:","SF:/checkout/src/core/a.ts","DA:1,1","DA:2,0","LF:2","LH:1","BRDA:2,0,0,-","BRF:1","BRH:0","FNDA:1,a","FNF:1","FNH:1","end_of_record","SF:/checkout/src/ui/b.ts","LF:4","LH:0","end_of_record"].join("\n");
 const parsed=parseLcov(text,{revision,sourcePrefix:"/checkout"});
 const report=coverageReport(index,health,parsed);
 assert.equal(report.aligned,true);assert.equal(report.measuredFiles,2);assert.deepEqual(report.summary.lines,{hit:1,total:6});
 assert.equal(report.rows[0].path,"src/ui/b.ts");assert.equal(report.rows[0].linePercent,0);
 assert.ok(report.missing.includes("src/other/c.ts"));assert.equal(report.rows[0].branches,null);
 assert.equal(coverageReport({...index,dirty:true},health,parsed).aligned,false);
 assert.equal(coverageReport({...index,revision:"b".repeat(40)},health,parsed).aligned,false);
 assert.throws(()=>parseLcov(text.replace("LH:1","LH:2"),{revision,sourcePrefix:"/checkout"}),/Conflicting/);
 assert.throws(()=>parseLcov(text+"\n"+text,{revision,sourcePrefix:"/checkout"}),/Repeated/);
});
test("worker waves serialize overlapping impact and allow disjoint known scopes",()=>{
 const plans={plans:[{kind:"split",paths:["src/core/a.ts"],reason:"a"},{kind:"split",paths:["src/ui/b.ts"],reason:"b"},{kind:"split",paths:["src/ui2/e.ts"],reason:"e"}]};
 const plan=buildAssignments(index,plans,{maxWorkers:2});
 assert.deepEqual(plan.waves.map(w=>w.tasks.map(t=>t.id)),[["atlas-01","atlas-03"],["atlas-02"]]);
 assert.ok(plan.waves[0].tasks[0].tests.includes("tests/a.test.ts"));
 assert.match(assignmentsMarkdown(plan),/Full regression required/);
 assert.equal(buildAssignments({...index,complete:false},plans).waves.length,3);
 assert.equal(buildAssignments({...index,dirty:true},plans).waves.length,3);
});

test("architecture CLI gate reports violations and distinguishes invalid input",()=>{
 const root=mkdtempSync(join(tmpdir(),"atlas-policy-"));
 try{
  const ip=join(root,"index.json"),pp=join(root,"policy.json"),cli=fileURLToPath(new URL("../bin/atlas-policy.mjs",import.meta.url));
  const policy={version:1,layers:[{id:"core",prefixes:["src/core"]},{id:"ui",prefixes:["src/ui"]}],rules:[{id:"core",from:"core",allow:["core"],severity:"error"}]};
  writeFileSync(ip,JSON.stringify(index));writeFileSync(pp,JSON.stringify(policy));
  const run=(...args)=>spawnSync(process.execPath,[cli,ip,pp,...args],{encoding:"utf8"});
  const failed=run();assert.equal(failed.status,1);assert.equal(JSON.parse(failed.stdout).errorCount,1);
  policy.rules[0].severity="warning";writeFileSync(pp,JSON.stringify(policy));
  assert.equal(run().status,0);
  const strict=run("--strict-scope");assert.equal(strict.status,1);assert.equal(JSON.parse(strict.stdout).scopeFailed,true);
  writeFileSync(pp,"invalid JSON");assert.equal(run().status,2);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test("unmapped absolute coverage paths are surfaced without suffix guessing",()=>{
 const coverage=parseLcov("SF:/somewhere/src/ui/b.ts\nLF:3\nLH:1\nend_of_record",{revision});
 const r=coverageReport(index,health,coverage);
 assert.equal(r.measuredFiles,0);assert.ok(r.unmatched.includes("/somewhere/src/ui/b.ts"));
 assert.equal(r.summary.lines.total,0);
});
