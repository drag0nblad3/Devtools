import {readFileSync} from "node:fs";
import {compactLog,taskPlan,changePlan} from "../lib/workflow.mjs";
try{
 const [cmd,file,...extra]=process.argv.slice(2);
 if(!file||extra.length)throw Error("Usage: workflow.mjs log|tasks|changes FILE");
 const s=readFileSync(file,"utf8");
 let out;if(cmd==="log")out=compactLog(s);else if(cmd==="tasks")out=taskPlan(JSON.parse(s));else if(cmd==="changes"){const d=JSON.parse(s);out=changePlan(d.changed,d.rules)}else throw Error("unknown command");
 console.log(JSON.stringify(out,null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
