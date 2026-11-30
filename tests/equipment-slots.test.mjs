import test from "node:test";import assert from "node:assert/strict";
import {EquipmentSlots} from "../lib/equipment-slots.mjs";
test("atomic slot swaps, compatibility, unique instance and checkpoint",()=>{
 const slots=[{id:"a",all:["fit"]},{id:"b",any:["fit","other"],none:["blocked"]}],items=[{id:"x",tags:["fit"]},{id:"y",tags:["fit"]},{id:"z",tags:["fit","blocked"]}];
 const a=new EquipmentSlots(slots,items),b=new EquipmentSlots(slots,items);
 a.commit([{slot:"a",item:"x"},{slot:"b",item:"y"}]);const before=a.checkpoint();
 assert.equal(a.commit([{slot:"b",item:"x"}]).status,"duplicate_item");assert.equal(a.commit([{slot:"b",item:"z"}]).status,"invalid");assert.deepEqual(a.checkpoint(),before);
 const changes=[{slot:"a",item:"y"},{slot:"b",item:"x"}];assert.equal(a.commit(changes,0).status,"stale");assert.equal(a.commit(changes).status,"committed");
 assert.equal(b.restore(a.checkpoint()),true);assert.deepEqual(b.view(),a.view());
});
