import {test} from "node:test";
import assert from "node:assert/strict";
import {simulateUtilityDevelopment} from "../examples/utility-development.mjs";
test("utility development compares investment, training and maintenance with exact accounting",()=>{
 const a=simulateUtilityDevelopment(),b=simulateUtilityDevelopment({invest:false}),c=simulateUtilityDevelopment({training:false}),d=simulateUtilityDevelopment({maintenance:false});
 assert.deepEqual(a,simulateUtilityDevelopment());assert.equal(a.summary.expansions,3);assert.equal(a.summary.trained,6);assert.equal(a.summary.unmetPower,160);assert.equal(b.summary.unmetPower,654);assert.equal(c.summary.trained,0);assert.equal(d.summary.repairs,0);
 for(const r of [a,b,c,d])for(const t of r.timeline)assert.ok(Object.values(t.residuals).every(n=>n===0));
});
test("ten long development runs conserve cash, resources and energy across policies",()=>{
 for(let seed=1;seed<=10;seed++){const r=simulateUtilityDevelopment({ticks:400,seed,invest:seed%2===0,training:seed%3!==0,maintenance:seed%4!==0});assert.equal(r.timeline.length,400);for(const t of r.timeline)assert.ok(Object.values(t.residuals).every(n=>n===0)&&t.coverage>=0&&t.coverage<=1)}
});
