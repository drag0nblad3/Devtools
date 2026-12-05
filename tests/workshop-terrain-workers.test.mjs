import {test} from "node:test";
import assert from "node:assert/strict";
import {runTerrainWorkers} from "../examples/workshop-terrain-workers.mjs";
test("real worker threads rebuild detached chunks and reject stale results",{timeout:60000},async()=>{
 const r=await runTerrainWorkers();assert.deepEqual(r.firstResults.map(x=>[x.id,x.publish]),[["0:0",false],["3:3",true]]);assert.deepEqual(r.secondResults.map(x=>[x.id,x.publish]),[["0:0",true]]);assert.equal(r.editedHeight,7);assert.equal(r.stats.queue.dirty,0);assert.equal(r.stats.meshes,2);
});
