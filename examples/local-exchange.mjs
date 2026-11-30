import {AgentClock} from "../lib/agent-clock.mjs";
import {ResourceLeases} from "../lib/resource-leases.mjs";
import {ResourceLedger} from "../lib/resource-ledger.mjs";
import {IndividualLearning} from "../lib/individual-learning.mjs";
import {EventTrace} from "../lib/event-trace.mjs";
import {Random,fingerprint} from "../lib/simulation.mjs";
// Synthetic autonomous resource-access workload. No central assignment or game rules.
export function localExchange(seed=73,{count=1000,ticks=80,stations=80}={}){
 if(![count,ticks,stations].every(n=>Number.isSafeInteger(n)&&n>0)||count>10000||ticks>10000||stations>10000||count*ticks>1000000)throw Error("invalid exchange workload");
 const clock=new AgentClock(count),leases=new ResourceLeases({capacity:count}),ledger=new ResourceLedger({capacity:count+stations}),trace=new EventTrace({capacity:128}),rng=new Random(seed);
 const agents=[],stats={decisions:0,granted:0,conflicts:0,transfers:0,expired:0,peak:0,late:0};
 // Each station starts with enough material for this bounded synthetic trial.
 const initial=stations*ticks*count;
 for(let s=0;s<stations;s++)ledger.define("station-"+s,"material",{balance:ticks*count});
 for(let i=0;i<count;i++){
  const id="agent-"+i,home=rng.int(stations),local=[...new Set([home,(home+1)%stations])].map(x=>"station-"+x);
  const learner=new IndividualLearning(id,{seed,capacity:4,exploration:.25});
  ledger.define(id,"material");
  const a={id,local,learner};agents.push(a);
  clock.add(id,{due:i%4,interval:4,step:({now,lateBy})=>{
   stats.decisions++;stats.late=Math.max(stats.late,lateBy);
   // Only candidate stations known to this individual are offered. No registry inspection.
   const q=learner.choose("nearby",local.map(id=>({id,legal:true})));
   if(q.status!=="selected")throw Error("unexpected learner state");
   const claim=leases.claim(id,[q.action],2);
   if(claim.status==="conflict"){stats.conflicts++;learner.reward(q.token,0);return}
   if(claim.status!=="granted")throw Error("unexpected claim result "+claim.status);
   stats.granted++;
   const parent=trace.record({time:now,kind:"claim",actor:id,payload:{station:q.action,token:claim.lease.token}});
   const moved=ledger.transfer(q.action,id,"material",1);
   if(moved.status!=="committed")throw Error("resource transfer failed");
   stats.transfers++;learner.reward(q.token,1);
   trace.record({time:now,kind:"transfer",actor:id,parent,payload:{amount:1}});
   // Hold until expiry to model occupation; no assignment or guaranteed success.
  }});
 }
 for(let t=0;t<ticks;t++){
  let expiry;
  do{expiry=leases.advance(t,32);stats.expired+=expiry.expired.length}while(expiry.status==="pending");
  const run=clock.run(t,{budget:Math.ceil(count/4)});
  if(run.dueRemaining||run.records.some(r=>r.status==="failed"))throw Error("scheduler backlog or callback failure");
  stats.peak=Math.max(stats.peak,run.records.length);
 }
 const balances=ledger.snapshot(),total=balances.reduce((s,a)=>s+a.balance,0),received=agents.map(a=>ledger.get(a.id,"material").balance);
 if(total!==initial||received.reduce((s,v)=>s+v,0)!==stats.transfers||stats.granted!==stats.transfers||stats.decisions!==stats.granted+stats.conflicts||stats.granted!==stats.expired+leases.size)throw Error("conservation or receipt invariant");
 const hash=fingerprint({stats,balances,learners:agents.map(a=>a.learner.checkpoint()),leases:leases.checkpoint()});
 return {seed,count,ticks,stations,stats,total,initial,served:received.filter(n=>n>0).length,trace:trace.summary(),hash};
}
