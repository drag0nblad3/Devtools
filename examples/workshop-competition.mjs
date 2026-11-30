import {searchCompetitivePolicies} from "../lib/competitive-policy-search.mjs";
import {resolveDamage} from "../lib/damage-resolution.mjs";
import {settleActionCosts} from "../lib/action-costs.mjs";
// Actual simple combat game with attack/recovery/guard policies; training
// and holdout seeds disjoint. Scores are win/draw/loss, not real game balance.
export function runWorkshopCompetition({seed=17}={}){
 const attackers=["rush","heavy","pierce"],defenders=["guard","counter","armor"];
 function evaluate({attacker,defender,seed}){
  let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
  let targets=[{id:"a",hp:20,maxHP:20,shield:0,defenses:[{type:"hit",armor:0,resistanceBps:0}]},{id:"d",hp:20,maxHP:20,shield:0,defenses:[{type:"hit",armor:defender==="armor"?2:0,resistanceBps:0}]}],actors=[{id:"a",resources:[{id:"stamina",amount:4,capacity:4}]}];
  function act(kind,amount){const r=settleActionCosts({actors,actions:[{id:"x",actor:"a",kind,approved:true,resources:[{id:"stamina",amount}]}]});actors=r.actors;return r.receipts[0].status==="committed"}
  function hit(target,amount,pierce=0){targets=resolveDamage({targets,hits:[{id:"x",target,approved:true,components:[{type:"hit",amount,pierce}]}]}).targets}
  for(let i=0;i<16;i++){act("credit",1);const cost=attacker==="heavy"?3:attacker==="pierce"?2:1;const attack=act("spend",cost);if(attack){hit("d",(attacker==="heavy"?8:attacker==="pierce"?4:3)+Number(random()<.35),attacker==="pierce"?2:0)}else act("credit",2);
   if(!targets[1].hp)return 1;
   if(defender==="guard"&&i%2===0)targets[1].shield=Math.min(5,targets[1].shield+3);else hit("a",(defender==="counter"&&attack?5:3)+Number(random()<.5));
   if(!targets[0].hp)return 0;
  }
  return targets[0].hp===targets[1].hp?.5:Number(targets[0].hp>targets[1].hp);
 }
 return searchCompetitivePolicies({attackers,defenders,initialAttacker:"rush",initialDefender:"guard",trainSeeds:Array.from({length:24},(_,i)=>(seed+7919*i)>>>0),holdoutSeeds:Array.from({length:24},(_,i)=>(seed+1000003+104729*i)>>>0),evaluate,rounds:5});
}
