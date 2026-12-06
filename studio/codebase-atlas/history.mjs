// Explicit imported Git history; no network or implicit repository access.
import {allowedSourcePath} from "../../lib/development-index.mjs";
export function summarizeHistory(raw,{revision,maxCommits=500}={}){
 if(typeof raw!=="string"||raw.length>64000000||!/^[a-f0-9]{40}$/.test(revision)||!Number.isSafeInteger(maxCommits)||maxCommits<1||maxCommits>1000)throw Error("Invalid history input");
 const counts=new Map();let commits=0,oldest=null,newest=null,current=null,truncated=false;
 for(const piece of raw.split("\0")){
  const token=piece.replace(/^\n+/,"");
  const marker=/^atlas-commit:([a-f0-9]{40}):(\d{1,12})$/.exec(token);
  if(marker){
   if(commits>=maxCommits){truncated=true;break;}
   commits++;const time=Number(marker[2]);oldest=oldest===null?time:Math.min(time,oldest);newest=newest===null?time:Math.max(time,newest);
   current={time,paths:new Set()};continue;
  }
  if(!current||!allowedSourcePath(token)||current.paths.has(token))continue;
  current.paths.add(token);const entry=counts.get(token)??{path:token,commits:0,lastChanged:0};
  entry.commits++;entry.lastChanged=Math.max(entry.lastChanged,current.time);counts.set(token,entry);
  if(counts.size>100000)throw Error("History path budget exceeded");
 }
 return {version:1,kind:"atlas-git-history",revision,commits,oldest,newest,truncated,files:[...counts.values()].sort((a,b)=>b.commits-a.commits||a.path.localeCompare(b.path))};
}
export function historyHotspots(index,health,history){
 if(history?.version!==1||history.kind!=="atlas-git-history"||!/^[a-f0-9]{40}$/.test(history.revision)||
 !Number.isSafeInteger(history.commits)||history.commits<0||history.commits>1000||
 !Array.isArray(history.files)||history.files.length>100000)throw Error("Expected Atlas Git history JSON");
 if(index.revision!==history.revision||index.dirty!==false)return {aligned:false,reason:"Requires the same committed revision and a clean or immutable index",rows:[]};
 const changes=new Map();
 for(const f of history.files){
  if(!f||!allowedSourcePath(f.path)||changes.has(f.path)||!Number.isSafeInteger(f.commits)||f.commits<1||f.commits>history.commits||!Number.isSafeInteger(f.lastChanged)||f.lastChanged<0)throw Error("Malformed history record");
  changes.set(f.path,f);
 }
 const rows=health.rows.filter(f=>changes.has(f.path)).map(f=>({path:f.path,commits:changes.get(f.path).commits,
 lines:f.lines,flags:f.reasons,lastChanged:changes.get(f.path).lastChanged,score:changes.get(f.path).commits*Math.max(1,f.priority)}))
 .sort((a,b)=>b.score-a.score||b.commits-a.commits||b.lines-a.lines||a.path.localeCompare(b.path));
 return {aligned:true,commits:history.commits,truncated:history.truncated,rows};
}
