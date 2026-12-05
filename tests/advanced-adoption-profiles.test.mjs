import test from "node:test";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {listAdvancedProfiles,planAdvancedProfile} from "../lib/advanced-adoption-profiles.mjs";
import {auditToolLock} from "../lib/tool-lock.mjs";
import {createWearableFixture} from "../examples/advanced-wearable.mjs";
const root=fileURLToPath(new URL("../",import.meta.url)),revision="a".repeat(40);
test("advanced adoption profiles resolve and lock all declared roots",()=>{
 const profiles=listAdvancedProfiles();assert.equal(profiles.length,9);
 for(const p of profiles){
  const plan=planAdvancedProfile(root,p.id,{mode:"both",revision});
  const files=new Set(plan.files.map(f=>f.source));
  assert.ok([...p.reference,...p.native].every(path=>files.has(path)),p.id);
  assert.equal(auditToolLock(root,plan.lock,{revision}).ok,true,p.id);
 }
 assert.throws(()=>planAdvancedProfile(root,"emergent-narrative",{mode:"native"}));
 profiles[0].reference.length=0;assert.ok(listAdvancedProfiles()[0].reference.length);
});
test("generated wearable fixture has valid geometry and skin array lengths",()=>{
 const a=createWearableFixture(),b=createWearableFixture();assert.deepEqual(a,b);
 assert.equal(a.vertices.length,75);assert.equal(a.uvs.length,75);assert.equal(a.bones.length,300);assert.equal(a.weights.length,300);assert.equal(a.indices.length,288);
});
