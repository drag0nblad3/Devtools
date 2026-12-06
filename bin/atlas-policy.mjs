// Optional read-only CI gate over explicitly supplied source metadata and policy.
import {readFileSync,statSync} from "node:fs";
import {buildHealth,checkIndex} from "../studio/codebase-atlas/health.mjs";
import {architectureReport} from "../studio/codebase-atlas/architecture.mjs";
try{
 const [indexPath,policyPath,...flags]=process.argv.slice(2);
 if(!indexPath||!policyPath||flags.some(f=>f!=="--strict-scope"))throw Error("Usage: node bin/atlas-policy.mjs INDEX.json POLICY.json [--strict-scope]");
 const read=(path,max)=>{if(statSync(path).size>max)throw Error("Input exceeds size limit");return JSON.parse(readFileSync(path,"utf8"));};
 const index=checkIndex(read(indexPath,100000000)),policy=read(policyPath,1000000);
 const report=architectureReport(index,buildHealth(index),policy);
 const scopeIncomplete=!index.complete||report.unclassified.length>0||report.unclassifiedEdges>0;
 // Strict scope is restricted to indexed code classification and scan caps.
 // Unresolved dependencies are reported separately, not silently certified.
 const indexedPaths=new Set(index.files.map(f=>f.path));
 const unresolved=[...new Set(index.files.filter(f=>["source","cli","test","example"].includes(f.type)).flatMap(f=>f.dependencies).filter(p=>!indexedPaths.has(p)))].sort();
 const unresolvedHints=index.files.filter(f=>["source","cli","test","example"].includes(f.type)).reduce((n,f)=>n+(f.unresolvedHints?.length??0),0);
 const strict=flags.includes("--strict-scope"),scopeFailed=strict&&(scopeIncomplete||unresolved.length>0||unresolvedHints>0);
 console.log(JSON.stringify({...report,scopeIncomplete,unresolved,unresolvedHints,strict,scopeFailed},null,2));
 if(report.errorCount||scopeFailed)process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=2;}
