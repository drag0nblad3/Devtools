import {readFileSync,writeFileSync,realpathSync,lstatSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {runPlaytestCampaign} from "../lib/gameplay-campaign.mjs";
// Explicit local trusted JS adapter only. This is not a sandbox.
try{
 const [adapterPath,settingsPath,output,...extra]=process.argv.slice(2);
 if(!adapterPath||!settingsPath||!output||extra.length)throw Error("Usage: playtest-campaign.mjs TRUSTED_LOCAL_ADAPTER.mjs SETTINGS.json NEW_REPORT.json");
 const path=realpathSync(adapterPath);if(!lstatSync(path).isFile()||!path.endsWith(".mjs"))throw Error("expected local mjs adapter");
 const settings=JSON.parse(readFileSync(settingsPath,"utf8")),module=await import(pathToFileURL(path).href),spec=module.default;
 if(!spec||!Array.isArray(spec.policies)||!Array.isArray(settings.policies)||!settings.policies.length||new Set(settings.policies).size!==settings.policies.length)throw Error("invalid adapter/settings");
 const policies=settings.policies.map(id=>{const p=spec.policies.find(p=>p.id===id);if(!p)throw Error("unknown policy "+id);return p});
 const report=runPlaytestCampaign({adapter:spec.adapter,scenario:spec.scenario,policies,seeds:settings.seeds,maxSteps:settings.maxSteps,maxRuns:settings.maxRuns,maxFailures:settings.maxFailures,restoreEvery:settings.restoreEvery,reduceTrials:settings.reduceTrials,startRun:settings.startRun,maxWorkSteps:settings.maxWorkSteps,campaignRevision:settings.campaignRevision,classify:spec.classify??null});
 writeFileSync(output,JSON.stringify(report,null,2),{flag:"wx"});console.log(JSON.stringify({runs:report.runs,nextRun:report.nextRun,totalRuns:report.totalRuns,workSteps:report.workSteps,counts:report.counts,distinctFailures:report.failures.length,output,status:report.status}));
 if(report.status!=="complete"||report.counts.failed>0||report.counts.limit>0)process.exitCode=1;
}catch(e){console.error(String(e?.message??e).slice(0,500));process.exitCode=1}
