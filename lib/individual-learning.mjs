import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
import {Random} from "./simulation.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
// Bounded contextual bandit: each learner owns estimates and an independent random stream.
export class IndividualLearning {
 #entries=new Map(); #rng; #pending=null; #serial=0;
 constructor(id,{seed=1,capacity=256,alpha=.2,exploration=.1,prior=.5}={}){
  if(!label(id)||!Number.isSafeInteger(seed)||!Number.isSafeInteger(capacity)||capacity<1||capacity>100000||!unit(alpha)||alpha===0||!unit(exploration)||!unit(prior))throw Error("invalid learner");
  this.capacity=capacity;this.alpha=alpha;this.exploration=exploration;this.prior=prior;
  let h=seed>>>0;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619)>>>0;this.#rng=new Random(h);
 }
 #key(context,action){return JSON.stringify([context,action])}
 choose(context,actions){
  if(!label(context)||!Array.isArray(actions)||actions.length>1024)throw Error("invalid decision");
  if(this.#pending)return {status:"awaiting_reward",token:this.#pending.token};
  const seen=new Set(),ranked=[];
  for(const a of actions){if(!label(a.id)||seen.has(a.id)||typeof a.legal!=="boolean")throw Error("invalid action");seen.add(a.id);if(!a.legal)continue;
   const e=this.#entries.get(this.#key(context,a.id));ranked.push({id:a.id,value:e?.value??this.prior,count:e?.count??0})}
  if(!ranked.length)return {status:"no_legal_action",ranked};
  ranked.sort((a,b)=>b.value-a.value||(a.id<b.id?-1:1));
  const explore=this.exploration>0&&this.#rng.next()<this.exploration;
  const selected=explore?ranked[this.#rng.int(ranked.length)]:ranked[0];
  const token=++this.#serial;this.#pending={token,context,action:selected.id};
  return {status:"selected",token,action:selected.id,explored:explore,ranked}
 }
 reward(token,value){
  if(!this.#pending||this.#pending.token!==token)return false;
  if(!unit(value))throw Error("reward must be in [0,1]");
  const {context,action}=this.#pending,k=this.#key(context,action),e=this.#entries.get(k);
  this.#entries.delete(k);this.#entries.set(k,{context,action,value:(e?.value??this.prior)+this.alpha*(value-(e?.value??this.prior)),count:(e?.count??0)+1});
  if(this.#entries.size>this.capacity)this.#entries.delete(this.#entries.keys().next().value);
  this.#pending=null;return true
 }
 cancel(token){if(!this.#pending||this.#pending.token!==token)return false;this.#pending=null;return true}
 estimates(){return [...this.#entries.values()].map(e=>({...e}))}
 checkpoint(){return sealCheckpoint("individual-learning",1,{capacity:this.capacity,alpha:this.alpha,exploration:this.exploration,prior:this.prior,rng:this.#rng.state,serial:this.#serial,pending:this.#pending,entries:this.estimates()})}
 static restore(packet){
  const s=openCheckpoint(packet,"individual-learning",1),l=new IndividualLearning("restored",s);
  if(!Number.isSafeInteger(s.rng)||s.rng<0||s.rng>4294967295||!Number.isSafeInteger(s.serial)||s.serial<0||!Array.isArray(s.entries)||s.entries.length>l.capacity)throw Error("invalid learner checkpoint");
  l.#rng.state=s.rng;l.#serial=s.serial;
  for(const e of s.entries){
   if(!label(e.context)||!label(e.action)||!unit(e.value)||!Number.isSafeInteger(e.count)||e.count<1||l.#entries.has(l.#key(e.context,e.action)))throw Error("invalid learned entry");
   l.#entries.set(l.#key(e.context,e.action),{...e})
  }
  if(s.pending!==null){
   if(!s.pending||!label(s.pending.context)||!label(s.pending.action)||s.pending.token!==s.serial||s.serial<1)throw Error("invalid pending receipt");
   l.#pending={...s.pending}
  }
  return l
 }
}
