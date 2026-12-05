import {coevolvePolicies} from "../lib/coevolving-policies.mjs";
import {settleActionCosts} from "../lib/action-costs.mjs";
import {resolveDamage} from "../lib/damage-resolution.mjs";

// Both sides choose stamina expenditure, guard threshold and reserves
// using only currently visible combat state. No policy-specific rule changes.
export function runEvolvingCombat({seed=17}={}){
 const pool={parameters:[{id:"power",values:[1,2,3]},{id:"guardAt",values:[0,6,12]},{id:"reserve",values:[0,1]}],initial:[0,0,0]};
 function play({attacker,defender,seed}){
  let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
  const policies=[attacker,defender];let targets=["a","d"].map(id=>({id,hp:24,maxHP:24,shield:0,defenses:[{type:"hit",armor:1,resistanceBps:0}]})),actors=targets.map(t=>({id:t.id,resources:[{id:"stamina",amount:4,capacity:5}]}));
  function cost(i,kind,amount){const r=settleActionCosts({actors,actions:[{id:"cost",actor:actors[i].id,kind,approved:true,resources:[{id:"stamina",amount}]}]});actors=r.actors;return r.receipts[0].status==="committed"}
  for(let turn=0;turn<40;turn++){const i=turn%2,j=1-i,p=policies[i];cost(i,"credit",1);const own=targets[i],energy=actors[i].resources[0].amount;
   if(own.hp<=p.guardAt&&own.shield<3&&energy>=1){cost(i,"spend",1);own.shield=Math.min(6,own.shield+3)}
   else if(energy>=p.power+p.reserve&&cost(i,"spend",p.power)){targets=resolveDamage({targets,hits:[{id:"hit",target:targets[j].id,approved:true,components:[{type:"hit",amount:2+2*p.power+Number(random()<.3)}]}]}).targets}
   else cost(i,"credit",2);
   if(targets[j].hp===0)return i===0?1:0;
   if(targets.some(t=>t.hp<0||t.hp>24||t.shield<0||t.shield>6)||actors.some(a=>a.resources[0].amount<0))throw Error("combat invariant");
  }
  return targets[0].hp===targets[1].hp?.5:Number(targets[0].hp>targets[1].hp);
 }
 // Symmetric seat evaluation removes first-player advantage from the score.
 const evaluate=({attacker,defender,seed})=>(play({attacker,defender,seed})+1-play({attacker:defender,defender:attacker,seed}))/2;
 const trainSeeds=Array.from({length:16},(_,i)=>(seed+7919*i)>>>0),holdoutSeeds=Array.from({length:24},(_,i)=>(seed+1000003+104729*i)>>>0);
 const search=coevolvePolicies({attacker:pool,defender:pool,trainSeeds,holdoutSeeds,evaluate,seed,rounds:8,proposals:12,maxTrials:100000});
 const initial={power:1,guardAt:0,reserve:0},measure=(a,d)=>holdoutSeeds.reduce((s,seed)=>s+evaluate({attacker:a,defender:d,seed}),0)/holdoutSeeds.length;
 return {search,holdout:{attackerVsInitial:measure(search.attacker.parameters,initial),defenderVsInitial:measure(search.defender.parameters,initial),initialVsInitial:measure(initial,initial)},searchCombatGames:search.trials*2};
}
