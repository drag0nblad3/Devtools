import test from "node:test";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {listToolkitProfiles,recommendToolkitAdoption,planRecommendedAdoption} from "../lib/toolkit-adoption-advisor.mjs";
import {auditSystemOwnership} from "../lib/system-ownership-audit.mjs";
test("both catalogs resolved; advisor finds existing tools without installing",()=>{
 const root=fileURLToPath(new URL("../",import.meta.url));
 const p=listToolkitProfiles();assert.equal(new Set(p.map(x=>x.id)).size,p.length);assert.ok(p.some(x=>x.id==="development-assurance"));assert.ok(p.some(x=>x.id==="compiled-mechanics"));
 const r=recommendToolkitAdoption({files:[{path:"src/combat.mjs",source:"export function combatAction(){ return true; }"},{path:"src/agent.mjs",source:"export function chooseAgentDecision(){ return true; }"}],needs:["combat rules action","agent decision"],limit:5});
 assert.equal(r.status,"advisory");assert.ok(r.recommendations.some(x=>x.id==="compiled-mechanics"));assert.ok(r.evidence[0].files.some(x=>x.path==="src/combat.mjs"));
 const plan=planRecommendedAdoption(root,"development-assurance",{revision:"a".repeat(40)});assert.ok(plan.files.some(x=>x.source==="lib/failure-reduction.mjs"));assert.equal(plan.automaticInstall,false);assert.ok(plan.lock);
});
test("ownership graph flags multiple writers, absent owners and dependency cycles",()=>{
 const resources=[{id:"stock",kind:"owned"},{id:"weather",kind:"external"}],systems=[{id:"a",reads:["weather"],writes:["stock"],depends:[]},{id:"b",reads:["stock"],writes:[],depends:["a"]}];
 assert.equal(auditSystemOwnership({systems,resources}).ok,true);
 const r=auditSystemOwnership({resources,systems:[{...systems[0],depends:["b"]},{...systems[1],writes:["stock","weather"]}]});assert.equal(r.ok,false);assert.ok(r.issues.some(i=>i.kind==="multiple_owners"));assert.ok(r.issues.some(i=>i.kind==="external_write"));assert.ok(r.issues.some(i=>i.kind==="cycle_or_blocked_by_cycle"));
});
