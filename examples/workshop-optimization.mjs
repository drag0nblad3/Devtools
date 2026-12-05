import {searchDiscreteStrategies} from "../lib/discrete-strategy-search.mjs";
import {runScenarioMatrix} from "../lib/scenario-test-matrix.mjs";
import {settleActionCosts} from "../lib/action-costs.mjs";
import {resolveDamage} from "../lib/damage-resolution.mjs";
import {reduceCounterexample} from "../lib/counterexample-reduction.mjs";

// Original toy combat, with actual finite stamina, incoming damage and
// varying opponent pressure. Optimize policy, not hidden state or rules.
export function optimizeWorkshopPolicy({seed=17}={}){
 if(!Number.isSafeInteger(seed))throw Error("invalid seed");
 const parameters=[{id:"guardAt",values:[4,8,12,16]},{id:"attackCost",values:[1,2,3]},{id:"reserve",values:[0,1,2]}];
 function trial(policy,s,opponent="balanced"){
  let rng=s>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
  let targets=[{id:"hero",hp:24,maxHP:24,shield:0,defenses:[{type:"hit",armor:1,resistanceBps:0}]},{id:"enemy",hp:22,maxHP:22,shield:0,defenses:[{type:"hit",armor:opponent==="armored"?2:0,resistanceBps:0}]}],actors=[{id:"hero",resources:[{id:"stamina",amount:5,capacity:5}]}];
  const trace=[];
  function action(kind,amount){const r=settleActionCosts({actors,actions:[{id:"action",actor:"hero",kind,approved:true,resources:[{id:"stamina",amount}]}]});actors=r.actors;return r.receipts[0].status==="committed"}
  function hit(target,amount){targets=resolveDamage({targets,hits:[{id:"hit",target,approved:true,components:[{type:"hit",amount}]}]}).targets}
  for(let turn=0;turn<20;turn++){
   action("credit",1);const h=targets[0],e=targets[1],energy=actors[0].resources[0].amount;
   if(h.hp<=policy.guardAt&&h.shield<3&&energy>=1){action("spend",1);h.shield=Math.min(6,h.shield+3);trace.push("guard")}
   else if(energy>=policy.attackCost+policy.reserve&&action("spend",policy.attackCost)){hit("enemy",2+2*policy.attackCost+Number(random()<.3));trace.push("attack")}
   else{action("credit",1);trace.push("rest")}
   if(targets[1].hp===0)return {score:1,trace,turns:turn+1};
   hit("hero",(opponent==="aggressive"?5:3)+Math.floor(random()*3));
   if(targets[0].hp===0)return {score:0,trace,turns:turn+1};
   if(targets.some(t=>t.hp<0||t.hp>t.maxHP||t.shield<0)||actors[0].resources[0].amount<0)throw Error("combat invariant");
  }
  return {score:.5,trace,turns:20};
 }
 const trainSeeds=Array.from({length:48},(_,i)=>(seed+7919*i)>>>0),holdoutSeeds=Array.from({length:48},(_,i)=>(seed+1000003+104729*i)>>>0);
 const opponents=["balanced","aggressive","armored"];
 const evaluate=(p,s)=>opponents.reduce((sum,op)=>sum+trial(p,s,op).score,0)/opponents.length;
 const search=searchDiscreteStrategies({parameters,trainSeeds,holdoutSeeds,evaluate,seed,population:20,generations:12,elite:4,maxTrials:10000});
 const chosen=search.ranked[0].parameters,baseline={guardAt:8,attackCost:1,reserve:0};
 const cases=runScenarioMatrix({dimensions:[{id:"opponent",values:opponents},{id:"policy",values:["chosen","baseline"]}],seeds:holdoutSeeds,run:({config,seed})=>{const r=trial(config.policy==="chosen"?chosen:baseline,seed,config.opponent);return {ok:r.score===1,reason:r.score===0?"defeat":"draw"}}});
 const results=opponents.map(op=>({opponent:op,chosen:holdoutSeeds.reduce((s,k)=>s+trial(chosen,k,op).score,0)/holdoutSeeds.length,baseline:holdoutSeeds.reduce((s,k)=>s+trial(baseline,k,op).score,0)/holdoutSeeds.length}));
 const reducer=reduceCounterexample({script:["open","noise","spend","wait","spend","close"],fails:script=>{let stamina=1;for(const a of script)if(a==="spend"&&--stamina<0)return true;return false}});
 return {search,baseline,results,matrix:{cases:cases.cases,defeatsOrDraws:cases.failed},reducer};
}
