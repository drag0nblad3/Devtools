// Import measured LCOV line/branch/function totals. No inferred test coverage.
// A user supplies the revision and optional absolute source prefix explicitly.
import {allowedSourcePath} from "../../lib/development-index.mjs";
const sha=s=>typeof s==="string"&&/^[a-f0-9]{40}$/i.test(s);
const pct=(hit,total)=>total?100*hit/total:null;
export function parseLcov(text,{revision,sourcePrefix=""}={}){
 if(typeof text!=="string"||text.length>30000000||!sha(revision)||typeof sourcePrefix!=="string"||sourcePrefix.length>1024)throw Error("Invalid LCOV input or revision");
 const normalize=s=>s.replaceAll("\\","/");
 const prefix=normalize(sourcePrefix).replace(/\/+$/,"");
 const files=new Map(),unmatched=[];let current=null;
 const finish=()=>{
  if(!current)return;
  const {path,lines,branches,functions,totals}=current;current=null;
  if(!allowedSourcePath(path)){if(unmatched.length<1000)unmatched.push(path.slice(0,512));return;}
  if(files.has(path))throw Error("Repeated LCOV source record: "+path+"; merge coverage with your coverage tool first");
  const counts=(keys,found,hit)=>{
   if(keys.size){const n=keys.size,h=[...keys.values()].filter(x=>x>0).length;if((totals[found]!=null&&totals[found]!==n)||(totals[hit]!=null&&totals[hit]!==h))throw Error("Conflicting LCOV totals for "+path);return {total:n,hit:h};}
   const total=totals[found],covered=totals[hit];if(total==null&&covered==null)return null;
   if(total==null||covered==null||covered>total)throw Error("Incomplete or invalid LCOV totals for "+path);
   return {total,hit:covered};
  };
  files.set(path,{path,lines:counts(lines,"LF","LH"),branches:counts(branches,"BRF","BRH"),functions:counts(functions,"FNF","FNH")});
  if(files.size>20000)throw Error("Coverage file limit exceeded");
 };
 const count=s=>{const n=Number(s);if(!/^\d+$/.test(s)||!Number.isSafeInteger(n))throw Error("Invalid LCOV count");return n;};
 const set=(map,key,value)=>{if(map.has(key))throw Error("Repeated LCOV counter");map.set(key,value);};
 for(const line of text.split(/\r?\n/)){
  if(line.startsWith("SF:")){
   finish();let path=normalize(line.slice(3));
   if(prefix&&path.startsWith(prefix+"/"))path=path.slice(prefix.length+1);
   if(path.startsWith("./"))path=path.slice(2);
   current={path,lines:new Map(),branches:new Map(),functions:new Map(),totals:Object.create(null)};continue;
  }
  if(line==="end_of_record"){finish();continue;}
  if(!current)continue;
  const m=/^(LF|LH|BRF|BRH|FNF|FNH):(.*)$/.exec(line);
  if(m){if(Object.hasOwn(current.totals,m[1]))throw Error("Repeated LCOV total");current.totals[m[1]]=count(m[2]);continue;}
  if(line.startsWith("DA:")){const [l,h]=line.slice(3).split(",");if(count(l)<1)throw Error("Invalid line number");set(current.lines,l,count(h));}
  else if(line.startsWith("BRDA:")){const [l,b,n,h]=line.slice(5).split(",");if(count(l)<1||b==null||n==null||h==null)throw Error("Invalid branch");set(current.branches,[l,b,n].join(","),h==="-"?0:count(h));}
  else if(line.startsWith("FNDA:")){const at=line.indexOf(",",5);if(at<0)throw Error("Invalid function count");set(current.functions,line.slice(at+1),count(line.slice(5,at)));}
 }
 finish();
 return {version:1,kind:"atlas-lcov",revision:revision.toLowerCase(),files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path)),unmatched};
}
export function coverageReport(index,health,coverage){
 if(coverage?.version!==1||coverage.kind!=="atlas-lcov"||!sha(coverage.revision)||!Array.isArray(coverage.files)||coverage.files.length>20000)throw Error("Invalid coverage report");
 if(index.revision?.toLowerCase()!==coverage.revision||index.dirty!==false)return {aligned:false,reason:"Coverage requires a user-confirmed matching clean revision",rows:[]};
 const by=new Map();
 for(const f of coverage.files){
  if(!allowedSourcePath(f?.path)||by.has(f.path)||!["lines","branches","functions"].every(k=>f[k]===null||(Number.isSafeInteger(f[k]?.total)&&Number.isSafeInteger(f[k]?.hit)&&f[k].hit>=0&&f[k].total>=f[k].hit)))throw Error("Malformed coverage record");
  by.set(f.path,f);
 }
 const summary={lines:{hit:0,total:0},branches:{hit:0,total:0},functions:{hit:0,total:0}};
 const source=health.rows.filter(r=>r.type==="source"||r.type==="cli"),sourcePaths=new Set(source.map(r=>r.path));
 const rows=source.filter(r=>by.has(r.path)).map(r=>{
  const data=by.get(r.path);for(const k of Object.keys(summary))if(data[k]){summary[k].hit+=data[k].hit;summary[k].total+=data[k].total;}
  return {path:r.path,flags:r.reasons,lines:data.lines,branches:data.branches,functions:data.functions,linePercent:data.lines?pct(data.lines.hit,data.lines.total):null};
 }).sort((a,b)=>(a.linePercent??101)-(b.linePercent??101)||b.flags.length-a.flags.length||a.path.localeCompare(b.path));
 return {aligned:true,rows,summary,sourceFiles:source.length,measuredFiles:rows.length,missing:source.filter(r=>!by.has(r.path)).map(r=>r.path),unmatched:[...new Set([...(coverage.unmatched??[]),...coverage.files.filter(f=>!sourcePaths.has(f.path)).map(f=>f.path)])],
 note:"Measured totals only for matched source/CLI files. Missing files are unknown, not zero coverage. LCOV revision is supplied by the user, not independently certified."};
}
