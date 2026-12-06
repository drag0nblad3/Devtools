import test from "node:test";
import assert from "node:assert/strict";
import {sourceHealthSignals} from "../lib/source-health-signals.mjs";
import {buildDevelopmentIndex} from "../lib/development-index.mjs";
import {buildHealth,checkIndex} from "../studio/codebase-atlas/health.mjs";
import {maintenanceReport} from "../studio/codebase-atlas/maintenance.mjs";
const shared=[
 "const inventory = resolveInventory(actor, options);",
 "const available = inventory.filter(item => item.active);",
 "const normalized = available.map(item => normalizeItem(item));",
 "const result = normalized.filter(item => item.quantity > 0);",
 "const ordered = result.sort((a,b) => a.order - b.order);",
 "return ordered.map(item => serializeItem(item));"
].join("\n");
test("decision tokens exclude quoted text and comments; declaration regions bounded",()=>{
 const text='export function apply(){\n // if for while\n const s="if && while";\n if (a && b) return 1;\n /* while\n catch */\n}\nexport function next(){return 2;}';
 const s=sourceHealthSignals("a.ts",text,[{role:"function",name:"apply",line:1},{role:"function",name:"next",line:8}]);
 assert.equal(s.decisionTokens,2);
 assert.deepEqual(s.regions.map(r=>[r.start,r.end,r.decisions]),[[1,7,2],[8,8,0]]);
});
test("Python/Godot comment masking and bounded block metadata",()=>{
 const s=sourceHealthSignals("a.gd","func tick():\n # if and or\n if ready and alive:\n  pass",[{role:"function",name:"tick",line:1}]);
 assert.equal(s.decisionTokens,2);
 const large=Array.from({length:500},(_,i)=>"const value"+i+" = resolveLongNamedVariable("+i+");").join("\n");
 const b=sourceHealthSignals("b.ts",large,[]);
 assert.equal(b.blocks.length,256);assert.equal(b.blocksTruncated,true);
 assert.ok(b.blocks.every(o=>/^[a-f0-9]{16}$/.test(o.key)&&o.start<=o.end));
 assert.ok(!JSON.stringify(b).includes("resolveLongNamedVariable"));
});
test("source block matches report exact locations and plans do not overlap",()=>{
 const files=[
  {path:"src/a.ts",source:'import "./b.ts";\nexport function a(){\n'+shared+'\n}'},
  {path:"src/b.ts",source:'import "./a.ts";\nexport function b(){\n'+shared+'\n}'},
  {path:"src/large.ts",source:'export function giant(){\n'+Array.from({length:100},(_,i)=>"if (condition"+i+") process("+i+");").join("\n")+"\n}"},
  {path:"tests/a.test.ts",source:'import "../src/a.ts";'}
 ];
 const index=buildDevelopmentIndex({files}),health=buildHealth(index);
 const report=maintenanceReport(index,health);
 assert.equal(report.metadataFiles,4);
 assert.ok(report.hotRegions.some(r=>r.path==="src/large.ts"&&r.decisions===100));
 assert.ok(report.cloneGroups.some(g=>g.occurrences.some(o=>o.path==="src/a.ts")&&g.occurrences.some(o=>o.path==="src/b.ts")));
 assert.equal(report.plans[0].kind,"cycle");
 assert.ok(report.plans[0].tests.includes("tests/a.test.ts"));
 assert.ok(report.plans.some(p=>p.paths.includes("src/large.ts")));
 const targets=report.plans.flatMap(p=>p.paths);assert.equal(targets.length,new Set(targets).size);
 assert.ok(report.plans.every(p=>p.fullRegressionRequired));
});
test("older indexes are usable and are refreshed on rebuilding",()=>{
 const files=[{path:"a.ts",source:"export function a(){return 1;}"}];
 const first=buildDevelopmentIndex({files});
 const old={...first,files:first.files.map(({healthSignals,...f})=>f)};
 assert.equal(maintenanceReport(old,buildHealth(old)).metadataFiles,0);
 const rebuilt=buildDevelopmentIndex({files,previous:old});assert.equal(rebuilt.reused,0);
 const again=buildDevelopmentIndex({files,previous:rebuilt});assert.equal(again.reused,1);
 assert.throws(()=>checkIndex({...first,files:[{...first.files[0],healthSignals:{version:1}}]}));
});

test("structural fingerprints find consistent renaming but preserve member names",()=>{
 const a=["const total = input.map(item => item.price);","const selected = total.filter(value => value > 3);","const count = selected.reduce((sum, value) => sum + value, 0);","if (count > limit) return selected.slice(0, limit);","const result = selected.concat(extra);","return result.map(value => value + count);"].join("\n");
 const b=a.replaceAll(/\b(total|input|item|selected|value|count|sum|limit|result|extra)\b/g,(_,n)=>"v_"+n);
 const index=buildDevelopmentIndex({files:[{path:"a.ts",source:a},{path:"b.ts",source:b}]});
 const report=maintenanceReport(index,buildHealth(index));
 assert.equal(report.cloneGroups.length,0);
 assert.ok(report.structuralGroups.some(g=>g.fileCount===2));
 const changed=buildDevelopmentIndex({files:[{path:"a.ts",source:a},{path:"b.ts",source:b.replace(".price",".weight")}]});
 assert.equal(maintenanceReport(changed,buildHealth(changed)).structuralGroups.length,0);
});
