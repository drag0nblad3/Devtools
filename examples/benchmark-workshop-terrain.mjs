import {performance} from "node:perf_hooks";
import {collectBenchmarkSamples} from "../lib/benchmark-samples.mjs";
import {simulateTerrainLocomotion} from "./workshop-terrain-locomotion.mjs";
import {runCampaignAudit} from "./workshop-campaign-audit.mjs";
const result=collectBenchmarkSamples({clock:()=>performance.now(),warmups:3,repetitions:20,cases:[{id:"terrain-locomotion",workload:"six-limbs-81-frames-v1",run:()=>{if(simulateTerrainLocomotion().summary.clamped)throw Error("locomotion invariant")}},{id:"campaign-audit",workload:"shortcut-key-return-v1",run:()=>{if(!runCampaignAudit().safe.allStatesSolvable)throw Error("campaign invariant")}}]});
console.log(JSON.stringify(result,null,2));
