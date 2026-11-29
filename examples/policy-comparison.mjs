import {chooseAction} from "../lib/decision.mjs";
import {comparePolicies} from "../lib/policy-compare.mjs";
import {Random} from "../lib/simulation.mjs";
// Artificial decision fixture, not a claim about real game balance.
const policy=(temperature)=>({
 create:(_rng,seed)=>({seed,t:0,score:0,counts:[0,0,0]}),
 done:s=>s.t>=24,
 step:(s,environment)=>{
  const opportunities=Array.from({length:3},(_,i)=>({id:String(i),legal:true,features:{reward:environment.int(101)/100}}));
  // Separate per-decision policy RNG so environmental draws stay paired.
  const rng=new Random((s.seed*65537+s.t*997)>>>0);
  const decision=chooseAction(opportunities,{reward:1},{temperature,topK:3,maxRegret:.2,random:()=>rng.next()});
  const i=Number(decision.selected.id),counts=s.counts.slice();counts[i]++;
  return {...s,t:s.t+1,score:s.score+opportunities[i].features.reward,counts};
 },
 metrics:s=>({score:s.score,distinct:s.counts.filter(x=>x>0).length}),
 invariant:s=>s.counts.reduce((a,b)=>a+b,0)===s.t
});
const seeds=Array.from({length:256},(_,i)=>i+1),r=comparePolicies(policy(0),policy(.1),seeds,["score","distinct"]);
if(r.pairedComplete!==256||r.comparisons.score.p95Delta>1e-8||r.comparisons.score.p05Delta< -4.8-1e-8)throw Error("policy comparison fixture failed");
console.log(JSON.stringify(r));
