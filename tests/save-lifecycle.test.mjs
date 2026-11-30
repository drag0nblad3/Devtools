import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {SaveManifest} from "../lib/save-manifest.mjs";
import {storeSave,loadSave} from "../lib/save-file.mjs";
const old=new SaveManifest("fixture",[{id:"world",version:1,validate:s=>Number.isSafeInteger(s.n)}]);
const current=new SaveManifest("fixture",[{id:"world",version:3,validate:s=>Number.isSafeInteger(s.count)&&s.ready===true,migrations:[{from:1,apply:s=>({count:s.n})},{from:2,apply:s=>({...s,ready:true})}]},{id:"optional",version:1,required:false,validate:s=>s===null}]);
const packet=(n,sequence)=>old.capture([{id:"world",state:{n}}],{sequence});
test("ordered migrations preserve original and reject corrupt/future/unknown data",()=>{
 const a=packet(7,2),before=structuredClone(a),b=current.prepare(a);
 assert.deepEqual(b.components,[{id:"world",state:{count:7,ready:true}}]);assert.deepEqual(b.migrated,[{id:"world",from:1,to:3}]);assert.deepEqual(a,before);
 assert.deepEqual(current.prepare(b.packet).migrated,[]);
 assert.throws(()=>old.prepare(b.packet));a.state.sequence++;assert.throws(()=>current.prepare(a));
 assert.throws(()=>current.capture([]));assert.throws(()=>current.capture([{id:"bad",state:null}]));
});
test("atomic replacement, backup recovery and sequence guard",()=>{
 const dir=mkdtempSync(join(tmpdir(),"devtools-save-")),path=join(dir,"slot.json");
 try{
  assert.equal(loadSave(path,current).status,"missing");
  storeSave(path,current,packet(7,1));storeSave(path,current,packet(8,2));
  assert.equal(loadSave(path,current).components[0].state.count,8);
  const backup=readFileSync(path+".bak");assert.throws(()=>storeSave(path,current,packet(9,2)));
  writeFileSync(path,"{truncated");const recovery=loadSave(path,current);
  assert.equal(recovery.status,"recovered");assert.equal(recovery.sequence,1);assert.equal(recovery.components[0].state.count,7);
  storeSave(path,current,packet(10,3));assert.deepEqual(readFileSync(path+".bak"),backup);
  assert.equal(loadSave(path,current).sequence,3);
  assert.throws(()=>storeSave(path,current,packet(11,4),{maxBytes:8}));assert.equal(loadSave(path,current).sequence,3);
  writeFileSync(path,"bad");writeFileSync(path+".bak","bad");assert.equal(loadSave(path,current).status,"unrecoverable");
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test("future or foreign intact saves are protected from overwrite and old backup fallback",()=>{
 const dir=mkdtempSync(join(tmpdir(),"devtools-incompatible-")),path=join(dir,"slot.json");
 try{
  storeSave(path,old,packet(1,1));
  storeSave(path,current,packet(2,2));
  const before=readFileSync(path);
  assert.equal(loadSave(path,old).status,"incompatible");
  assert.throws(()=>storeSave(path,old,packet(3,3)),/incompatible/);assert.deepEqual(readFileSync(path),before);
  const foreign=new SaveManifest("another",[{id:"world",version:1,validate:()=>true}]);
  assert.equal(loadSave(path,foreign).status,"incompatible");
  // A manually restored older primary cannot replace a newer verified backup.
  const newer=readFileSync(path);writeFileSync(path,readFileSync(path+".bak"));writeFileSync(path+".bak",newer);
  assert.equal(loadSave(path,current).sequence,2);
  storeSave(path,current,packet(4,4));assert.deepEqual(readFileSync(path+".bak"),newer);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
