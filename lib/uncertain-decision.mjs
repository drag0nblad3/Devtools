// Finite subjective hypotheses and outcome distributions. No automatic access to world truth.
import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
export class HypothesisBelief{
 #weights=new Map();#revision=0;
 constructor(hypotheses){
  if(!Array.isArray(hypotheses)||!hypotheses.length||hypotheses.length>4096)throw Error("invalid hypotheses");
  let total=0;
  for(const h of hypotheses){
   if(!h||!label(h.id)||this.#weights.has(h.id)||!unit(h.weight))throw Error("invalid hypothesis");
   this.#weights.set(h.id,h.weight);total+=h.weight
  }
  if(total<=0)throw Error("zero prior");
  for(const [id,w] of this.#weights)this.#weights.set(id,w/total)
 }
 get revision(){return this.#revision}
 view(){return [...this.#weights].map(([id,probability])=>({id,probability}))}
 observe(likelihoods,{reliability=1}={}){
  if(!Array.isArray(likelihoods)||likelihoods.length!==this.#weights.size||!unit(reliability))throw Error("invalid evidence");
  const seen=new Set(),logs=[];let max=-Infinity;
  for(const e of likelihoods){
   if(!e||!this.#weights.has(e.id)||seen.has(e.id)||!unit(e.likelihood))throw Error("invalid likelihood");
   seen.add(e.id);
   // Reliability zero gives uninformative evidence. Intermediate values soften evidence.
   const l=(1-reliability)+reliability*e.likelihood,prior=this.#weights.get(e.id);
   const log=Math.log(prior)+Math.log(l);logs.push([e.id,log]);max=Math.max(max,log)
  }
  if(max===-Infinity)return {status:"impossible_evidence",revision:this.#revision};
  const weights=new Map(logs.map(([id,log])=>[id,Math.exp(log-max)])),total=[...weights.values()].reduce((s,v)=>s+v,0);
  for(const id of this.#weights.keys())this.#weights.set(id,weights.get(id)/total);
  this.#revision++;
  return {status:"updated",revision:this.#revision}
 }
 // Explicit forgetting toward a caller-specified prior permits recovery of ruled-out possibilities.
 forget(prior,amount){
  if(!unit(amount))throw Error("invalid forgetting");
  const base=new HypothesisBelief(prior);
  if(base.#weights.size!==this.#weights.size||[...base.#weights.keys()].some(id=>!this.#weights.has(id)))throw Error("prior mismatch");
  if(amount===0)return this.#revision;
  for(const [id,w] of this.#weights)this.#weights.set(id,w*(1-amount)+base.#weights.get(id)*amount);
  return ++this.#revision
 }
 checkpoint(){return sealCheckpoint("hypothesis-belief",1,{revision:this.#revision,weights:this.view().map(({id,probability})=>({id,weight:probability}))})}
 static restore(packet){
  const s=openCheckpoint(packet,"hypothesis-belief",1),b=new HypothesisBelief(s.weights);
  if(!Number.isSafeInteger(s.revision)||s.revision<0||Math.abs(s.weights.reduce((a,x)=>a+x.weight,0)-1)>1e-12)throw Error("invalid belief checkpoint");
  b.#weights=new Map(s.weights.map(x=>[x.id,x.weight]));b.#revision=s.revision;return b
 }
}
// Outcomes are utility values, with explicitly normalized subjective probabilities.
export function rankUncertainActions(actions,{risk=0,tail=.2,minimumUtility=null}={}){
 if(!Array.isArray(actions)||actions.length>10000||!unit(risk)||!unit(tail)||tail===0||minimumUtility!==null&&!Number.isFinite(minimumUtility))throw Error("invalid uncertain decision");
 const seen=new Set(),ranked=[];
 for(const a of actions){
  if(!a||!label(a.id)||seen.has(a.id)||typeof a.legal!=="boolean")throw Error("invalid action");seen.add(a.id);if(!a.legal)continue;
  if(!Array.isArray(a.outcomes)||!a.outcomes.length||a.outcomes.length>4096)throw Error("invalid outcome model");
  let total=0,mean=0,worst=Infinity;
  for(const o of a.outcomes){
   if(!o||!unit(o.probability)||!Number.isFinite(o.utility)||Math.abs(o.utility)>1e12)throw Error("invalid outcome");
   total+=o.probability;mean+=o.probability*o.utility;if(o.probability>0)worst=Math.min(worst,o.utility)
  }
  if(Math.abs(total-1)>1e-9)throw Error("outcome probabilities must sum to one");
  if(minimumUtility!==null&&worst<minimumUtility)continue;
  let remaining=tail,lower=0;
  for(const o of a.outcomes.slice().sort((x,y)=>x.utility-y.utility)){
   const take=Math.min(remaining,o.probability/total);lower+=take*o.utility;remaining-=take;if(remaining<=0)break
  }
  const downside=lower/tail,expected=mean/total,score=(1-risk)*expected+risk*downside;
  ranked.push({id:a.id,score,expected,downside,worst})
 }
 return ranked.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:1))
}
