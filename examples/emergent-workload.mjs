import {AgentClock} from "../lib/agent-clock.mjs";
import {LocalSignals} from "../lib/local-signals.mjs";
import {ScalarField} from "../lib/scalar-field.mjs";
import {LocalAgent} from "../lib/local-agent.mjs";
import {Random,fingerprint} from "../lib/simulation.mjs";
// Generic local stimulus / exploration fixture, not a biological model.
export function workload(seed=19,{count=300,ticks=120}={}){
 const rng=new Random(seed),clock=new AgentClock(count),signals=new LocalSignals({cellSize:4,capacity:count}),field=new ScalarField(32,32);
 const entities=[],counts={decisions:0,moves:0,deposits:0,reports:0,maxPerTick:0,maxLate:0,maxBacklogTicks:0};let backlogTicks=0;
 for(let i=0;i<count;i++){
  const id="agent-"+i,agent=new LocalAgent(id,{seed}),p={id,x:rng.int(32),y:rng.int(32),agent};entities.push(p);
  signals.put(id,p.x,p.y,e=>{agent.observe({heard:true},e.now);counts.reports++});
  clock.add(id,{due:i%10,interval:10,step:({now})=>{
   // World adapter supplies only a local measurement. Individual policy sees only private facts.
   const [gx,gy]=field.gradient(p.x,p.y);
   agent.observe({gradientX:Math.sign(gx),gradientY:Math.sign(gy),atSignal:field.get(p.x,p.y)>.03},now);
   const q=agent.decide(now,v=>({goals:[{id:"respond",legal:true,features:{value:1},target:{acted:true}}],actions:[
    {id:v.facts.heard||v.facts.atSignal?"deposit":"explore",requires:{acted:false},effects:{acted:true},cost:1}
   ]}),{maxExpansions:8,maxStates:16});
   counts.decisions++;
   if(q.status==="proposed"){
    if(q.action==="deposit"){field.add(p.x,p.y,0,.1);counts.deposits++}
    else{p.x=(p.x+(i%2?1:31))%32;p.y=(p.y+(i%3?1:31))%32;counts.moves++;
     signals.put(id,p.x,p.y,e=>{agent.observe({heard:true},e.now);counts.reports++})}
    agent.acknowledge(q.token,true,{acted:true},now);
   }
   agent.observe({acted:false},now);return {delay:10};
  }});
  agent.observe({acted:false},0);
 }
 for(let t=0;t<ticks;t++){
  if(t%12===0){field.add(16,16,0,1);signals.emit({x:16,y:16,range:5,now:t,payload:"stimulus"})}
  const r=clock.run(t,{budget:40});
  if(r.records.some(v=>v.status==="failed"))throw Error(JSON.stringify(r.records.filter(v=>v.status==="failed")));
  counts.maxPerTick=Math.max(counts.maxPerTick,r.records.length);
  for(const v of r.records)counts.maxLate=Math.max(counts.maxLate,v.lateBy);
  backlogTicks=r.dueRemaining?backlogTicks+1:0;counts.maxBacklogTicks=Math.max(counts.maxBacklogTicks,backlogTicks);
  field.step({decay:.01});
 }
 return {counts,mass:field.mass(),hash:fingerprint({counts,field:[...field.snapshot()],positions:entities.map(({id,x,y})=>({id,x,y}))})}
}
if(import.meta.url===new URL(process.argv[1],"file:").href){
 const a=workload(),b=workload();if(a.hash!==b.hash||a.counts.maxPerTick>40||a.counts.moves===0||a.counts.deposits===0)throw Error("workload regression");
 console.log(JSON.stringify(a));
}
