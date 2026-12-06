import {extractDependencyHints,createDependencyResolver,DEPENDENCY_ADAPTER_VERSION} from "./source-dependency-adapters.mjs";
import {sourceHealthSignals,SOURCE_HEALTH_VERSION} from "./source-health-signals.mjs";
// Bounded static source metadata. Heuristic lexical index, not a compiler,
// embedding model, or guarantee of complete call/reference resolution.
const safe=p=>typeof p==="string"&&p.length<=512&&/^[A-Za-z0-9_.\/-]+$/.test(p)&&!p.startsWith("/")&&!p.split("/").some(x=>!x||x==="."||x==="..");
export function allowedSourcePath(p){
 return safe(p)&&!p.split("/").some(x=>/^(?:\.git|\.godot|node_modules|vendor|build|dist|generated|assets|secrets|private)$/i.test(x)||/secret|credential|keystore|password|private[_-]?key|\.env|token[_.-]/i.test(x))&&/\.(?:mjs|cjs|js|jsx|ts|tsx|gd|py|md|json|toml|ya?ml|gdshader|godot|mts|cts)$/i.test(p);
}
const words=s=>[...new Set(s.replace(/([a-z0-9])([A-Z])/g,"$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>=2&&x.length<=60))];
const normalize=p=>{const a=[];for(const x of p.split("/")){if(x==="."||!x)continue;if(x===".."){if(!a.length)return null;a.pop()}else a.push(x)}return a.join("/")};
const resolve=(path,ref)=>normalize(path.split("/").slice(0,-1).concat(ref).join("/"));
const hash=s=>{let a=2166136261,b=2246822519;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,3266489917)}return (a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0")};
const kind=p=>p.endsWith(".md")?"doc":/(^|\/)(?:tests?|checks?|fixtures)(\/|$)|\.test\./.test(p)?"test":p.startsWith("bin/")?"cli":p.startsWith("examples/")?"example":/\.(?:mjs|cjs|js|jsx|ts|tsx|mts|cts|gd|py|gdshader)$/.test(p)?"source":"config";
function extract(path,source){
 const type=kind(path),lines=source.split(/\r?\n/),symbols=[],refs=new Set(),terms=new Map(),labels=new Set();
 const add=(name,line,role,visibility)=>{if(symbols.length<1000&&!symbols.some(s=>s.name===name&&s.line===line))symbols.push({name,line,role,visibility})};
 const count=(s,n)=>{for(const w of words(s)){const old=terms.get(w)??0;if(terms.size<4096||old)terms.set(w,Math.min(255,old+n))}};
 count(path,16);
 for(let i=0;i<lines.length;i++){
  const line=lines[i];let m;
  if(type==="doc"){m=/^\s*#{1,6}\s+(.{1,100})$/.exec(line);if(m){for(const w of words(m[1]))labels.add(w);count(m[1],5)}}
  else if(path.endsWith(".gd")){
   m=/^\s*(?:(?:static|@warning_ignore)\s+)?func\s+([A-Za-z_]\w*)\s*\(/.exec(line);if(m)add(m[1],i+1,"function",m[1].startsWith("_")?"internal":"public");
   m=/^\s*class_name\s+([A-Za-z_]\w*)/.exec(line);if(m)add(m[1],i+1,"class","public");
  }else if(path.endsWith(".py")){
   m=/^\s*(?:async\s+)?(def|class)\s+([A-Za-z_]\w*)/.exec(line);if(m)add(m[2],i+1,m[1]==="def"?"function":"class",m[2].startsWith("_")?"internal":"public");
  }else{
   for(const m of line.matchAll(/(?:^|[;}]\s*|\s)(?:(export)\s+(?:default\s+)?)?(?:async\s+)?(function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g))if(m[1]||m[2]==="function"||m[2]==="class")add(m[3],i+1,m[2],m[1]?"public":"internal");
  }
  if(i<24&&/^\s*(?:\/\/|#)/.test(line))count(line,2);
 }
 for(const s of symbols)count(s.name,s.visibility==="public"?12:3);
 if(type==="doc"){
  for(const m of source.matchAll(/\[[^\]\n]*\]\(([^)\s#]+)(?:#[^)]*)?\)/g))if(!/^[a-z]+:|^\/|^#/.test(m[1])){const p=resolve(path,m[1]);if(p&&allowedSourcePath(p))refs.add(p)}
  for(const m of source.matchAll(/[\x60](lib\/[\w./-]+\.mjs|bin\/[\w./-]+\.mjs|godot-lab\/runtime\/[\w./-]+\.gd)[\x60]/g))if(allowedSourcePath(m[1]))refs.add(m[1]);
 }else{
  for(const m of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*|\brequire\s*\(\s*)["'](\.[^"'\r\n]+)["']/g)){const p=resolve(path,m[1]);if(p&&(allowedSourcePath(p)||(!/\.[^/]+$/.test(p)&&allowedSourcePath(p+".ts"))))refs.add(p)}
  if(!/\.(?:gd|gdshader)$/.test(path))for(const m of source.matchAll(/["']res:\/\/([^"'\r\n]+)["']/g)){const p="godot-lab/"+m[1];if(allowedSourcePath(p))refs.add(p)}
 }
 const normalized=type==="source"?source.replace(/^\s*\/\/[^\n]*$/gm,"").replace(/^\s*#[^\n]*$/gm,"").replace(/\s+/g," ").trim():"";
 return {path,type,dependencyAdapterVersion:DEPENDENCY_ADAPTER_VERSION,dependencyHints:extractDependencyHints(path,source),healthSignals:["source","test","cli","example"].includes(type)?sourceHealthSignals(path,source,symbols):null,lines:lines.length,chars:source.length,revision:hash(source),duplicateKey:normalized.length>=200?hash(normalized):null,symbols,dependencies:[...refs].sort(),terms:[...terms].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,192),labels:[...labels].slice(0,64)};
}
export function buildDevelopmentIndex({files,previous=null,maxFiles=20000,maxChars=80000000,maxFileChars=524288}){
 if(!Array.isArray(files)||files.length>100000||![maxFiles,maxChars,maxFileChars].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error("invalid index limits");
 const old=new Map((previous?.files??[]).map(f=>[f.path,f])),seen=new Set(),rows=[],omitted=[];let chars=0,reused=0;
 for(const f of [...files].sort((a,b)=>String(a?.path).localeCompare(String(b?.path),"en"))){
  if(!f||!safe(f.path)||seen.has(f.path)||typeof f.source!=="string")throw Error("invalid source record");seen.add(f.path);
  if(!allowedSourcePath(f.path)){omitted.push({path:f.path,reason:"excluded"});continue}
  if(f.source.length>maxFileChars||rows.length>=maxFiles||chars+f.source.length>maxChars){omitted.push({path:f.path,reason:"budget"});continue}
  chars+=f.source.length;const prior=old.get(f.path),revision=hash(f.source);
  if(prior&&prior.revision===revision&&prior.chars===f.source.length&&prior.dependencyAdapterVersion===DEPENDENCY_ADAPTER_VERSION&&Object.hasOwn(prior,"healthSignals")&&(!prior.healthSignals||prior.healthSignals.version===SOURCE_HEALTH_VERSION)){rows.push(prior);reused++}else rows.push(extract(f.path,f.source));
 }
 const resolved=rows.map(createDependencyResolver(rows));
 return {version:1,files:resolved,omitted,chars,reused,complete:!omitted.some(x=>x.reason==="budget")};
}
export function selectDevelopmentContext({index,query,maxChars=12000,maxFiles=30}){
 if(!index||!Array.isArray(index.files)||typeof query!=="string"||query.length>4096||!Number.isSafeInteger(maxChars)||maxChars<256||!Number.isSafeInteger(maxFiles)||maxFiles<0)throw Error("invalid context request");
 const qs=words(query),rows=[],byPath=new Map(index.files.map(f=>[f.path,f]));
 for(const f of index.files){const terms=new Map(f.terms),score=qs.reduce((sum,w)=>sum+(terms.get(w)??0),0);if(score)rows.push({f,score})}
 rows.sort((a,b)=>b.score-a.score||(a.f.path<b.f.path?-1:1));
 const out={query,estimatedTokensNote:"Character budget only; no actual model token measurement.",completeIndex:index.complete,files:[],omitted:0},selected=new Set();
 function append(f,score,reason){if(selected.has(f.path))return;if(out.files.length>=maxFiles){out.omitted++;return}const relevant=f.symbols.filter(s=>words(s.name).some(w=>qs.includes(w)));const row={path:f.path,type:f.type,score,reason,lines:f.lines,symbols:(relevant.length?relevant:f.symbols.filter(s=>s.visibility==="public")).slice(0,8),dependencies:f.dependencies.slice(0,12)};out.files.push(row);if(JSON.stringify(out).length>maxChars-24){out.files.pop();out.omitted++;return}selected.add(f.path)}
 for(const {f,score} of rows)append(f,score,"query");
 for(const {f,score} of rows.slice(0,5))if(selected.has(f.path))for(const p of f.dependencies){const d=byPath.get(p);if(d)append(d,Math.floor(score/2),"dependency")}
 return out;
}
// The caller owns an immutable index snapshot for the lifetime of this analyzer.
// Prepare the reverse graph once for repeated queries; results are independent.
export function createDevelopmentAnalyzer(index){
 if(!index||!Array.isArray(index.files))throw Error("invalid impact index");
 const by=new Map(index.files.map(f=>[f.path,f])),reverse=new Map(),unknown=new Set(),groups=new Map(),duplicates=new Map();
 const missingDocs=[],hinted=new Set();
 for(const f of index.files){
  const root=f.path.split("/").slice(0,f.path.startsWith("godot-lab/")?2:1).join("/"),g=groups.get(root)??{root,files:0,chars:0,symbols:0};
  g.files++;g.chars+=f.chars;g.symbols+=f.symbols.length;groups.set(root,g);
  if(f.duplicateKey){if(!duplicates.has(f.duplicateKey))duplicates.set(f.duplicateKey,[]);duplicates.get(f.duplicateKey).push(f.path);}
  if(f.unresolvedHints?.length)hinted.add(f.path);
  const missing=[];
  for(const d of new Set(f.dependencies)){
   if(!by.has(d)){unknown.add(d);missing.push(d);}
   if(!reverse.has(d))reverse.set(d,[]);reverse.get(d).push(f.path);
  }
  if(f.type==="doc"&&missing.length)missingDocs.push({path:f.path,missing});
 }
 const architecture=[...groups.values()].sort((a,b)=>a.root<b.root?-1:1),duplicateCandidates=[...duplicates.values()].filter(a=>a.length>1),unresolvedReferences=[...unknown].sort();
 return function analyze({changed=[],previous=null,maxAffected=10000}={}){
  if(!Array.isArray(changed)||!Number.isSafeInteger(maxAffected)||maxAffected<1)throw Error("invalid impact");
  const changedSet=new Set(changed),pending=[],queued=new Set(),affected=[],docs=[],tests=[];
  for(const p of changedSet){if(!safe(p))throw Error("invalid changed path");pending.push(p);queued.add(p);}
  let cursor=0;
  for(;cursor<pending.length&&cursor<maxAffected;cursor++){
   const p=pending[cursor],f=by.get(p);
   if(f){affected.push(p);if(f.type==="test")tests.push(p);if(f.type==="doc")docs.push(p);}
   for(const q of reverse.get(p)??[])if(!queued.has(q)){queued.add(q);pending.push(q);}
  }
  const unknownChanges=[...changedSet].filter(p=>!by.has(p)),old=new Set((previous?.files??[]).map(f=>f.path));
  const documentationReview=docs.filter(p=>!changedSet.has(p)).map(p=>({path:p,reason:"references changed or affected code; review, not proven stale"}));
  if(old.size)for(const f of missingDocs)if(f.missing.some(d=>old.has(d)))documentationReview.push({path:f.path,reason:"previously indexed reference absent"});
  const dynamic=affected.some(p=>by.get(p)?.type==="config"||p.startsWith(".github/")||/(?:^|\/)(?:AGENTS|CLAUDE)\.md$/.test(p));
  const impactTruncated=cursor<pending.length;
  return {architecture:architecture.map(g=>({...g})),duplicateCandidates:duplicateCandidates.map(g=>[...g]),unresolvedReferences:[...unresolvedReferences],changed:[...changedSet].sort(),affected:affected.sort(),tests:tests.sort(),documentationReview,unknownChanges,fullRegressionRequired:true,targetedSelectionReliable:index.complete&&!unknownChanges.length&&!impactTruncated&&!dynamic&&!hinted.size,impactTruncated,stages:[{id:"inspect",files:[...changedSet].sort()},{id:"targeted-tests",depends:["inspect"],files:[...tests]},{id:"documentation",depends:["inspect"],files:documentationReview.map(x=>x.path)},{id:"full-regression",depends:["targeted-tests","documentation"],files:[]}]};
 };
}
export function analyzeDevelopmentIndex({index,...options}){return createDevelopmentAnalyzer(index)(options);}
