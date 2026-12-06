// Read a bounded, immutable Git revision. Never executes consumer code.
import {execFileSync} from "node:child_process";
import {writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {summarizeHistory} from "../studio/codebase-atlas/history.mjs";
try{
 const [root,output,limit="500"]=process.argv.slice(2),maxCommits=Number(limit);
 if(!root||!output||!Number.isSafeInteger(maxCommits)||maxCommits<1||maxCommits>1000)throw Error("Usage: node bin/atlas-history.mjs CHECKOUT OUTPUT.json [1..1000 commits]");
 const git=args=>execFileSync("git",["-C",root,...args],{encoding:"utf8",maxBuffer:64000000});
 const revision=git(["rev-parse","HEAD"]).trim();
 const raw=git(["log","--no-merges","--no-renames","--no-show-signature","--format=%x00atlas-commit:%H:%ct%x00","--name-only","-z","--max-count="+(maxCommits+1),revision,"--"]);
 const report=summarizeHistory(raw,{revision,maxCommits});
 writeFileSync(resolve(output),JSON.stringify(report),{flag:"wx"});
 console.log(JSON.stringify({revision,commits:report.commits,paths:report.files.length,truncated:report.truncated,output:resolve(output)}));
}catch(e){console.error(e.message);process.exitCode=1}
