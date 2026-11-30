import test from "node:test";
import assert from "node:assert/strict";
import {ResourceLeases} from "../lib/resource-leases.mjs";
test("bundled reservations are exclusive, atomic and owner checked",()=>{
 const r=new ResourceLeases(),a=r.claim("a",["door","station"],5).lease;
 assert.equal(r.claim("b",["door","tool"],3).status,"conflict");assert.equal(r.inspect("tool").status,"free");
 assert.equal(r.release("b",a.token).status,"not_owned");assert.equal(r.renew("b",a.token,10).status,"not_owned");
 assert.equal(r.release("a",a.token).status,"released");assert.equal(r.inspect("door").status,"free");
 assert.ok(r.claim("b",["door"],3).lease.token>a.token);
});
test("expiry is bounded and operations cannot observe stale reservations",()=>{
 const r=new ResourceLeases({capacity:3});
 for(let i=0;i<3;i++)r.claim(String(i),[String(i)],2);
 assert.equal(r.claim("x",["x"],2).status,"capacity");
 assert.equal(r.advance(2,1).status,"pending");assert.equal(r.inspect("2").status,"expiry_pending");assert.equal(r.claim("x",["x"],2).status,"expiry_pending");
 const saved=r.checkpoint(),s=ResourceLeases.restore(JSON.parse(JSON.stringify(saved)));
 assert.deepEqual(r.advance(2,2),s.advance(2,2));assert.deepEqual(r.checkpoint(),s.checkpoint());assert.equal(r.size,0);
});
test("renewal retains token, shifts expiry and rejects stale release",()=>{
 const r=new ResourceLeases(),a=r.claim("a",["x"],2).lease;
 r.advance(1);assert.equal(r.renew("a",a.token,4).lease.expires,5);
 assert.equal(r.advance(2).expired.length,0);assert.equal(r.advance(5).expired[0].token,a.token);
 const b=r.claim("a",["x"],2).lease;assert.equal(r.release("a",a.token).status,"not_owned");assert.ok(b.token>a.token);
 assert.throws(()=>r.advance(4));assert.throws(()=>r.claim("a",["x","x"],2));
});
