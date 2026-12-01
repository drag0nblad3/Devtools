import {performance} from "node:perf_hooks";
import {arch,platform,cpus} from "node:os";
import {collectBenchmarkSamples} from "../lib/benchmark-samples.mjs";
import {runProceduralTerrainStress} from "./workshop-procedural-terrain.mjs";
const run=()=>runProceduralTerrainStress({frames:160,seed:17,chunkSize:8});
const reference=run();
if(reference.loads!==117||reference.cacheHits!==68||reference.overrides!==11||reference.erosionResidual!==0||reference.peakResident>25||reference.peakCache>320000)throw Error("procedural stress baseline");
const samples=collectBenchmarkSamples({clock:()=>performance.now(),warmups:1,repetitions:5,cases:[{id:"procedural-stream",workload:"backtrack-160-frames-seed17-v1",run}]});
console.log(JSON.stringify({schema:1,environment:{node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model??"unknown"},reference,...samples},null,2));
