import test from "node:test";
import assert from "node:assert/strict";
import {projectSnapshot,validatePortfolio,saveProjectSnapshot,comparePortfolio,portfolioTrends} from "../studio/codebase-atlas/portfolio.mjs";
import {sampleIndex} from "../studio/codebase-atlas/sources.mjs";
import {buildHealth} from "../studio/codebase-atlas/health.mjs";
import {maintenanceReport} from "../studio/codebase-atlas/maintenance.mjs";
const thresholds={large:500,fanOut:12,fanIn:15};
function snapshot(label="A",revision="abc",dirty=false,complete=true){
 const index={...sampleIndex(),label,revision,dirty,complete},health=buildHealth(index);
 return projectSnapshot(index,health,maintenanceReport(index,health),thresholds);
}
test("portfolio snapshots contain counts rather than source paths and replace known clean revision",()=>{
 const a=snapshot(),empty={version:1,snapshots:[]};
 const first=saveProjectSnapshot(empty,a),next=saveProjectSnapshot(first,a);
 assert.equal(next.snapshots.length,1);
 assert.ok(!JSON.stringify(next).includes("src/combat.ts"));
 assert.equal(comparePortfolio(next).rows[0].flaggedPer100,50);
 assert.equal(saveProjectSnapshot(next,snapshot("A","abc",true)).snapshots.length,2);
});
test("portfolio compares coverage and thresholds without claiming quality",()=>{
 const a=snapshot(),b={...snapshot("B","xyz",false,false),thresholds:{...thresholds,large:800}};
 const p=comparePortfolio({version:1,snapshots:[b,a]});
 assert.equal(p.sameThresholds,false);assert.equal(p.completeScopes,false);
 assert.deepEqual(p.rows.map(x=>[x.label,x.position]),[["A",1],["B",0]]);
 assert.throws(()=>validatePortfolio({version:1,snapshots:[{...a,flagged:999}]}));
});
test("portfolio caps snapshots and strips unknown fields on import",()=>{
 const entries=Array.from({length:100},(_,i)=>snapshot("Project "+i));
 const p=saveProjectSnapshot({version:1,snapshots:entries},snapshot("Newest"));
 assert.equal(p.snapshots.length,100);assert.equal(p.snapshots[0].label,"Newest");
 const clean=validatePortfolio({version:1,snapshots:[{...p.snapshots[0],source:"do not retain"}]});
 assert.ok(!Object.hasOwn(clean.snapshots[0],"source"));
});

test("trend deltas follow capture order and reject incomparable scopes",()=>{
 const a=snapshot("A","old"),b={...snapshot("A","new"),lines:a.lines+25,capturedAt:1234},c={...snapshot("A","partial",false,false),lines:a.lines-20};
 const g=portfolioTrends({version:1,snapshots:[c,b,a]})[0];
 assert.deepEqual(g.points.map(p=>p.revision),["old","new","partial"]);
 assert.equal(g.points[1].delta.lines,25);assert.equal(g.points[1].capturedAt,1234);
 assert.equal(g.points[2].delta,null);
 const old={...a};delete old.capturedAt;assert.equal(validatePortfolio({version:1,snapshots:[old]}).snapshots[0].capturedAt,null);
});