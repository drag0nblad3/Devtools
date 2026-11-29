import {test} from "node:test";
import assert from "node:assert/strict";
import {branchTree} from "../lib/branching.mjs";
import {buildMesh,obj} from "../lib/geometry.mjs";
import {boxUV,addOBJUV} from "../lib/uv.mjs";
test("branch count hierarchy and tips",()=>{const a=branchTree({depth:3,children:3});assert.equal(a.branches.length,40);assert.equal(a.tips.length,27);for(const b of a.branches.slice(1))assert.ok(a.branches.find(x=>x.id===b.parent));assert.ok(a.branches.every(b=>b.report.ok));});
test("seed determinism",()=>{assert.deepEqual(branchTree({seed:9,depth:2}),branchTree({seed:9,depth:2}));assert.notDeepEqual(branchTree({seed:9,depth:2}),branchTree({seed:10,depth:2}));});
test("triangle budget",()=>assert.throws(()=>branchTree({maxTriangles:10})));
test("box UV output matches every face",()=>{const m=buildMesh({segments:8,rings:[{y:0,rx:1,rz:1},{y:1,rx:1,rz:1}]});const u=boxUV(m);assert.equal(u.uvs.length,m.faces.length*3);const o=addOBJUV(obj(m),m);assert.equal(o.split("\n").filter(l=>l.startsWith("vt ")).length,u.uvs.length);assert.ok(o.split("\n").filter(l=>l.startsWith("f ")).every(l=>/^f \d+\/\d+\/\d+ \d+\/\d+\/\d+ \d+\/\d+\/\d+$/.test(l)));});
