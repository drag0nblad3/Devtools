import {AgentClock} from "../lib/agent-clock.mjs";
import {WorkBudget} from "../lib/work-budget.mjs";
import {Needs} from "../lib/needs.mjs";
import {fingerprint} from "../lib/simulation.mjs";
// Synthetic population/cadence load; deliberately no game-specific rules.
export function scaleScheduler({count=1000,ticks=100,cadence=10}={}){
 if(![count,ticks,cadence].every(n=>Number.isSafeInteger(n)&&n>0)||count>10000||ticks>10000||cadence>1000)throw Error("invalid fixture");
 const clock=new AgentClock(count),agents=[],work=new WorkBudget({quantum:4,capacity:count}),cap=Math.ceil(count/cadence);
 let activations=0,peak=0,workUnits=0,workCalls=0,late=0;
 for(let i=0;i<count;i++){
  const need=new Needs([{id:"energy",value:1,rate:-.001,low:.2,high:.8}]),id=String(i),a={id,need,decisions:0,work:0};agents.push(a);
  clock.add(id,{due:i%cadence,interval:cadence,step:({now,lateBy})=>{need.advance(now);a.decisions++;late=Math.max(late,lateBy);activations++}});
  work.add(id,n=>{a.work+=n;return {used:n,done:false}},{weight:1});
 }
 for(let t=0;t<ticks;t++){
  const r=clock.run(t,{budget:cap});
  if(r.dueRemaining||r.records.some(x=>x.status==="failed"))throw Error("clock backlog");
  peak=Math.max(peak,r.records.length);
  const slice=work.run(cap*4);if(slice.failed.length)throw Error("work failure");
  workUnits+=slice.used;workCalls+=slice.calls
 }
 return {count,ticks,cadence,activations,peak,late,workUnits,workCalls,naiveChecks:count*ticks,minDecisions:Math.min(...agents.map(a=>a.decisions)),maxDecisions:Math.max(...agents.map(a=>a.decisions)),minWork:Math.min(...agents.map(a=>a.work)),maxWork:Math.max(...agents.map(a=>a.work)),hash:fingerprint(agents.map(a=>({id:a.id,decisions:a.decisions,work:a.work,needs:a.need.view()})))}
}
