import {validateModel,runModel,compareScenarios} from "./model.mjs";
import {monteCarlo,sweepRates,diagnoseRun,evaluateChecks} from "./experiments.mjs";
import {templates} from "./examples.mjs";
const $=id=>document.getElementById(id), el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const svg=(tag,attrs={},text)=>{const n=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;};
const button=(text,fn)=>{const n=el("button",text);n.type="button";n.onclick=fn;return n;};
const field=(parent,name,value,type="text")=>{const l=el("label",name),i=el("input");i.type=type;i.value=value;if(type==="number")i.step="1";l.append(i);parent.append(l);return i;};
const option=(value,text)=>{const o=el("option",text);o.value=value;return o;};
const colors=["#68c9e8","#f4aa64","#a0d58d","#c4a1ff","#f087a7","#e1cd78"];
let model=validateModel(templates[0]),selection=null,result=null,trialResult=null,sweepResult=null,undo=[],redo=[];
const runSettings=()=>({ticks:Number($("ticks").value),seed:Number($("seed").value),stochastic:$("stochastic").checked});
const percent=n=>(100*n).toFixed(1)+"%";
function attempt(fn){try{fn();}catch(e){$("status").textContent=e.message;}}
function clearResults(){result=null;trialResult=null;sweepResult=null;for(const id of ["diagnostics","trial-result","sweep-result","check-results"])$(id).replaceChildren();$("trials-export").disabled=true;$("sweep-export").disabled=true;$("results").replaceChildren();$("chart").replaceChildren();$("inspect-tick").replaceChildren();$("scenario-result").replaceChildren();$("results-export").disabled=true;}
function commit(next){const clean=validateModel(next);undo.push(model);if(undo.length>50)undo.shift();redo=[];model=clean;clearResults();render();$("status").textContent="Model updated.";}
function select(id){selection=id;renderLists();renderGraph();renderEditor();}
function unique(prefix){let i=1;const ids=new Set([...model.stocks,...model.flows].map(n=>n.id));while(ids.has(prefix+i))i++;return prefix+i;}
function renderLists(){
 for(const [id,rows] of [["stocks",model.stocks],["flows",model.flows]]){
  const list=$ (id);list.replaceChildren();
  for(const n of rows){const row=el("div");row.className="item"+(selection===n.id?" selected":"");row.append(button(n.name,()=>select(n.id)),el("small",n.id+" · "+(id==="stocks"?n.initial+"/"+n.capacity:"rate "+n.rate+" · priority "+n.priority)));list.append(row);}
 }
 for(const [id,rows] of [["scenario-flow",model.flows],["sweep-flow",model.flows],["sweep-stock",model.stocks]]){const prev=$(id).value;$(id).replaceChildren(...rows.map(f=>option(f.id,f.name)));if(rows.some(f=>f.id===prev))$(id).value=prev;}
 $("sweep").disabled=!model.flows.length||!model.stocks.length;
 $("compare").disabled=!model.flows.length;$("add-flow").disabled=!model.stocks.length;
}
function renderGraph(){
 const width=760,height=Math.max(180,Math.max(model.stocks.length,model.flows.length)*78+30),s=svg("svg",{width,height,viewBox:"0 0 "+width+" "+height,role:"img","aria-label":"Resource flow diagram"});
 const defs=svg("defs"),marker=svg("marker",{id:"arrow",markerWidth:8,markerHeight:8,refX:7,refY:3,orient:"auto"});marker.append(svg("path",{d:"M0 0 L7 3 L0 6 Z",fill:"#8cabc4"}));defs.append(marker);s.append(defs);
 const nodes=new Map();
 model.stocks.forEach((n,i)=>nodes.set(n.id,{x:20,y:20+i*78,n,stock:true}));
 model.flows.forEach((n,i)=>nodes.set(n.id,{x:480,y:20+i*78,n,stock:false}));
 const edge=(a,b,units,gate=false)=>{const p=nodes.get(a),q=nodes.get(b),x1=p.stock?p.x+230:p.x,x2=q.stock?q.x+230:q.x,y1=p.y+(p.stock?24:39),y2=q.y+(q.stock?39:24),mid=(x1+x2)/2;
  s.append(svg("path",{d:"M"+x1+" "+y1+" C"+mid+" "+y1+" "+mid+" "+y2+" "+x2+" "+y2,fill:"none",stroke:gate?"#d6bd78":"#8cabc4","stroke-width":1.5,"stroke-dasharray":gate?"5 4":"","marker-end":"url(#arrow)"}));s.append(svg("text",{x:mid,y:(y1+y2)/2-3,"font-size":11,"text-anchor":"middle"},String(units)));};
 for(const f of model.flows){for(const p of f.inputs)edge(p.stock,f.id,p.units);for(const p of f.outputs)edge(f.id,p.stock,p.units);if(f.gate)edge(f.gate.stock,f.id,f.gate.op+" "+f.gate.threshold,true);if(f.driver)edge(f.driver.stock,f.id,"+ "+f.driver.increment+"/"+f.driver.per,true);}
 for(const {x,y,n,stock} of nodes.values()){
  const g=svg("g",{tabindex:0,role:"button","aria-label":n.name});g.append(svg("rect",{x,y,width:230,height:59,rx:9,fill:stock?"#23455b":"#3d385c",stroke:selection===n.id?"#a5e9fc":"#7187a0","stroke-width":selection===n.id?3:1}),svg("text",{x:x+10,y:y+21,"font-size":14},n.name.slice(0,28)),svg("text",{x:x+10,y:y+41,"font-size":12},stock?n.initial+" / "+n.capacity:"Rate "+n.rate+" · priority "+n.priority));
  g.onclick=()=>select(n.id);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(n.id);}};s.append(g);
 }
 $("graph").replaceChildren(s);$("legend").replaceChildren(el("small","Blue: stock · Purple: flow · Dashed: gate or productivity driver · Edge label: units per execution"));
}
function renderEditor(){
 const panel=$("editor");panel.replaceChildren();const stock=model.stocks.find(x=>x.id===selection),flow=model.flows.find(x=>x.id===selection),n=stock??flow;
 if(!n){panel.append(el("p","Select a stock or flow to edit."));return;}
 const form=el("form"),name=field(form,"Name",n.name);form.append(el("small","Stable ID: "+n.id));
 let read;
 if(stock){const initial=field(form,"Initial units",stock.initial,"number"),capacity=field(form,"Capacity",stock.capacity,"number");read=()=>({...stock,name:name.value,initial:Number(initial.value),capacity:Number(capacity.value)});}
 else{
  const rate=field(form,"Executions per tick",flow.rate,"number"),priority=field(form,"Priority",flow.priority,"number"),jitter=field(form,"Random rate variation ±",flow.jitter,"number");
  function ports(title,rows){const wrapper=el("div"),items=[];wrapper.className="ports";wrapper.append(el("strong",title));
   const add=p=>{const row=el("div"),pick=el("select"),units=el("input");row.className="port";pick.replaceChildren(...model.stocks.map(s=>option(s.id,s.name)));pick.value=p.stock;units.type="number";units.min="1";units.value=p.units;const entry={pick,units,row};items.push(entry);row.append(pick,units,button("Remove",()=>{items.splice(items.indexOf(entry),1);row.remove();}));wrapper.append(row);};
   for(const p of rows)add(p);form.append(wrapper,button("Add "+title.toLowerCase()+" port",()=>add({stock:model.stocks[0].id,units:1})));return ()=>items.map(x=>({stock:x.pick.value,units:Number(x.units.value)}));
  }
  const inputs=ports("Inputs",flow.inputs),outputs=ports("Outputs",flow.outputs),gate=el("select"),op=el("select");
  gate.append(option("","No gate"),...model.stocks.map(s=>option(s.id,s.name)));gate.value=flow.gate?.stock??"";op.append(option("gte","At least"),option("lt","Below"));op.value=flow.gate?.op??"gte";form.append(el("strong","Optional opening-stock gate"),gate,op);const threshold=field(form,"Threshold",flow.gate?.threshold??0,"number");
  const driver=el("select");driver.append(option("","No driver"),...model.stocks.map(s=>option(s.id,s.name)));driver.value=flow.driver?.stock??"";form.append(el("strong","Optional stock-driven productivity"),driver);const per=field(form,"Stock units per group",flow.driver?.per??1,"number"),increment=field(form,"Extra runs per group",flow.driver?.increment??1,"number"),cap=field(form,"Rate cap",flow.driver?.cap??100,"number");
  read=()=>({...flow,driver:driver.value?{stock:driver.value,per:Number(per.value),increment:Number(increment.value),cap:Number(cap.value)}:null,name:name.value,rate:Number(rate.value),priority:Number(priority.value),jitter:Number(jitter.value),inputs:inputs(),outputs:outputs(),gate:gate.value?{stock:gate.value,op:op.value,threshold:Number(threshold.value)}:null});
 }
 const save=el("button","Apply changes");save.type="submit";form.append(save,button("Delete selection",()=>attempt(()=>{
  if(stock&&model.flows.some(f=>f.inputs.concat(f.outputs).some(p=>p.stock===stock.id)||f.gate?.stock===stock.id||f.driver?.stock===stock.id))throw Error("Remove connected ports, gates and productivity drivers before deleting this stock.");
  if(model.events.some(e=>e.target===n.id)||model.checks.some(c=>c.target===n.id))throw Error("Remove scheduled events and checks targeting this node first.");
  const next={...model,stocks:model.stocks.filter(s=>s.id!==n.id),flows:model.flows.filter(f=>f.id!==n.id)};selection=null;commit(next);
 })));
 form.onsubmit=e=>{e.preventDefault();attempt(()=>commit({...model,stocks:stock?model.stocks.map(s=>s.id===n.id?read():s):model.stocks,flows:flow?model.flows.map(f=>f.id===n.id?read():f):model.flows}));};panel.append(form);
}
function eventTargets(){const rows=$("event-kind").value==="stockDelta"?model.stocks:model.flows,prev=$("event-target").value;$("event-target").replaceChildren(...rows.map(n=>option(n.id,n.name)));if(rows.some(n=>n.id===prev))$("event-target").value=prev;$("add-event").disabled=!rows.length;}
function renderEvents(){const out=$("events");out.replaceChildren();for(const e of model.events){const row=el("div");row.className="item";row.append(el("span","Tick "+e.tick+" · "+e.kind+" · "+e.target+" · "+e.value),button("Remove",()=>attempt(()=>commit({...model,events:model.events.filter(x=>x.id!==e.id)}))));out.append(row);}if(!model.events.length)out.append(el("p","No scheduled events."));eventTargets();}
function checkTargets(){const rows=["executed","blockedTicks","gateTicks"].includes($("check-metric").value)?model.flows:model.stocks,prev=$("check-target").value;$("check-target").replaceChildren(...rows.map(n=>option(n.id,n.name)));if(rows.some(n=>n.id===prev))$("check-target").value=prev;$("add-check").disabled=!rows.length;}
function renderChecks(){const out=$("checks");out.replaceChildren();for(const c of model.checks){const row=el("div");row.className="item";row.append(el("span",c.target+" · "+c.metric+" "+c.op+" "+c.value),button("Remove",()=>attempt(()=>commit({...model,checks:model.checks.filter(x=>x.id!==c.id)}))));out.append(row);}if(!model.checks.length)out.append(el("p","No acceptance checks configured."));checkTargets();}
function render(){$("name").value=model.name;$("undo").disabled=!undo.length;$("redo").disabled=!redo.length;renderLists();renderGraph();renderEditor();renderEvents();renderChecks();}
function table(headers,rows){const t=el("table"),head=el("tr");head.append(...headers.map(h=>el("th",h)));t.append(head);for(const values of rows){const row=el("tr");row.append(...values.map(v=>el("td",String(v))));t.append(row);}return t;}
function showResults(){
 $("results").replaceChildren(table(["Flow","Requested","Executed","Blocked ticks","Gate ticks"],result.totals.map(t=>[model.flows.find(f=>f.id===t.id).name,t.requested,t.executed,t.blockedTicks,t.gateTicks])));
 const checks=evaluateChecks(model,result);$("check-results").replaceChildren(el("p",checks.rows.length?checks.passedCount+" passed · "+checks.failedCount+" failed":"No checks evaluated"),table(["Target","Metric","Condition","Actual","Result"],checks.rows.map(c=>[c.target,c.metric,c.op+" "+c.value,c.actual,c.passed?"PASS":"FAIL"])));
 const report=diagnoseRun(model,result),diagnostics=$("diagnostics");
 diagnostics.replaceChildren(table(["Stock","Min","Mean","Max","Empty ticks","Full ticks","Ledger"],result.stockStats.map(s=>[s.id,s.min,s.mean.toFixed(1),s.max,s.emptyTicks,s.fullTicks,report.balance.find(b=>b.id===s.id).balanced?"Balanced":"Mismatch"])));
 diagnostics.append(el("h3","Limiting resources"),table(["Flow","Stock","Constraint","Ticks","Missed executions"],report.bottlenecks.slice(0,50).map(b=>[b.flow,b.stock,b.reason,b.ticks,b.missedExecutions])),el("p",report.note));
 if(report.warnings.length)diagnostics.append(el("p",report.warnings.map(w=>w.id+": "+w.kind).join(" · ")));
 const width=760,height=280,max=Math.max(1,...model.stocks.map(s=>s.capacity)),s=svg("svg",{width,height,viewBox:"0 0 "+width+" "+height,role:"img","aria-label":"Stock levels over simulation ticks"});
 const left=50,bottom=235,span=width-left-20;
 for(let i=0;i<=4;i++){const y=bottom-i*50;s.append(svg("line",{x1:left,x2:width-20,y1:y,y2:y,stroke:"#39485f"}),svg("text",{x:5,y:y+4,"font-size":11},Math.round(max*i/4)));}
 for(const [i,stock] of model.stocks.entries()){const color=colors[i%colors.length],points=result.series.map(r=>(left+span*r.tick/Math.max(1,result.ticks))+","+(bottom-200*r.stocks[stock.id]/max)).join(" ");s.append(svg("polyline",{points,fill:"none",stroke:color,"stroke-width":2}));}
 s.append(svg("text",{x:left,y:260,"font-size":12},"Tick 0"),svg("text",{x:width-75,y:260,"font-size":12},"Tick "+result.ticks));$("chart").replaceChildren(s);
 const legend=el("div");legend.className="toolbar";for(const [i,stock] of model.stocks.entries()){const label=el("span",stock.name+" · final "+result.final[stock.id]);label.style.color=colors[i%colors.length];legend.append(label);}$("chart").append(legend);
 const holder=$("inspect-tick");holder.replaceChildren();const tick=field(holder,"Inspect tick",result.ticks,"number"),detail=el("div");tick.min=0;tick.max=result.ticks;holder.append(detail);
 const inspect=()=>attempt(()=>{const n=Number(tick.value);if(!Number.isSafeInteger(n)||n<0||n>result.ticks)throw Error("Invalid inspection tick");detail.replaceChildren(table(["Stock","Units"],model.stocks.map(s=>[s.name,result.series[n].stocks[s.id]])));if(n&&result.receipts[n-1].events.length)detail.append(table(["Event","Target","Before","After"],result.receipts[n-1].events.map(e=>[e.kind,e.target,e.before,e.after])));if(n)detail.append(table(["Flow","Base","Driven","Requested","Executed","Constraints"],result.receipts[n-1].flows.map(f=>[f.id,f.baseRate,f.drivenRate,f.requested,f.executed,f.enabled?f.limiting.map(x=>x.stock+" ("+x.reason+")").join(", ")||"None":"Gate closed"])));});tick.onchange=inspect;inspect();$("results-export").disabled=false;
}
function download(name,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$("template").append(...templates.map((t,i)=>option(String(i),t.name)));
$("load-template").onclick=()=>attempt(()=>{selection=null;commit(templates[Number($("template").value)]);});
$("new").onclick=()=>attempt(()=>{selection=null;commit({version:1,name:"New system",stocks:[],flows:[]});});
$("name").onchange=()=>attempt(()=>commit({...model,name:$("name").value}));
$("add-stock").onclick=()=>attempt(()=>{const id=unique("stock");selection=id;commit({...model,stocks:[...model.stocks,{id,name:"New stock",initial:0,capacity:100}]});});
$("add-flow").onclick=()=>attempt(()=>{const id=unique("flow");selection=id;commit({...model,flows:[...model.flows,{id,name:"New flow",rate:1,priority:0,inputs:[],outputs:[{stock:model.stocks[0].id,units:1}],gate:null}]});});
$("undo").onclick=()=>{if(!undo.length)return;redo.push(model);model=undo.pop();selection=null;clearResults();render();};
$("redo").onclick=()=>{if(!redo.length)return;undo.push(model);model=redo.pop();selection=null;clearResults();render();};
$("import").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{if(f.size>1000000)throw Error("Model exceeds 1 MB");const next=validateModel(JSON.parse(await f.text()));selection=null;commit(next);}catch(err){$("status").textContent=err.message;}};
$("export").onclick=()=>download("systems-model.json",model);
$("run").onclick=()=>attempt(()=>{result=runModel(model,runSettings());showResults();$("status").textContent="Simulation complete."});
$("results-export").onclick=()=>{if(result)download("systems-results.json",{model,result,checks:evaluateChecks(model,result),diagnostics:diagnoseRun(model,result)});};
$("compare").onclick=()=>attempt(()=>{const id=$("scenario-flow").value,rate=Number($("scenario-rate").value),r=compareScenarios(model,{...runSettings(),scenarios:[{name:"Alternative",overrides:{[id]:rate}}]}),alt=r.scenarios[0];$("scenario-result").replaceChildren(table(["Stock","Baseline","Alternative","Difference"],model.stocks.map(s=>[s.name,r.baseline.final[s.id],alt.final[s.id],alt.delta[s.id]])));});
$("check-metric").onchange=checkTargets;
$("add-check").onclick=()=>attempt(()=>{let i=1;while(model.checks.some(c=>c.id==="check"+i))i++;commit({...model,checks:[...model.checks,{id:"check"+i,target:$("check-target").value,metric:$("check-metric").value,op:$("check-op").value,value:Number($("check-value").value)}]});});
$("event-kind").onchange=eventTargets;
$("add-event").onclick=()=>attempt(()=>{let i=1;while(model.events.some(e=>e.id==="event"+i))i++;commit({...model,events:[...model.events,{id:"event"+i,tick:Number($("event-tick").value),kind:$("event-kind").value,target:$("event-target").value,value:Number($("event-value").value)}]});});
for(const id of ["ticks","seed","stochastic"])$(id).onchange=clearResults;
$("monte-carlo").onclick=()=>attempt(()=>{
 trialResult=monteCarlo(model,{...runSettings(),runs:Number($("trials").value)});
 $("trial-result").replaceChildren(el("p",trialResult.runs+" trials · starting seed "+trialResult.seed),table(["Stock","P10 final","Median","P90 final","Ever empty","Ever full"],trialResult.stocks.map(s=>[s.id,s.final.p10.toFixed(1),s.final.median.toFixed(1),s.final.p90.toFixed(1),percent(s.emptyRunFraction),percent(s.fullRunFraction)])),table(["Flow","Median executed","Ever blocked"],trialResult.flows.map(f=>[f.id,f.executed.median.toFixed(1),percent(f.blockedRunFraction)])));
 if(trialResult.checks.length)$("trial-result").append(el("h3","Acceptance checks across trials"),el("p","All checks passed in "+percent(trialResult.allChecksPassFraction)+" of trials"),table(["Check","Target","Metric","Condition","Pass fraction"],trialResult.checks.map(c=>[c.id,c.target,c.metric,c.op+" "+c.value,percent(c.passFraction)])));
 $("trials-export").disabled=false;$("status").textContent="Repeated trials complete.";
});
$("trials-export").onclick=()=>{if(trialResult)download("systems-trials.json",{model,result:trialResult});};
$("sweep").onclick=()=>attempt(()=>{
 const start=Number($("sweep-start").value),end=Number($("sweep-end").value),step=Number($("sweep-step").value);
 if(![start,end,step].every(Number.isSafeInteger)||start<0||end<start||end>1000000000||step<1||Math.floor((end-start)/step)+1>64)throw Error("Sweep requires 1–64 integer rates");
 const values=[];for(let n=start;n<=end;n+=step)values.push(n);
 sweepResult=sweepRates(model,{...runSettings(),flow:$("sweep-flow").value,stock:$("sweep-stock").value,values});
 $("sweep-result").replaceChildren(table(["Rate","Final stock","Min","Mean","Empty ticks","Executed","Blocked ticks","Checks"],sweepResult.rows.map(r=>[r.rate,r.final,r.min,r.mean.toFixed(1),r.emptyTicks,r.executed,r.blockedTicks,r.checksPassed===null?"—":r.checksPassed?"PASS":"FAIL"])));
 $("sweep-export").disabled=false;$("status").textContent="Parameter sweep complete.";
});
$("sweep-export").onclick=()=>{if(sweepResult)download("systems-sweep.json",{model,result:sweepResult});};
render();$("status").textContent="Example model loaded. Edit nodes or run simulation.";
