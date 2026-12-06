import test from "node:test";
import assert from "node:assert/strict";
import {buildDevelopmentIndex} from "../lib/development-index.mjs";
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
