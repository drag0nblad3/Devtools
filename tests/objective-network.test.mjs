import test from "node:test";import assert from "node:assert/strict";
import {generateObjectiveNetwork} from "../lib/objective-network.mjs";
const tasks=[{id:"survey",grants:["location"],cost:1},{id:"access",requires:["location"],grants:["access"],cost:2},{id:"alternate",grants:["access"],cost:5},{id:"finish",requires:["access"],grants:["done"],cost:1},{id:"optional",grants:["extra"],cost:1}];
test("generate a sufficient dependency DAG and budget-limited chain",()=>{
 for(let seed=0;seed<30;seed++){
  const spec={tasks,goals:["done"],required:["survey"],budget:5,minTasks:3,seed};
  const r=generateObjectiveNetwork(spec);assert.equal(r.status,"complete");assert.deepEqual(r,generateObjectiveNetwork({...spec,tasks:[...tasks].reverse()}));
  const grants=new Set(),done=new Set();let spent=0;
  for(const t of r.tasks){assert.ok(t.dependencies.every(k=>done.has(k)));assert.ok(t.requires.every(k=>grants.has(k)));t.grants.forEach(k=>grants.add(k));done.add(t.id);spent+=t.cost}
  assert.ok(grants.has("done")&&done.has("survey"));assert.equal(spent,r.spent);assert.ok(spent<=5)
 }
 assert.equal(generateObjectiveNetwork({tasks,goals:["done"],budget:2}).status,"unsatisfiable");
 assert.equal(generateObjectiveNetwork({tasks,goals:["done"],maxWork:1}).status,"budget")
});
test("cyclic prerequisites without initial capabilities cannot manufacture a solution",()=>{
 assert.equal(generateObjectiveNetwork({tasks:[{id:"a",requires:["b"],grants:["a"]},{id:"b",requires:["a"],grants:["b"]}],goals:["a"]}).status,"unsatisfiable")
});
