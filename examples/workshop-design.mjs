import {generateMechanicCandidates} from "../lib/mechanic-candidates.mjs";
import {evaluateStrategyTournament} from "../lib/strategy-tournament.mjs";
import {selectMechanicPortfolio} from "../lib/mechanic-portfolio.mjs";
import {resolveDamage} from "../lib/damage-resolution.mjs";
import {settleAbilities} from "../lib/ability-commitments.mjs";
import {auditFiniteRules} from "../lib/finite-rule-audit.mjs";

// Original toy duel: generated attack/recovery mechanics, explicitly bounded
// policies, train/holdout seeds. No consumer game rules or calibration claims.
export function runWorkshopDesign({seed=17,trainCount=16,holdoutCount=16}={}){
 if(!Number.isSafeInteger(seed)||![trainCount,holdoutCount].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=100))throw Error("invalid example");
 const attacks=[{id:"quick",power:3,cooldown:0,features:["steady"]},{id:"heavy",power:7,cooldown:2,features:["burst"]},{id:"pierce",power:4,cooldown:1,features:["piercing"]}];
 const guards=[{id:"light",armor:0,recovery:2,features:["mobile"]},{id:"plate",armor:2,recovery:1,features:["armored"]},{id:"shield",armor:1,recovery:3,features:["shield"]}];
 const designs=generateMechanicCandidates({slots:["attack","guard"],options:[...attacks.map(a=>({id:a.id,slot:"attack",cost:a.power,features:a.features})),...guards.map(g=>({id:g.id,slot:"guard",cost:g.armor+g.recovery,features:g.features}))]}).candidates;
 const strategies=designs.flatMap(d=>["rush","guard"].map(policy=>({id:JSON.stringify([d.id,policy]),d,policy}))),byId=new Map(strategies.map(s=>[s.id,s]));
 function play({a,b,seed}){
  let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
  const builds=[byId.get(a),byId.get(b)],parts=builds.map((s,i)=>({id:String(i),hp:20,maxHP:20,shield:0,defenses:[{type:"physical",armor:guards.find(g=>g.id===s.d.options[1]).armor,resistanceBps:0}]}));
  let targets=parts,abilities=builds.map((s,i)=>({id:String(i),charges:20,capacity:20,readyAt:0,cooldown:attacks.find(a=>a.id===s.d.options[0]).cooldown}));
  for(let turn=0;turn<40;turn++){
   const i=turn%2,j=1-i,s=builds[i],attack=attacks.find(a=>a.id===s.d.options[0]),guard=guards.find(g=>g.id===s.d.options[1]),tick=Math.floor(turn/2),own=targets[i];
   const can=abilities[i].charges>0&&abilities[i].readyAt<=tick,defend=!can||s.policy==="guard"&&own.hp<=10&&own.shield<2;
   if(defend){own.shield=Math.min(6,own.shield+guard.recovery)}
   else{const r=settleAbilities({abilities,actions:[{id:"use",ability:String(i),kind:"use",amount:1,approved:true}],tick});abilities=r.abilities;if(r.receipts[0].status!=="used")throw Error("invalid ability");const amount=attack.power+(random()<.25?2:0);targets=resolveDamage({targets,hits:[{id:"hit",target:String(j),approved:true,components:[{type:"physical",amount,pierce:attack.id==="pierce"?2:0}]}]}).targets}
   if(targets[j].hp===0)return {result:i===0?"a":"b",turns:turn+1};
   if(targets.some(t=>t.hp<0||t.hp>20||t.shield<0||t.shield>6))throw Error("duel invariant");
  }
  return {result:targets[0].hp===targets[1].hp?"draw":targets[0].hp>targets[1].hp?"a":"b",turns:40};
 }
 const trainSeeds=Array.from({length:trainCount},(_,i)=>(seed+i)>>>0),holdoutSeeds=Array.from({length:holdoutCount},(_,i)=>(seed+trainCount+i)>>>0);
 const train=evaluateStrategyTournament({strategies:strategies.map(s=>s.id),seeds:trainSeeds,play}),selected=selectMechanicPortfolio({count:6,maxPerFamily:1,diversity:.15,candidates:train.rankings.map(r=>{const s=byId.get(r.id);return {id:r.id,family:s.d.id,quality:1-Math.abs(r.score-.5),features:s.d.features.concat(s.policy),valid:r.score!==null}})}).selected;
 const holdout=evaluateStrategyTournament({strategies:strategies.map(s=>s.id),seeds:holdoutSeeds,play});
 const holdoutBy=new Map(holdout.rankings.map(r=>[r.id,r.score]));
 const audit=auditFiniteRules({initial:{charges:2,tick:0,readyAt:0},key:s=>JSON.stringify(s),commands:s=>s.tick>=3?[]:["wait",...(s.charges&&s.tick>=s.readyAt?["use"]:[])],step:(s,a)=>a==="wait"?{...s,tick:s.tick+1}:{...s,charges:s.charges-1,readyAt:s.tick+2},invariant:s=>s.charges>=0&&s.charges<=2&&s.tick<=3,terminal:s=>s.tick===3,maxDepth:10});
 return {designs:designs.length,strategies:strategies.length,trainGames:train.games.length,holdoutGames:holdout.games.length,selected:selected.map(x=>({id:x.id,trainScore:train.rankings.find(r=>r.id===x.id).score,holdoutScore:holdoutBy.get(x.id),features:byId.get(x.id).d.features})),bestTrain:train.rankings[0],bestHoldout:holdout.rankings[0],audit};
}
