import test from "node:test";
import assert from "node:assert/strict";
import {HypothesisBelief,rankUncertainActions} from "../lib/uncertain-decision.mjs";
test("subjective evidence updates only the receiving belief",()=>{
 const prior=[{id:"safe",weight:.5},{id:"danger",weight:.5}],a=new HypothesisBelief(prior),b=new HypothesisBelief(prior);
 a.observe([{id:"safe",likelihood:.1},{id:"danger",likelihood:.9}]);
 assert.ok(Math.abs(a.view()[1].probability-.9)<1e-12);assert.equal(b.view()[1].probability,.5);
 const c=HypothesisBelief.restore(a.checkpoint());assert.deepEqual(c.checkpoint(),a.checkpoint());
});
test("impossible evidence, reliability and explicit forgetting",()=>{
 const prior=[{id:"a",weight:.5},{id:"b",weight:.5}],b=new HypothesisBelief(prior);
 const original=b.checkpoint();
 assert.equal(b.observe([{id:"a",likelihood:0},{id:"b",likelihood:0}]).status,"impossible_evidence");assert.deepEqual(b.checkpoint(),original);
 b.observe([{id:"a",likelihood:0},{id:"b",likelihood:1}],{reliability:0});assert.equal(b.view()[0].probability,.5);
 b.observe([{id:"a",likelihood:0},{id:"b",likelihood:1}]);assert.equal(b.view()[0].probability,0);
 b.forget(prior,.2);assert.equal(b.view()[0].probability,.1);
});
test("risk changes ranking while hard legality and downside floors stay explicit",()=>{
 const actions=[{id:"safe",legal:true,outcomes:[{probability:1,utility:3}]},{id:"risky",legal:true,outcomes:[{probability:.9,utility:10},{probability:.1,utility:-20}]},{id:"illegal",legal:false}];
 assert.equal(rankUncertainActions(actions)[0].id,"risky");
 const cautious=rankUncertainActions(actions,{risk:1,tail:.2});
 assert.equal(cautious[0].id,"safe");assert.ok(Math.abs(cautious[1].downside+5)<1e-10);
 assert.deepEqual(rankUncertainActions(actions,{minimumUtility:0}).map(a=>a.id),["safe"]);
});
test("invalid evidence and malformed probabilities are rejected",()=>{
 const b=new HypothesisBelief([{id:"a",weight:1}]),before=b.checkpoint();
 assert.throws(()=>b.observe([{id:"b",likelihood:1}]));assert.deepEqual(b.checkpoint(),before);
 assert.throws(()=>rankUncertainActions([{id:"a",legal:true,outcomes:[{probability:.5,utility:1}]}]));
});
