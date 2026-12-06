import {createDevelopmentAnalyzer,selectDevelopmentContext} from "../../lib/development-index.mjs";
import {buildHealth,checkIndex,compareIndexes} from "./health.mjs";
import {sampleIndex,localIndex,githubIndex,createPublicScanCache} from "./sources.mjs";
import {maintenanceReport} from "./maintenance.mjs";
import {historyHotspots} from "./history.mjs";
import {projectSnapshot,validatePortfolio,saveProjectSnapshot,comparePortfolio,portfolioTrends} from "./portfolio.mjs";
import {validateArchitecturePolicy,architectureReport,directoryView} from "./architecture.mjs";
import {parseLcov,coverageReport} from "./coverage.mjs";
import {buildAssignments,assignmentsMarkdown} from "./assignments.mjs";
import {executeAtlasTask} from "./worker-client.mjs";
const $=id=>document.getElementById(id);
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
const empty=(id,text)=>$(id).replaceChildren(make("p",text,"muted"));
let index,analyzeImpact,health,maintenance,baseline,historyData,historyReport,selected,page=0,controller=null,context="";
const PAGE=40;
let directory="",policy,policyReport,measuredCoverage,measuredReport,assignmentPlan;
let portfolio={version:1,snapshots:[]};
const publicCache=createPublicScanCache();
function fileLink(path){const b=make("button",path,"filelink");b.onclick=()=>{showFile(path);$("detail").scrollIntoView({block:"start",behavior:"smooth"});};return b;}
function list(id,values,{links=false,limit=30}={}){
 const out=make("div",undefined,"stack");
 for(const value of values.slice(0,limit))out.append(links?fileLink(value):make("div",value));
 if(values.length>limit)out.append(make("div","+"+(values.length-limit)+" more (see report)","muted"));
 if(!values.length)out.append(make("span","None detected","muted"));
 $(id).replaceChildren(out);
}
function groupList(id,groups){
 const out=make("div");
 for(const paths of groups.slice(0,30)){const box=make("div",undefined,"findings stack");for(const p of paths.slice(0,20))box.append(fileLink(p));if(paths.length>20)box.append(make("span","+"+(paths.length-20)+" more"));out.append(box);}
 if(!groups.length)out.append(make("span","None detected","muted"));
 if(groups.length>30)out.append(make("span","+"+(groups.length-30)+" groups (see report)"));
 $(id).replaceChildren(out);
}
function renderArchitecture(){
 const top=health.architecture.slice().sort((a,b)=>b.chars-a.chars),max=Math.max(1,...top.map(x=>x.chars));
 $("groups").replaceChildren(...top.slice(0,30).map(g=>{
  const row=make("div",undefined,"barrow"),track=make("div",undefined,"bartrack"),bar=make("div",undefined,"bar");
  bar.style.width=(100*g.chars/max)+"%";track.append(bar);row.append(make("span",g.root),track,make("span",g.files+" files"));return row;
 }));
 list("boundaries",health.boundaries.map(x=>x.from+" → "+x.to+" · "+x.count+" links"));
}
function renderDirectory(){
 const view=directoryView(health,directory);
 $("dir-path").textContent=directory||"/";$("dir-up").disabled=!directory;
 const children=$("dir-children");children.replaceChildren();
 for(const n of view.children.slice(0,100)){
  const row=make("div",undefined,"toolbar"),button=make("button",(n.kind==="directory"?"▸ ":"")+n.path,"filelink");
  button.onclick=()=>{if(n.kind==="directory"){directory=n.path;renderDirectory();}else{showFile(n.path);$("detail").scrollIntoView({block:"start"});}};
  row.append(button,make("small",n.files+" files · "+n.lines+" lines · "+n.flagged+" flagged · "+n.incoming+" in / "+n.outgoing+" out","muted"));children.append(row);
 }
 if(view.children.length>100)children.append(make("p","Showing first 100 children by line count","muted"));
 list("dir-edges",view.edges.map(e=>e.from+" → "+e.to+" · "+e.count).concat(["External incoming: "+view.externalIn,"External outgoing: "+view.externalOut]));
}
function renderPolicy(){
 policyReport=null;
 if(!policy){empty("policy-result","No architecture policy imported");return;}
 try{policyReport=architectureReport(index,health,policy);}catch(e){empty("policy-result",e.message);return;}
 const p=policyReport,el=$("policy-result");el.replaceChildren(make("p",p.violationCount+" rule violations · "+p.errorCount+" errors · "+p.checked+" classified edges · "+p.unclassifiedEdges+" unclassified edges"));
 for(const l of p.layerCounts)el.append(make("small",l.id+" · "+l.files+" files","muted"));
 for(const v of p.violations.slice(0,50)){const box=make("div",undefined,"findings stack");box.append(make("strong",v.severity+" · "+v.rule),fileLink(v.from),make("span","→"),fileLink(v.to));el.append(box);}
 if(p.violationCount>50)el.append(make("p","First 50 displayed; export report for more","muted"));
 el.append(make("p",p.note,"muted"));
}
function renderMeasuredCoverage(){
 measuredReport=null;
 if(!measuredCoverage){empty("coverage-result","No measured coverage imported");return;}
 try{measuredReport=coverageReport(index,health,measuredCoverage);}catch(e){empty("coverage-result",e.message);return;}
 if(!measuredReport.aligned){empty("coverage-result",measuredReport.reason);return;}
 const r=measuredReport,el=$("coverage-result");
 const format=x=>!x||!x.total?"—":(100*x.hit/x.total).toFixed(1)+"% ("+x.hit+"/"+x.total+")";
 el.replaceChildren(make("p",r.measuredFiles+" / "+r.sourceFiles+" indexed source/CLI files matched · "+r.missing.length+" unknown · "+r.unmatched.length+" unmatched report paths"));
 for(const [k,v] of Object.entries(r.summary))el.append(make("div",k+": "+format(v)));
 for(const f of r.rows.slice(0,50)){const box=make("div",undefined,"findings stack");box.append(fileLink(f.path),make("small","Lines "+format(f.lines)+" · branches "+format(f.branches)+" · functions "+format(f.functions)));el.append(box);}
 el.append(make("p",r.note,"muted"));
}
function renderAssignments(precomputed=null){
 const workers=Number($("worker-count").value)||4;
 if(!Number.isSafeInteger(workers)||workers<1||workers>16){$("worker-count").value="4";return renderAssignments();}
 assignmentPlan=precomputed??buildAssignments(index,maintenance,{maxWorkers:workers});
 const el=$("assignments");el.replaceChildren(make("p",assignmentPlan.taskCount+" assignments across "+assignmentPlan.waves.length+" waves. "+assignmentPlan.note,"muted"));
 for(const w of assignmentPlan.waves){const box=make("div",undefined,"findings stack");box.append(make("strong","Wave "+w.number));for(const t of w.tasks)box.append(make("div",t.id+" · "+t.kind+" · "+t.targets.length+" edit targets · "+t.affectedCount+" potentially affected"));el.append(box);}
}
function renderTable(){
 const q=$("filter").value.toLowerCase(),sort=$("sort").value;
 const rows=health.rows.filter(r=>r.path.toLowerCase().includes(q)&&(!$("flagged").checked||r.priority));
 rows.sort((a,b)=>sort==="path"?a.path.localeCompare(b.path):b[sort]-a[sort]||b.lines-a.lines||a.path.localeCompare(b.path));
 const pages=Math.max(1,Math.ceil(rows.length/PAGE));page=Math.min(page,pages-1);
 $("files").replaceChildren(...rows.slice(page*PAGE,(page+1)*PAGE).map(r=>{
  const tr=make("tr"),td=make("td");td.append(fileLink(r.path));tr.append(td,...[r.lines,r.incoming,r.outgoing,r.reasons.join(", ")||"—"].map(v=>make("td",String(v))));return tr;
 }));
 $("page").textContent=(page+1)+" / "+pages+" · "+rows.length+" files";$("prev").disabled=page===0;$("next").disabled=page>=pages-1;
}
function showFile(path){
 const f=index.files.find(x=>x.path===path);if(!f){selected=null;$("selection").textContent=path+" · not present in current index";for(const id of ["graph","imports","dependents","impact","symbols","regions"])empty(id,"Not present in this index");return;}
 selected=path;const r=health.rows.find(x=>x.path===path),incoming=r?.dependents??index.files.filter(x=>x.dependencies.includes(path)).map(x=>x.path),outgoing=r?.dependencies??f.dependencies;
 $("selection").textContent=path+" · "+f.lines+" lines · "+f.type;
 const graph=make("div",undefined,"graph");
 const side=(paths,label)=>{const box=make("div",undefined,"node stack");box.append(make("small",label+" ("+paths.length+")"));for(const p of paths.slice(0,4))box.append(fileLink(p));if(paths.length>4)box.append(make("small","+"+(paths.length-4)+" more"));return box;};
 const center=make("div",path,"node center");center.append(make("small","→ imports"));graph.append(side(incoming,"Imported by →"),center,side(outgoing,"Dependencies"));$("graph").replaceChildren(graph);
 list("imports",f.dependencies,{links:true});list("dependents",incoming,{links:true});
 const impact=analyzeImpact({changed:[path]});
 list("impact",["Affected indexed files: "+impact.affected.length,"Candidate tests: "+impact.tests.length,"Full regression required",...impact.tests],{limit:30});
 list("symbols",f.symbols.map(s=>s.name+" · line "+s.line),{limit:60});
 if(f.healthSignals)list("regions",f.healthSignals.regions.map(r=>r.name+" · "+r.start+"–"+r.end+" · "+r.decisions+" decision tokens"),{limit:60});else empty("regions","No lexical health metadata; rebuild the source index.");
}
function comparison(){
 if(!baseline)return;
 const diff=compareIndexes(index,baseline);
 const container=$("comparison");container.replaceChildren(make("p",diff.rows.length+" differences in indexed paths"+(diff.comparableCoverage?"":" · incomplete coverage; absence is not proof of deletion")));
 for(const row of diff.rows.slice(0,100)){const el=make("div",undefined,"stack");el.append(fileLink(row.path),make("small",row.state+(row.delta===null?"":" · "+(row.delta>0?"+":"")+row.delta+" lines")));container.append(el);}
 if(diff.rows.length>100)container.append(make("p","First 100 shown; export full report."));
}
function renderMaintenance(precomputed=null){
 maintenance=precomputed??maintenanceReport(index,health);
 $("signal-coverage").textContent=maintenance.metadataFiles+" / "+maintenance.codeFiles+" code files contain lexical health metadata · "+maintenance.truncatedFiles+" block scans capped. Declaration spans are not AST function boundaries; decision tokens are not measured cyclomatic complexity.";
 const hot=$("hot-regions");hot.replaceChildren();
 for(const h of maintenance.hotRegions.slice(0,20)){const box=make("div",undefined,"findings stack");box.append(fileLink(h.path),make("span",h.name+" · lines "+h.start+"–"+h.end+" · "+h.decisions+" decision tokens"));hot.append(box);}
 if(!maintenance.hotRegions.length)hot.append(make("p","No region candidates in available metadata","muted"));
 const clone=$("clone-blocks");clone.replaceChildren();
 for(const g of maintenance.cloneGroups.slice(0,15)){const box=make("div",undefined,"findings stack");for(const o of g.occurrences.slice(0,10))box.append(fileLink(o.path),make("small","Lines "+o.start+"–"+o.end));if(g.occurrences.length>10)box.append(make("small","More occurrences in export"));clone.append(box);}
 if(!maintenance.cloneGroups.length)clone.append(make("p","No matching blocks in available metadata","muted"));
 const structural=$("structural-blocks");structural.replaceChildren(make("p",maintenance.structuralMetadataFiles+" files with structural fingerprints · "+maintenance.structuralCandidateCount+" candidate groups. Weaker than exact matches; inspect original source.","muted"));
 for(const g of maintenance.structuralGroups.slice(0,15)){const box=make("div",undefined,"findings stack");for(const o of g.occurrences.slice(0,5))box.append(fileLink(o.path),make("small","Lines "+o.start+"–"+o.end));if(g.fileCount>5)box.append(make("small",g.fileCount+" matching files; more in export"));structural.append(box);}
 const plans=$("plans");plans.replaceChildren();
 for(const p of maintenance.plans){const box=make("div",undefined,"findings stack");box.append(make("strong",p.kind+" · "+p.reason));for(const path of p.paths.slice(0,10))box.append(fileLink(path));box.append(make("small",p.affected+" potentially affected files · "+p.testCount+" candidate tests"+(p.impactTruncated?" · truncated impact":"")));for(const test of p.tests.slice(0,4))box.append(fileLink(test));plans.append(box);}
 if(!maintenance.plans.length)plans.append(make("p","No recommended review batches","muted"));
}
function renderHistory(){
 historyReport=null;
 if(!historyData){empty("history","No history imported");return;}
 try{historyReport=historyHotspots(index,health,historyData);}catch(e){empty("history",e.message);return;}
 if(!historyReport.aligned){empty("history",historyReport.reason);return;}
 const el=$("history");el.replaceChildren(make("p",historyReport.commits+" recent non-merge commits"+(historyReport.truncated?" · bounded sample":"")+" · "+historyReport.rows.length+" changed indexed code files"));
 for(const r of historyReport.rows.slice(0,30)){const box=make("div",undefined,"findings stack");box.append(fileLink(r.path),make("small",r.commits+" commits · "+r.lines+" lines · "+(r.flags.join(", ")||"no size/coupling flags")));el.append(box);}
}
function renderTrends(){
 const el=$("portfolio-trends");el.replaceChildren();
 const groups=portfolioTrends(portfolio).filter(g=>g.points.length>=2);
 if(!groups.length){el.append(make("p","Capture at least two snapshots of the same project.","muted"));return;}
 for(const g of groups){const box=make("div",undefined,"findings stack");box.append(make("strong",g.label));const max=Math.max(1,...g.points.map(p=>p.lines));
 for(const p of g.points){const row=make("div",undefined,"barrow"),track=make("div",undefined,"bartrack"),bar=make("div",undefined,"bar");bar.style.width=(100*p.lines/max)+"%";track.append(bar);row.append(make("small",p.capturedAt===null?(p.revision||"unversioned").slice(0,12):new Date(p.capturedAt).toLocaleDateString()),track,make("small",p.lines+" L"));box.append(row,make("small",p.delta?"Change: "+(p.delta.lines>=0?"+":"")+p.delta.lines+" lines · "+(p.delta.flaggedPer100===null?"flag rate unknown":(p.delta.flaggedPer100>=0?"+":"")+p.delta.flaggedPer100.toFixed(1)+" flags per 100"):"No comparable previous capture","muted"));}
 el.append(box);}
 el.append(make("p","Capture order, not verified commit ancestry. Matching project label and complete scope still do not prove identical scan scope.","muted"));
}
function renderPortfolio(){
 renderTrends();
 const report=comparePortfolio(portfolio),el=$("portfolio");
 el.replaceChildren(make("p",report.rows.length+" captured snapshots · "+(report.sameThresholds?"Matching size/coupling thresholds":"Different thresholds; compare cautiously")+" · "+(report.completeScopes?"Within indexed scopes":"Some scans incomplete"),"muted"));
 if(!report.rows.length)return;
 const wrapper=make("div",undefined,"scroll"),table=make("table"),head=make("tr");
 for(const name of ["Project / revision","Code files","Lines","Flagged / 100","Cyclic files","Scope","Remove"])head.append(make("th",name));
 const thead=make("thead");thead.append(head);table.append(thead);const tbody=make("tbody");
 for(const s of report.rows){const row=make("tr"),label=make("td");label.append(make("strong",s.label),make("div",(s.revision||"unversioned").slice(0,12)+(s.dirty===true?" · dirty":"") ,"muted"));row.append(label);
 for(const v of [s.code,s.lines,s.flaggedPer100===null?"—":s.flaggedPer100.toFixed(1),s.cyclic,s.complete?"Indexed scope":"Partial"])row.append(make("td",String(v)));
 const td=make("td"),button=make("button","Remove");button.onclick=()=>{portfolio.snapshots.splice(s.position,1);renderPortfolio();};td.append(button);row.append(td);tbody.append(row);}
 table.append(tbody);wrapper.append(table);el.append(wrapper);
}
function thresholdsNow(){
 const values=["large","fanout","fanin"].map(id=>Number($(id).value));
 if(!values.every(n=>Number.isSafeInteger(n)&&n>0)){["large","fanout","fanin"].forEach((id,i)=>$(id).value=[500,12,15][i]);return thresholdsNow();}
 return {large:values[0],fanOut:values[1],fanIn:values[2]};
}
function workersNow(){const n=Number($("worker-count").value);if(!Number.isSafeInteger(n)||n<1||n>16){$("worker-count").value="4";return 4;}return n;}
function render(precomputed=null){
 const thresholds=thresholdsNow();
 health=precomputed?.health??buildHealth(index,thresholds);
 $("project").textContent=index.label||"Imported index";$("coverage").textContent=(index.complete?"Within index scope":"Partial index — findings are lower bounds")+" · revision "+(index.revision||"not recorded")+" · "+index.omitted.length+" omitted · source path filters apply";
 $("metrics").replaceChildren(...Object.entries(health.summary).filter(([k])=>k!=="complete").map(([k,v])=>{const el=make("div",undefined,"metric");el.append(make("strong",v.toLocaleString()),make("span",k));return el;}));
 renderArchitecture();renderDirectory();renderTable();renderMaintenance(precomputed?.maintenance);renderAssignments(precomputed?.assignmentPlan);renderPolicy();renderMeasuredCoverage();renderHistory();groupList("cycles",health.components);groupList("duplicates",health.duplicates);list("unresolved",health.unresolved.concat(health.unresolvedHints.map(h=>h.path+" · "+h.kind+": "+h.value)));
 if(selected&&index.files.some(f=>f.path===selected))showFile(selected);else if(health.rows.length)showFile(health.rows[0].path);else {selected=null;$("selection").textContent="No indexed code files";for(const id of ["graph","imports","dependents","impact","symbols","regions"])empty(id,"No indexed files");}
 comparison();renderPortfolio();
}
function activate(next,computed=null){checkIndex(next);index=next;analyzeImpact=createDevelopmentAnalyzer(index);page=0;selected=null;directory="";context="";$("context").textContent="";$("copy-context").disabled=true;render(computed);}
async function run(load){
 controller?.abort();const own=new AbortController();controller=own;$("cancel").disabled=false;
 const locked=["large","fanout","fanin","worker-count"];for(const id of locked)$(id).disabled=true;
 $("status").textContent="Reading source metadata…";
 const task=(kind,payload)=>executeAtlasTask(kind,payload,{signal:own.signal,onMode:mode=>{if(controller===own)$("status").textContent="Computing "+kind+" ("+mode+")…";}});
 try{const next=await load({signal:own.signal,buildIndex:payload=>task("index",payload),onProgress:(n,total)=>{if(controller===own)$("status").textContent="Read "+n+" of "+total+" eligible paths";}});if(controller!==own||own.signal.aborted)return;
  const computed=await task("workspace",{index:next,thresholds:thresholdsNow(),maxWorkers:workersNow()});if(controller!==own||own.signal.aborted)return;
  activate(next,computed);const s=next.scanStats;$("status").textContent="Loaded "+next.files.length+" indexed files."+(s?" "+s.cacheHits+" cache hits; "+s.downloadAttempts+" download attempts; "+s.metadataReused+" metadata rows reused.":""); }
 catch(e){if(controller===own)$("status").textContent=own.signal.aborted?"Scan cancelled":String(e.message||e);}
 finally{if(controller===own){controller=null;$("cancel").disabled=true;for(const id of locked)$(id).disabled=false;}}
}
async function readIndex(file){if(!file||file.size>100000000)throw Error("Choose a JSON index under 100 MB");return checkIndex(JSON.parse(await file.text()));}
function download(name,obj){const text=typeof obj==="string"?obj:JSON.stringify(obj,null,2);const url=URL.createObjectURL(new Blob([text],{type:typeof obj==="string"?"text/plain":"application/json"}));const a=make("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$("demo").onclick=()=>run(async()=>sampleIndex());
$("folder").onchange=e=>{const files=Array.from(e.target.files);if(files.length)run(o=>localIndex(files,o));e.target.value="";};
$("import").onchange=e=>{const f=e.target.files[0];if(f)run(()=>readIndex(f));e.target.value="";};
$("baseline").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(f)try{baseline=await readIndex(f);comparison();}catch(err){$("status").textContent=err.message;}};
$("repo-form").onsubmit=e=>{e.preventDefault();const name=$("repo").value;run(o=>githubIndex(name,{...o,cache:publicCache}));};
$("cache-clear").onclick=()=>{publicCache.clear();$("status").textContent="Public source cache cleared.";};
$("cancel").onclick=()=>{controller?.abort();$("status").textContent="Cancelling scan…";};
$("history-input").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{if(f.size>20000000)throw Error("History JSON exceeds 20 MB");historyData=JSON.parse(await f.text());renderHistory();}catch(err){$("status").textContent=err.message;}};
$("portfolio-save").onclick=()=>{try{portfolio=saveProjectSnapshot(portfolio,projectSnapshot(index,health,maintenance,{large:Number($("large").value),fanOut:Number($("fanout").value),fanIn:Number($("fanin").value)},Date.now()));renderPortfolio();}catch(e){$("status").textContent=e.message;}};
$("portfolio-export").onclick=()=>download("atlas-portfolio.json",portfolio);
$("portfolio-import").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{if(f.size>1000000)throw Error("Portfolio JSON exceeds 1 MB");portfolio=validatePortfolio(JSON.parse(await f.text()));renderPortfolio();}catch(err){$("status").textContent=err.message;}};
$("portfolio-clear").onclick=()=>{if(confirm("Clear all captured portfolio snapshots?")){portfolio={version:1,snapshots:[]};renderPortfolio();}};
$("dir-up").onclick=()=>{directory=directory.split("/").slice(0,-1).join("/");renderDirectory();};
$("policy-input").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{if(f.size>1000000)throw Error("Policy exceeds 1 MB");policy=validateArchitecturePolicy(JSON.parse(await f.text()));renderPolicy();}catch(err){$("status").textContent=err.message;}};
$("policy-example").onclick=()=>download("atlas-policy.json",{version:1,layers:[{id:"core",prefixes:["src/core"]},{id:"ui",prefixes:["src/ui"]}],rules:[{id:"core-independent",from:"core",allow:["core"],severity:"error"},{id:"ui-dependencies",from:"ui",allow:["ui","core"],severity:"warning"}]});
$("policy-clear").onclick=()=>{policy=null;renderPolicy();};
$("coverage-input").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{if(f.size>30000000)throw Error("LCOV exceeds 30 MB");measuredCoverage=parseLcov(await f.text(),{revision:$("coverage-revision").value.trim(),sourcePrefix:$("coverage-prefix").value.trim()});renderMeasuredCoverage();}catch(err){$("status").textContent=err.message;}};
$("coverage-clear").onclick=()=>{measuredCoverage=null;renderMeasuredCoverage();};
$("worker-count").onchange=()=>renderAssignments();
$("assignments-export").onclick=()=>download("atlas-worker-assignments.md",assignmentsMarkdown(assignmentPlan));
$("export").onclick=()=>download("development-index.json",index);
$("report").onclick=()=>download("atlas-report.json",{label:index.label,revision:index.revision,health,maintenance,architecturePolicy:policyReport,coverage:measuredReport,assignments:assignmentPlan,history:historyReport,comparison:baseline?compareIndexes(index,baseline):null});
for(const id of ["large","fanout","fanin"])$(id).onchange=()=>render();
for(const id of ["filter","flagged","sort"])$(id).oninput=()=>{page=0;renderTable();};
$("prev").onclick=()=>{page--;renderTable();};$("next").onclick=()=>{page++;renderTable();};
$("query-form").onsubmit=e=>{e.preventDefault();context=JSON.stringify(selectDevelopmentContext({index,query:$("query").value,maxChars:12000}),null,2);$("context").textContent=context;$("copy-context").disabled=false;};
$("copy-context").onclick=async()=>{try{await navigator.clipboard.writeText(context);$("status").textContent="Context copied.";}catch{$("status").textContent="Clipboard unavailable; select and copy the context manually.";}};
activate(sampleIndex());$("status").textContent="Synthetic demonstration loaded. Choose a real source above.";
