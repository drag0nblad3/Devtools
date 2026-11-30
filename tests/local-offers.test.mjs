import test from "node:test";import assert from "node:assert/strict";
import {LocalOffers} from "../lib/local-offers.mjs";import {ResourceLedger} from "../lib/resource-ledger.mjs";
test("bilateral receipts and optional atomic settlement adapter",()=>{
 const b=new LocalOffers(),l=new ResourceLedger();
 l.define("a","wood",{balance:4});l.define("b","wood");l.define("a","stone");l.define("b","stone",{balance:3});
 const {offer:o}=b.propose("a","b",[{direction:"give",resource:"wood",quantity:2},{direction:"take",resource:"stone",quantity:1}],4);
 assert.equal(b.inspect("c",o.id),null);assert.equal(b.respond("c",o.id,true).status,"unavailable");
 const accepted=b.respond("b",o.id,true);assert.equal(accepted.status,"accepted");assert.equal(l.get("a","wood").balance,4);
 assert.equal(b.withdraw("a",o.id),false);
 const legs=accepted.offer.terms.flatMap(t=>[{owner:t.direction==="give"?"a":"b",resource:t.resource,delta:-t.quantity},{owner:t.direction==="give"?"b":"a",resource:t.resource,delta:t.quantity}]);
 assert.equal(b.settle(o.id,l.transact(legs).status==="committed").status,"committed");assert.equal(l.get("a","wood").balance,2);assert.equal(l.get("b","stone").balance,2);assert.equal(b.settle(o.id,true).status,"unavailable")
});
test("expiry, capacity, failed settlement and detached checkpoint",()=>{
 const b=new LocalOffers({capacity:1}),terms=[{direction:"give",resource:"r",quantity:1}];
 const o=b.propose("a","b",terms,2).offer;assert.equal(b.propose("c","d",terms,2).status,"capacity");
 b.respond("b",o.id,true);const c=LocalOffers.restore(b.checkpoint());assert.deepEqual(b.advance(2),c.advance(2));
 assert.equal(c.settle(o.id,true).status,"unavailable");
 const p=c.propose("a","b",terms,3).offer;c.respond("b",p.id,true);assert.equal(c.settle(p.id,false).status,"failed");
 assert.throws(()=>c.advance(1))
});
