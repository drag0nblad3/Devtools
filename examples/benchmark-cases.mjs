import {scaleScheduler} from "./scale-scheduler.mjs";
import {localExchange} from "./local-exchange.mjs";
import {workload} from "./emergent-workload.mjs";
const cases={
 "scheduler":{workload:"1000 entities, 100 ticks, cadence 10",run:()=>{const r=scaleScheduler();return {hash:r.hash,metrics:{activations:r.activations,peak:r.peak,late:r.late,workUnits:r.workUnits,naiveChecks:r.naiveChecks}}}},
 "local-exchange":{workload:"1000 entities, 80 ticks, 80 stations, seed 73",run:()=>{const r=localExchange();return {hash:r.hash,metrics:{...r.stats,served:r.served,total:r.total}}}},
 "local-field":{workload:"300 entities, 120 ticks, seed 19",run:()=>{const r=workload();return {hash:r.hash,metrics:{...r.counts,mass:r.mass}}}}
};
export function benchmarkNames(){return Object.keys(cases)}
export function benchmarkSpec(name){
 if(!Object.hasOwn(cases,name))throw Error("unknown benchmark case");
 return {case:name,engine:"node "+process.version,configuration:"default synthetic fixture v1",...cases[name]}
}
