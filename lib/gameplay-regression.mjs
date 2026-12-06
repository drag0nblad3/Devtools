import {ActionSession} from "./action-session.mjs";
import {Random,fingerprint} from "./simulation.mjs";
const uint=n=>Number.isSafeInteger(n)&&n>=0;
const copy=v=>{fingerprint(v);return structuredClone(v)};
const message=e=>String(e?.message??e).slice(0,500);
// Consumer defines permitted command choices and authoritative invariants.
// A separate selection RNG cannot advance the game's stochastic stream.
export function runGameplay(adapter,scenario,{seed=1,maxSteps=1000,restoreEvery=0,script=null,choose=null}={}){
 if(!scenario||typeof scenario.create!=="function"||typeof scenario.done!=="function"||script===null&&typeof scenario.commands!=="function"||choose!==null&&(typeof choose!=="function"||typeof scenario.observe!=="function")||!uint(maxSteps)||maxSteps<1||maxSteps>100000||!uint(restoreEvery)||script!==null&&(!Array.isArray(script)||script.length>maxSteps))throw Error("invalid gameplay scenario");
 const selector=new Random(seed^0x9e3779b9),trace=[];let session,phase="create",step=0,command=null,restores=0,initialHash=null;
 try{
  session=new ActionSession(adapter,scenario.create(seed),{seed,undoLimit:0});
  const capture=()=>fingerprint(session.checkpoint());
  initialHash=capture();
  for(;step<maxSteps;step++){
   phase="done";command=null;
   if(scenario.done(session.view())===true)return {status:"complete",seed,steps:step,initialHash,hash:capture(),restores,trace};
   if(script!==null&&step>=script.length)return {status:"script_end",seed,steps:step,initialHash,hash:capture(),restores,trace};
   phase="select";
   if(script!==null)command=copy(script[step]);
   else{
    const options=scenario.commands(session.view());
    if(!Array.isArray(options)||!options.length||options.length>10000)throw Error("no legal command candidates or too many");
    // Policy sees only the consumer's authorized observation and candidate commands.
    const index=choose===null?selector.int(options.length):choose({observation:copy(scenario.observe(session.view())),options:copy(options),step,random:max=>selector.int(max)});
    if(!uint(index)||index>=options.length)throw Error("policy returned invalid command index");
    command=copy(options[index]);
   }
   phase="preview";const before=capture(),preview=session.preview(command);
   if(capture()!==before)throw Error("preview mutated published state");
   phase="commit";const receipt=session.commit(command,{preview});
   if(!preview.validation.legal){
    if(receipt.status!=="illegal"||capture()!==before)throw Error("illegal action mutated state");
    if(script===null)throw Error("legal command generator returned illegal action");
   }else if(receipt.status!=="committed")throw Error("legal action did not commit");
   const after=capture();
   const row={step:step+1,command:copy(command),status:receipt.status,hash:after,randomCalls:receipt.randomCalls??0,eventHash:fingerprint(receipt.events??[])};
   trace.push(row);
   phase="progress";if(typeof scenario.progress==="function")row.progress=fingerprint(scenario.progress(session.view()));
   if(restoreEvery&&(step+1)%restoreEvery===0){
    phase="restore";
    const packet=JSON.parse(JSON.stringify(session.checkpoint()));
    const restored=new ActionSession(adapter,null,{checkpoint:packet,undoLimit:0});
    if(fingerprint(restored.checkpoint())!==after)throw Error("save/load changed state");
    session=restored;restores++;
   }
  }
  phase="done";return {status:scenario.done(session.view())===true?"complete":"limit",seed,steps:step,initialHash,hash:capture(),restores,trace};
 }catch(e){return {status:"failed",seed,steps:step,phase,command,error:message(e),initialHash,trace,restores}}
}
export function reproduceGameplay(adapter,scenario,report,{restoreEvery=0,maxSteps=1000,choose=null}={}){
 // Re-run the same selection seed rather than skipping generator behavior.
 const result=runGameplay(adapter,scenario,{seed:report.seed,restoreEvery,maxSteps,choose});
 const a=report.trace,b=result.trace;
 let first=null;
 for(let i=0;i<Math.max(a.length,b.length);i++)if(!a[i]||!b[i]||fingerprint(a[i])!==fingerprint(b[i])){first=i+1;break}
 const same=first===null&&report.initialHash===result.initialHash&&report.restores===result.restores&&report.status===result.status&&report.steps===result.steps&&report.hash===result.hash&&report.phase===result.phase&&report.error===result.error&&fingerprint(report.command??null)===fingerprint(result.command??null);
 return {ok:same,firstDivergenceStep:first??(same?null:Math.min(report.steps,result.steps)+1),result}
}
