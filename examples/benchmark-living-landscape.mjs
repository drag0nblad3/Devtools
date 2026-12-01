import {performance} from "node:perf_hooks";
import {arch,platform,cpus} from "node:os";
import {collectBenchmarkSamples} from "../lib/benchmark-samples.mjs";
import {simulateLivingLandscape} from "./living-landscape.mjs";
const run=drought=>simulateLivingLandscape({days:365,width:12,height:8,seed:17,drought});
const cases=[{id:"landscape-normal",workload:"96-cells-365-days-seed17-v1",run:()=>run(false)},{id:"landscape-drought",workload:"96-cells-365-days-seed17-dry-v1",run:()=>run(true)}];
const reference=[run(false),run(true)].map(({history,...r})=>r);
if(reference.some(r=>Math.max(r.maxMassResidual,r.maxWaterResidual,r.maxSolidResidual)>1e-6)||reference[1].growth>=reference[0].growth)throw Error("landscape baseline");
console.log(JSON.stringify({schema:1,environment:{node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model??"unknown"},reference,...collectBenchmarkSamples({clock:()=>performance.now(),warmups:1,repetitions:5,cases})},null,2));
