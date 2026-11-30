import test from "node:test";
import assert from "node:assert/strict";
import {ContentRegistry} from "../lib/content-registry.mjs";
const schemas=[{type:"material",fields:{mass:{type:"number",min:0}}},{type:"recipe",fields:{requires:{type:"refs",target:"material"},cost:{type:"integer",min:1},tag:{type:"enum",values:["a","b"],required:false}}}];
const groups=[{type:"recipe",records:[{id:"r",requires:["old"],cost:2}]},{type:"material",records:[{id:"m",mass:1}]}];
const aliases=[{type:"material",from:"old",to:"m"}];
test("order independent validation, stable IDs, aliases and detached access",()=>{
 const a=new ContentRegistry(schemas),b=new ContentRegistry(schemas);
 assert.equal(a.replace(groups,{aliases}).status,"published");assert.equal(b.replace([...groups].reverse(),{aliases}).status,"published");
 assert.equal(a.snapshot().hash,b.snapshot().hash);assert.equal(a.get("material","old").id,"m");
 const row=a.get("material","m");row.mass=99;assert.equal(a.get("material","m").mass,1);
 assert.deepEqual(a.references("recipe","r"),[{field:"requires",type:"material",id:"old",resolved:"m"}]);
});
test("invalid replacement is atomic and diagnostics bounded",()=>{
 const a=new ContentRegistry(schemas);a.replace(groups,{aliases});const before=a.snapshot();
 const result=a.replace([{type:"recipe",records:[{id:"r",requires:["x","y"],cost:0,extra:true},{id:"r"}]}],{maxIssues:2});
 assert.equal(result.status,"invalid");assert.ok(result.total>=4);assert.equal(result.truncated,true);assert.deepEqual(a.snapshot(),before);
 assert.equal(a.replace(groups,{aliases:[{type:"material",from:"m",to:"m"}]}).status,"invalid");
 assert.equal(a.replace(groups).status,"invalid");assert.deepEqual(a.snapshot(),before);
});

test("nested list references are audited instead of silently accepted",()=>{
 const a=new ContentRegistry([{type:"item",fields:{}},{type:"group",fields:{lists:{type:"list",items:{type:"refs",target:"item"}}}}]);
 const g=[{type:"item",records:[{id:"m"}]},{type:"group",records:[{id:"g",lists:[["missing"]]}]}];
 assert.equal(a.replace(g).status,"invalid");g[1].records[0].lists=[["m"]];assert.equal(a.replace(g).status,"published");
 assert.equal(a.references("group","g")[0].resolved,"m");
});
