import test from "node:test";
import assert from "node:assert/strict";
import {buildDevelopmentIndex,analyzeDevelopmentIndex,createDevelopmentAnalyzer} from "../lib/development-index.mjs";
const file=(path,source="")=>({path,source});
const row=(index,path)=>index.files.find(f=>f.path===path);
test("Python absolute, relative and package-member imports",()=>{
 const files=[file("src/pkg/__init__.py"),file("src/pkg/util.py"),file("src/pkg/sub/__init__.py"),file("src/pkg/sub/run.py","from .. import util\nfrom pkg import util as helper\nimport pkg.util as u\nimport os")];
 const r=row(buildDevelopmentIndex({files}),"src/pkg/sub/run.py");
 assert.deepEqual(r.dependencies,["src/pkg/__init__.py","src/pkg/util.py"]);
 assert.ok(r.unresolvedHints.some(h=>h.value==="os"));
});
test("Godot resource paths use nearest project and do not cross projects",()=>{
 const files=[file("a/project.godot"),file("b/project.godot"),file("a/scripts/main.gd",'extends Node\nconst X = preload("res://scripts/x.gd")\nconst Y = preload("y.gd")\n# preload("res://scripts/z.gd")'),file("a/scripts/x.gd"),file("a/scripts/y.gd"),file("b/scripts/x.gd"),file("a/scripts/z.gd")];
 const r=row(buildDevelopmentIndex({files}),"a/scripts/main.gd");
 assert.deepEqual(r.dependencies,["a/scripts/x.gd","a/scripts/y.gd"]);
});
test("TypeScript runtime extensions, alias uncertainty and incremental target changes",()=>{
 const a=file("src/main.ts",'import {x} from "./x.js";\nimport {y} from "@/y";');
 const x=file("src/x.ts"),y=file("src/y.ts");
 const first=buildDevelopmentIndex({files:[a,x,y]});
 assert.deepEqual(row(first,a.path).dependencies,["src/x.ts"]);
 assert.deepEqual(row(first,a.path).unresolvedHints,[{kind:"alias",value:"@/y"}]);
 const second=buildDevelopmentIndex({files:[a,x,y,file("src/x.tsx")],previous:first});
 assert.deepEqual(row(second,a.path).dependencies,["src/x.js"]);assert.equal(second.reused,3);
 const third=buildDevelopmentIndex({files:[a,x,y,file("src/x.js")],previous:second});
 assert.deepEqual(row(third,a.path).dependencies,["src/x.js"]);
});
test("legacy source extraction refreshes metadata",()=>{
 const files=[file("a.py","import b"),file("b.py")],old=buildDevelopmentIndex({files});
 delete old.files[0].dependencyAdapterVersion;
 const fresh=buildDevelopmentIndex({files,previous:old});
 assert.equal(fresh.reused,1);assert.deepEqual(row(fresh,"a.py").dependencies,["b.py"]);
});

test("prepared impact queries match one-off queries and do not share result arrays",()=>{
 const index=buildDevelopmentIndex({files:[file("a.ts",'import "./b.ts";'),file("b.ts",'import "./c.ts";'),file("c.ts",'import "./a.ts";'),file("tests/a.test.ts",'import "../a.ts";')]});
 const analyze=createDevelopmentAnalyzer(index);
 const opts={changed:["c.ts"]};
 const expected=analyzeDevelopmentIndex({index,...opts});
 assert.deepEqual(analyze(opts),expected);
 assert.deepEqual(expected.affected,["a.ts","b.ts","c.ts","tests/a.test.ts"]);
 expected.architecture[0].files=999;expected.stages[1].files.push("other");
 assert.notEqual(analyze(opts).architecture[0].files,999);
 assert.deepEqual(analyze(opts).tests,["tests/a.test.ts"]);
 assert.equal(analyze({...opts,maxAffected:2}).impactTruncated,true);
 assert.equal(analyze({...opts,maxAffected:4}).impactTruncated,false);
});
test("dense graph visits each affected path once at exact limit",()=>{
 const files=Array.from({length:40},(_,i)=>file("n"+i+".ts",Array.from({length:i},(_,j)=>'import "./n'+j+'.ts";').join("\n")));
 const index=buildDevelopmentIndex({files}),r=createDevelopmentAnalyzer(index)({changed:["n0.ts"],maxAffected:40});
 assert.equal(r.affected.length,40);assert.equal(r.impactTruncated,false);
});
