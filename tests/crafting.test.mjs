import test from "node:test";import assert from "node:assert/strict";
import {RecipeBook} from "../lib/crafting.mjs";import {ResourceLedger} from "../lib/resource-ledger.mjs";
test("gross ingredients, capacity and stale previews are atomic",()=>{
 const l=new ResourceLedger();l.define("a","raw",{balance:4});l.define("a","tool",{balance:1});l.define("a","output",{limit:1});
 const b=new RecipeBook([{id:"make",inputs:[{resource:"raw",quantity:1},{resource:"raw",quantity:1},{resource:"tool",quantity:1}],outputs:[{resource:"tool",quantity:1},{resource:"output",quantity:1}]}]);
 const p=b.plan(l,"a","make");assert.equal(p.status,"ready");const before=l.checkpoint();
 assert.equal(b.execute(l,"a","make",2).status,"insufficient");assert.deepEqual(l.checkpoint(),before);
 assert.equal(b.execute(l,"a","make",1,p.revision).status,"committed");
 assert.equal(l.get("a","raw").balance,2);assert.equal(l.get("a","tool").balance,1);
 assert.equal(b.execute(l,"a","make",1,p.revision).status,"stale");const after=l.checkpoint();
 assert.equal(b.execute(l,"a","make").status,"capacity");assert.deepEqual(l.checkpoint(),after)
});
