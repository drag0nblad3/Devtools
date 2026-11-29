import test from "node:test";
import assert from "node:assert/strict";
import {SparseField} from "../lib/sparse-field.mjs";
import {ScalarField} from "../lib/scalar-field.mjs";
function finish(f,step=3){let r;do{r=f.advance(step);assert.ok(r.used<=step)}while(r.status==="pending");return r}
test("sparse symmetric transport matches dense reference through 3D walls",()=>{
 const walls=[[2,1,0],[2,1,1],[2,1,2]],s=new SparseField(6,5,{depth:3}),d=new ScalarField(6,5,{depth:3,blocked:walls});
 for(const [x,y,z] of walls)s.setBlocked(x,y,z);
 for(const [x,y,z,v] of [[0,0,0,2],[5,3,1,9],[2,2,2,3]]){s.add(x,y,z,v);d.add(x,y,z,v)}
 for(let i=0;i<10;i++){
  s.begin({fractions:[.1,.1,.12,.12,.05,.05],decay:.03});assert.equal(finish(s).status,"complete");
  d.step({x:.1,y:.12,z:.05,decay:.03});
 }
 for(let z=0;z<3;z++)for(let y=0;y<5;y++)for(let x=0;x<6;x++)assert.ok(Math.abs(s.get(x,y,z)-d.get(x,y,z))<1e-12);
 assert.ok(Math.abs(s.mass()-14*.97**10)<1e-10);
});
test("directed drift respects walls, conserves mass and supports dynamic opening",()=>{
 const f=new SparseField(4,1);f.add(0,0,0,5);f.setBlocked(1,0,0);
 f.begin({fractions:[1,0,0,0,0,0]});finish(f);assert.equal(f.get(0,0),5);
 f.setBlocked(1,0,0,false);f.begin({fractions:[1,0,0,0,0,0]});finish(f);
 assert.equal(f.get(1,0),5);assert.equal(f.get(0,0),0);assert.equal(f.setBlocked(1,0,0),false);
 assert.equal(f.take(1,0,0,2),2);assert.equal(f.mass(),3);
});
test("partial steps and cancelled steps do not leak changes",()=>{
 const f=new SparseField(20,20);f.add(0,0,0,2);f.add(5,5,0,2);
 const before=f.snapshot(),revision=f.revision;
 f.begin();assert.equal(f.advance(1).status,"pending");assert.deepEqual(f.snapshot(),before);
 assert.throws(()=>f.add(1,1,0,1));assert.ok(f.cancel());assert.equal(f.revision,revision);
 f.begin();assert.equal(finish(f,1).status,"complete");assert.ok(f.active>2);
});
test("capacity failure leaves published state intact",()=>{
 const f=new SparseField(10,10,{capacity:2});f.add(5,5,0,1);
 const before=f.snapshot();f.begin();assert.equal(finish(f).status,"capacity_or_overflow");assert.deepEqual(f.snapshot(),before);
 assert.ok(f.add(0,0,0,1));assert.equal(f.add(1,1,0,1),false);
});
test("million-cell sparse workload touches only active source cells",()=>{
 const f=new SparseField(1000,1000);f.add(500,500,0,1);
 let visits=0;for(let i=0;i<10;i++){f.begin();const r=finish(f,17);assert.equal(r.status,"complete");visits+=r.processed}
 assert.ok(visits<1000);assert.ok(Math.abs(f.mass()-1)<1e-12);assert.equal(f.active,221);
});
