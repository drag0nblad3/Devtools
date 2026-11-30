import test from "node:test";import assert from "node:assert/strict";
import {ClaimVerification} from "../lib/claim-verification.mjs";import {SocialMemory} from "../lib/social-memory.mjs";
test("private deduplication, contradictory reuse, explicit verified receipt and restore",()=>{
 const inbox=new ClaimVerification({capacity:2,retention:10}),memory=new SocialMemory(),claim={sender:"peer",claim:"42",context:"location",key:"stock",value:3,observedAt:0};
 const a=inbox.track(claim);assert.equal(a.status,"tracked");assert.equal(inbox.track(claim).status,"duplicate");assert.equal(inbox.track({...claim,value:4}).status,"conflict");assert.equal(memory.inspect("peer","location",0).evidence,0);
 const b=inbox.track({...claim,claim:"43"});assert.equal(b.status,"tracked");assert.equal(inbox.track({...claim,claim:"44"}).status,"capacity");
 const receipt=inbox.resolve(a.token,.8);assert.equal(receipt.status,"verified");memory.verify(receipt.peer,receipt.context,receipt.quality,receipt.now);assert.ok(memory.inspect("peer","location",0).trust>.5);assert.equal(inbox.resolve(a.token,1).status,"unavailable");
 const restored=ClaimVerification.restore(inbox.checkpoint());assert.deepEqual(restored.checkpoint(),inbox.checkpoint());assert.deepEqual(restored.advance(10),[b.token]);assert.equal(restored.track(claim).status,"expired");
 const newClaim={...claim,observedAt:10};assert.equal(restored.track(newClaim).status,"tracked");assert.equal(restored.resolve(a.token,1).status,"unavailable")
});
test("malformed checkpoints and clock reversal reject",()=>{
 const inbox=new ClaimVerification();inbox.advance(4);const a=inbox.track({sender:"p",claim:"a",context:"c",key:"k",value:true,observedAt:3});const s=inbox.checkpoint();s.rows[0].expires++;
 assert.throws(()=>ClaimVerification.restore(s));assert.throws(()=>inbox.advance(3));assert.equal(inbox.inspect(a.token).status,"pending")
});
