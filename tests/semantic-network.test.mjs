import test from "node:test";import assert from "node:assert/strict";
import {generateRelationships} from "../lib/semantic-network.mjs";
test("typed directional ties, reciprocal labels, pins, degree and deterministic identity",()=>{
 const entities=[{id:"a",tags:["lead"]},{id:"b",tags:["member"]},{id:"c",tags:["member"]},{id:"d",tags:["member"]}],types=[{id:"mentor",fromAll:["lead"],toAll:["member"],forward:"guides",reverse:"learns"},{id:"peer",symmetric:true,fromAll:["member"],toAll:["member"]}],quotas=[{type:"mentor",min:2,max:2},{entity:"b",min:1,max:2},{type:"peer",min:1,max:1}],pins=[{from:"a",to:"b",type:"mentor"}];
 for(let seed=0;seed<20;seed++){
  const spec={entities,types,quotas,pins},r=generateRelationships(spec,{seed});
  assert.equal(r.status,"solved");assert.deepEqual(r,generateRelationships({...spec,entities:[...entities].reverse()},{seed}));
  const mentors=r.relationships.filter(x=>x.type==="mentor");
  assert.equal(mentors.length,2);assert.ok(mentors.every(x=>x.from==="a"&&x.forward==="guides"&&x.reverse==="learns"));assert.ok(mentors.some(x=>x.to==="b"));assert.equal(r.relationships.filter(x=>x.type==="peer").length,1)
 }
 assert.equal(generateRelationships({entities,types,pins:[{from:"b",to:"a",type:"mentor"}]}).status,"unsatisfiable");
 assert.equal(generateRelationships({entities,types,quotas:[{type:"mentor",min:4}]}).status,"unsatisfiable");
});
