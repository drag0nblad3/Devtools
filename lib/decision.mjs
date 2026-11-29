import {Heap} from "./pathfinding.mjs";
import {fingerprint} from "./simulation.mjs";

// Utility features are normalized [0,1]. Hard legality is never traded for utility.
export function rankActions(actions,weights){
 if(!Array.isArray(actions)||actions.length>10000||!weights||typeof weights!=="object"||Array.isArray(weights))throw Error("invalid utility inputs");
 const keys=Object.keys(weights).sort(),seen=new Set();
 if(!keys.length||keys.some(k=>!Number.isFinite(weights[k])||Math.abs(weights[k])>1e6))throw Error("invalid weights");
 const ranked=[];
 for(const a of actions){
  if(typeof a.id!=="string"||!a.id||seen.has(a.id)||typeof a.legal!=="boolean")throw Error("invalid action");
  seen.add(a.id);if(!a.legal)continue;
  const contributions={};let score=0;
  for(const k of keys){const value=a.features?.[k];if(!Number.isFinite(value)||value<0||value>1)throw Error("invalid feature "+k);
   const contribution=value*weights[k];Object.defineProperty(contributions,k,{value:contribution,enumerable:true});score+=contribution;}
  ranked.push({id:a.id,score,contributions});
 }
 return ranked.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
}
export function chooseAction(actions,weights,{temperature=0,topK=3,maxRegret=Infinity,random=null}={}){
 if(!Number.isFinite(temperature)||temperature<0||!Number.isInteger(topK)||topK<1||!(maxRegret===Infinity||Number.isFinite(maxRegret)&&maxRegret>=0))throw Error("invalid decision policy");
 const ranked=rankActions(actions,weights);
 if(!ranked.length)return {status:"no_legal_action",selected:null,ranked:[]};
 const best=ranked[0],pool=ranked.slice(0,topK).filter(a=>best.score-a.score<=maxRegret);
 let selected=best;
 if(temperature>0&&pool.length>1){
  if(typeof random!=="function")throw Error("explicit RNG required");
  const sample=random();if(!Number.isFinite(sample)||sample<0||sample>=1)throw Error("invalid random value");
  const chances=pool.map(a=>Math.exp((a.score-best.score)/temperature)),sum=chances.reduce((a,b)=>a+b,0);
  let t=sample*sum;for(let i=0;i<pool.length;i++){selected=pool[i];t-=chances[i];if(t<0)break}
 }
 return {status:"selected",selected,regret:best.score-selected.score,ranked};
}
const plain=o=>o&&typeof o==="object"&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
const atom=x=>x===null||typeof x==="boolean"||typeof x==="string"||typeof x==="number"&&Number.isFinite(x);
function validState(s){return plain(s)&&Object.keys(s).length<=128&&Object.values(s).every(atom)}
const matches=(state,conditions)=>Object.keys(conditions).every(k=>Object.hasOwn(state,k)&&Object.is(state[k],conditions[k]));

// Exact uniform-cost planning over finite declarative fact states. No executable action callbacks.
export function planFacts(initial,goal,actions,{maxExpansions=10000,maxStates=50000}={}){
 if(!validState(initial)||!validState(goal)||!Array.isArray(actions)||actions.length>512||!Number.isSafeInteger(maxExpansions)||maxExpansions<0||!Number.isSafeInteger(maxStates)||maxStates<1||maxStates>200000)throw Error("invalid planning problem");
 const ids=new Set();
 for(const a of actions){if(typeof a.id!=="string"||!a.id||ids.has(a.id)||!validState(a.requires)||!validState(a.effects)||!Number.isFinite(a.cost)||a.cost<=0||a.cost>1e12)throw Error("invalid planning action");ids.add(a.id)}
 const heap=new Heap(),states=[],index=new Map(),start={...initial};
 function intern(s){const key=fingerprint(s);if(index.has(key))return index.get(key);if(states.length>=maxStates)return -1;const id=states.length;index.set(key,id);states.push({state:s,cost:Infinity,parent:-1,action:null});return id}
 intern(start);states[0].cost=0;heap.push(0,0,0);let expanded=0;
 const result=status=>({status,actions:[],cost:null,expanded,states:states.length});
 while(heap.a.length){
  const {id,g}=heap.pop(),entry=states[id];if(g!==entry.cost)continue;
  if(expanded>=maxExpansions)return result("budget");expanded++;
  if(matches(entry.state,goal)){const steps=[];let at=id;while(states[at].parent!==-1){steps.push(states[at].action);at=states[at].parent}return {...result("found"),actions:steps.reverse(),cost:g,final:{...entry.state}}}
  for(const a of actions){if(!matches(entry.state,a.requires))continue;
   const next={...entry.state,...a.effects};if(!validState(next))throw Error("state exceeds fact limit");
   const n=intern(next);if(n<0)return result("budget");
   const cost=g+a.cost;if(cost<states[n].cost){Object.assign(states[n],{cost,parent:id,action:a.id});heap.push(n,cost,0)}
  }
 }
 return result("unreachable");
}

// Bounded deterministic lookahead; adapter supplies pure legal actions, transitions and evaluation.
// Beam pruning is approximate; evaluate only completed layers or explicitly return partial status.
export function beamPlan(adapter,initial,{depth=3,width=8,maxEvaluations=1000}={}){
 if(!Number.isSafeInteger(depth)||depth<1||depth>20||!Number.isSafeInteger(width)||width<1||width>1000||!Number.isSafeInteger(maxEvaluations)||maxEvaluations<1)throw Error("invalid beam settings");
 for(const k of ["actions","apply","evaluate"])if(typeof adapter?.[k]!=="function")throw Error("missing adapter "+k);
 const score=s=>{const v=adapter.evaluate(s);if(!Number.isFinite(v))throw Error("invalid evaluation");return v};
 let beam=[{state:structuredClone(initial),actions:[],score:score(initial),order:0}],evaluations=1,completedDepth=0,serial=1;
 const finish=status=>({status,actions:beam[0].actions,score:beam[0].score,evaluations,completedDepth});
 for(let level=0;level<depth;level++){
  const next=[];
  for(const entry of beam){
   const actions=adapter.actions(entry.state);
   if(!Array.isArray(actions)||actions.some(a=>typeof a!=="string")||new Set(actions).size!==actions.length)throw Error("invalid legal actions");
   if(!actions.length){next.push(entry);continue}
   for(const action of actions){
    if(evaluations>=maxEvaluations)return finish("budget");
    const state=adapter.apply(structuredClone(entry.state),action);
    next.push({state,actions:[...entry.actions,action],score:score(state),order:serial++});evaluations++;
   }
  }
  if(!next.length)return finish("complete");
  next.sort((a,b)=>b.score-a.score||a.order-b.order);
  beam=next.slice(0,width);completedDepth++;
  if(beam.every(e=>!adapter.actions(e.state).length))break;
 }
 return finish("complete");
}
