import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
import {chooseAction,rankActions,planFacts} from "./decision.mjs";
import {Random,fingerprint} from "./simulation.mjs";
const atom=v=>v===null||typeof v==="boolean"||typeof v==="string"||typeof v==="number"&&Number.isFinite(v);
const keyOk=k=>typeof k==="string"&&k.length>0&&k.length<=120;
const factsOk=f=>f&&[Object.prototype,null].includes(Object.getPrototypeOf(f))&&Object.keys(f).length<=128&&Object.entries(f).every(([k,v])=>keyOk(k)&&atom(v));
const matches=(s,f)=>Object.keys(f).every(k=>Object.hasOwn(s,k)&&s[k]===f[k]);

// Each instance owns its knowledge, random stream, intention and execution receipt.
// The game adapter must supply ONLY observations available to this agent.
export class LocalAgent{
 #memory=new Map();#rng;#time=0;#plan=null;#pending=null;#serial=0;#config;
 constructor(id,{seed=1,weights={value:1},temperature=0,topK=3,maxRegret=Infinity,switchMargin=.1,halfLife=10,maxAge=60,minConfidence=.25,capacity=128}={}){
  if(!keyOk(id)||!Number.isSafeInteger(seed)||!Number.isFinite(halfLife)||halfLife<=0||!Number.isFinite(maxAge)||maxAge<0||!Number.isInteger(capacity)||capacity<1||capacity>128||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1||!Number.isFinite(switchMargin)||switchMargin<0)throw Error("invalid local agent settings");
  // Validate the decision settings even when no action is available.
  chooseAction([],weights,{temperature,topK,maxRegret});
  this.#config={id,weights:structuredClone(weights),temperature,topK,maxRegret,switchMargin,halfLife,maxAge,minConfidence,capacity};
  // A separate deterministic stream per ID; activity by another agent never consumes it.
  let h=seed>>>0;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619)>>>0;this.#rng=new Random(h);
 }
 #advance(now){if(!Number.isFinite(now)||now<this.#time)throw Error("time must be monotonic");this.#time=now;for(const [k,b] of this.#memory)if(now-b.observedAt>this.#config.maxAge)this.#memory.delete(k)}
 #confidence(b,now){return b.confidence*2**(-(now-b.observedAt)/this.#config.halfLife)}
 #record(k,value,observedAt,confidence,source,direct){
  if(this.#time-observedAt>this.#config.maxAge)return false;
  const old=this.#memory.get(k);
  // Older reports cannot erase newer knowledge, and equal-time hearsay cannot
  // replace direct perception. Do not make a relayed report look newly observed.
  if(old&&(old.observedAt>observedAt||old.observedAt===observedAt&&(old.direct&&!direct||old.direct===direct&&old.confidence>confidence)))return false;
  this.#memory.delete(k);this.#memory.set(k,{key:k,value,observedAt,confidence,source,direct});
  if(this.#memory.size>this.#config.capacity)this.#memory.delete(this.#memory.keys().next().value);
  return true;
 }
 observe(facts,now,confidence=1){
  if(!factsOk(facts)||!Number.isFinite(confidence)||confidence<0||confidence>1)throw Error("invalid observations");
  this.#advance(now);for(const [k,v] of Object.entries(facts))this.#record(k,v,now,confidence,this.#config.id,true);
 }
 report(key,now){
  this.#advance(now);const b=this.#memory.get(key);
  return b?{key:b.key,value:b.value,observedAt:b.observedAt,confidence:b.confidence,source:b.source,sender:this.#config.id}:null;
 }
 receive(report,now,trust=1){
  if(!report||!keyOk(report.key)||!atom(report.value)||!keyOk(report.source)||!keyOk(report.sender)||!Number.isFinite(report.observedAt)||report.observedAt<0||report.observedAt>now||!Number.isFinite(report.confidence)||report.confidence<0||report.confidence>1||!Number.isFinite(trust)||trust<0||trust>1)throw Error("invalid report");
  this.#advance(now);return this.#record(report.key,report.value,report.observedAt,report.confidence*trust,report.source,false);
 }
 forget(key,now){this.#advance(now);return this.#memory.delete(key)}
 view(now){
  this.#advance(now);const beliefs=[...this.#memory.values()].map(b=>({...b,confidence:this.#confidence(b,now),age:now-b.observedAt}));
  const facts=Object.fromEntries(beliefs.filter(b=>b.confidence>=this.#config.minConfidence).map(b=>[b.key,b.value]));
  return {id:this.#config.id,time:now,facts,beliefs,intention:this.#plan?.goal??null};
 }
 checkpoint(){
  return sealCheckpoint("local-agent",1,{config:{...this.#config,maxRegret:this.#config.maxRegret===Infinity?null:this.#config.maxRegret},time:this.#time,rng:this.#rng.state,serial:this.#serial,beliefs:[...this.#memory.values()],plan:this.#plan,pending:this.#pending})
 }
 static restore(packet){
  const s=openCheckpoint(packet,"local-agent",1),c=s.config;
  if(!c||!Number.isFinite(s.time)||s.time<0||!Number.isSafeInteger(s.rng)||s.rng<0||s.rng>4294967295||!Number.isSafeInteger(s.serial)||s.serial<0||!Array.isArray(s.beliefs))throw Error("invalid agent checkpoint");
  const a=new LocalAgent(c.id,{...c,maxRegret:c.maxRegret===null?Infinity:c.maxRegret});
  if(s.beliefs.length>a.#config.capacity)throw Error("agent memory capacity");
  a.#time=s.time;a.#rng.state=s.rng;a.#serial=s.serial;
  for(const b of s.beliefs){
   if(!keyOk(b.key)||a.#memory.has(b.key)||!atom(b.value)||!keyOk(b.source)||typeof b.direct!=="boolean"||b.direct&&b.source!==c.id||!Number.isFinite(b.observedAt)||b.observedAt<0||b.observedAt>s.time||s.time-b.observedAt>a.#config.maxAge||!Number.isFinite(b.confidence)||b.confidence<0||b.confidence>1)throw Error("invalid belief checkpoint");
   a.#memory.set(b.key,{...b})
  }
  const hash=h=>typeof h==="string"&&/^[a-f0-9]{64}$/.test(h),id=v=>typeof v==="string"&&v.length>0;
  if(s.plan!==null){
   if(!s.plan||!id(s.plan.goal)||!hash(s.plan.signature)||!hash(s.plan.expected)||!Array.isArray(s.plan.remaining)||s.plan.remaining.length>200000||!s.plan.remaining.every(id))throw Error("invalid saved plan");
   a.#plan={...s.plan}
  }
  if(s.pending!==null){
   if(!s.pending||!a.#plan||!a.#plan.remaining.length||s.serial<1||s.pending.token!==s.serial||!hash(s.pending.expected))throw Error("invalid action receipt");
   a.#pending={...s.pending}
  }
  return a
 }
 // policy receives only a copied local view. It returns candidate personal goals
 // and declarative actions. It must not close over privileged world state.
 decide(now,policy,{maxExpansions=1000,maxStates=5000}={}){
  if(typeof policy!=="function")throw Error("missing local policy");
  const view=this.view(now);
  if(this.#pending)return {status:"awaiting_result",token:this.#pending.token};
  const model=policy(structuredClone(view));
  if(!model||!Array.isArray(model.goals)||model.goals.length>128||!Array.isArray(model.actions)||model.actions.length>512)throw Error("invalid local planning model");
  for(const g of model.goals)if(!factsOk(g.target))throw Error("invalid goal target");
  const ranked=rankActions(model.goals,this.#config.weights);
  if(!ranked.length){this.#plan=null;return {status:"no_goal",ranked}}
  const retained=ranked.find(g=>g.id===this.#plan?.goal);
  const selected=retained&&ranked[0].score-retained.score<=this.#config.switchMargin?retained:chooseAction(model.goals,this.#config.weights,{temperature:this.#config.temperature,topK:this.#config.topK,maxRegret:this.#config.maxRegret,random:()=>this.#rng.next()}).selected;
  const goal=model.goals.find(g=>g.id===selected.id),signature=fingerprint({target:goal.target,actions:model.actions}),knowledge=fingerprint(view.facts);
  let reused=false,expanded=0;
  if(matches(view.facts,goal.target)){this.#plan=null;return {status:"goal_met",goal:goal.id,ranked}}
  if(this.#plan?.goal===goal.id&&this.#plan.signature===signature&&this.#plan.expected===knowledge&&this.#plan.remaining.length)reused=true;
  else{
   this.#plan=null;
   const p=planFacts(view.facts,goal.target,model.actions,{maxExpansions,maxStates});expanded=p.expanded;
   if(p.status!=="found")return {status:p.status,goal:goal.id,expanded,ranked};
   this.#plan={goal:goal.id,signature,expected:knowledge,remaining:p.actions.slice()};
  }
  const action=model.actions.find(a=>a.id===this.#plan.remaining[0]);
  if(!action||!matches(view.facts,action.requires)){this.#plan=null;return {status:"invalidated",goal:goal.id,expanded,ranked}}
  const token=++this.#serial;
  this.#pending={token,expected:fingerprint({...view.facts,...action.effects})};
  return {status:"proposed",token,goal:goal.id,action:action.id,plan:this.#plan.remaining.slice(),reused,expanded,ranked};
 }
 // An execution receipt does NOT assert predicted effects as knowledge. Only
 // explicitly perceived outcomes are written. Failure invalidates intention.
 acknowledge(token,success,observations,now){
  if(!this.#pending||token!==this.#pending.token||typeof success!=="boolean")return false;
  this.observe(observations,now);
  if(success){this.#plan.remaining.shift();this.#plan.expected=this.#pending.expected}
  else this.#plan=null;
  this.#pending=null;return true;
 }
 cancel(token){if(!this.#pending||this.#pending.token!==token)return false;this.#pending=null;this.#plan=null;return true}
}
