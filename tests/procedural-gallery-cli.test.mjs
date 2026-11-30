import test from "node:test";import assert from "node:assert/strict";import {mkdtempSync,readFileSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {spawnSync} from "node:child_process";
test("curated portfolio exports an actual offline gallery",()=>{
 const dir=mkdtempSync(join(tmpdir(),"devtools-gallery-"));
 try{
  const source=join(dir,"portfolio.json"),out=join(dir,"gallery.html");
  const a=spawnSync(process.execPath,["bin/procedural-example.mjs","portfolio","17",source],{encoding:"utf8",timeout:60000});assert.equal(a.status,0,a.stderr);
  const b=spawnSync(process.execPath,["bin/procedural-gallery.mjs",source,out],{encoding:"utf8",timeout:60000});assert.equal(b.status,0,b.stderr);
  const r=JSON.parse(b.stdout),html=readFileSync(out,"utf8");assert.equal(r.bytes,Buffer.byteLength(html));assert.ok(r.cards>=7);assert.ok(html.includes("Realized floor plan")&&html.includes("data:image/png;base64,"));
  assert.notEqual(spawnSync(process.execPath,["bin/procedural-gallery.mjs",source,out],{encoding:"utf8",timeout:60000}).status,0)
 }finally{rmSync(dir,{recursive:true,force:true})}
});
