import {test} from "node:test";
import assert from "node:assert/strict";
import {simulateLivingLandscape} from "../examples/living-landscape.mjs";
test("richer food web is reproducible, burns locally and balances stocks under stress",()=>{
 const options={days:730,width:12,height:8,complex:true,seed:17},normal=simulateLivingLandscape(options),dry=simulateLivingLandscape({...options,drought:true});
 assert.deepEqual(normal,simulateLivingLandscape(options));assert.ok(normal.final.scavenger>0&&normal.final.omnivore>0&&normal.fireSpread>0);
 assert.ok(dry.growth<normal.growth&&dry.fireSpread>normal.fireSpread);
 for(const r of [normal,dry])assert.ok(Math.max(r.maxMassResidual,r.maxWaterResidual,r.maxSolidResidual)<1e-6);
});
