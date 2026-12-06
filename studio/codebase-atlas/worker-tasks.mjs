// Trusted pure task dispatch shared by worker and synchronous fallback.
import {buildDevelopmentIndex} from "../../lib/development-index.mjs";
import {buildHealth,checkIndex} from "./health.mjs";
import {maintenanceReport} from "./maintenance.mjs";
import {buildAssignments} from "./assignments.mjs";
export function computeWorkspace(index,thresholds,maxWorkers){
 checkIndex(index);
 const health=buildHealth(index,thresholds);
 const maintenance=maintenanceReport(index,health);
 const assignmentPlan=buildAssignments(index,maintenance,{maxWorkers});
 return {health,maintenance,assignmentPlan};
}
export function runAtlasTask(kind,payload){
 if(kind==="index")return buildDevelopmentIndex(payload);
 if(kind==="workspace")return computeWorkspace(payload.index,payload.thresholds,payload.maxWorkers);
 throw Error("Unknown Atlas worker task");
}
