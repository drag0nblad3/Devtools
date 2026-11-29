// Bounded iterative-deepening expectiminimax for trusted, pure consumer adapters.
// Every move consumes a ply, including chance outcomes. Values are root-player utility.
export function tacticalSearch(adapter,initial,{depth=3,maxNodes=10000,maxBranches=128}={}){
 if(!Number.isInteger(depth)||depth<1||depth>16||!Number.isSafeInteger(maxNodes)||maxNodes<1||maxNodes>1000000||!Number.isInteger(maxBranches)||maxBranches<1||maxBranches>1024)throw Error("invalid search settings");
 for(const k of ["turn","actions","apply","evaluate"])if(typeof adapter?.[k]!=="function")throw Error("missing adapter "+k);
 const stop=Symbol("budget");let nodes=0,cutoffs=0;
 function evaluate(s){const v=adapter.evaluate(s);if(!Number.isFinite(v)||Math.abs(v)>1e12)throw Error("invalid evaluation");return v}
 function kind(s){const k=adapter.turn(s);if(!["max","min","chance","terminal"].includes(k))throw Error("invalid turn");return k}
 function choices(s,k){
  const a=adapter.actions(s);
  if(!Array.isArray(a)||a.length>maxBranches)throw Error("invalid branch count");
  const ids=new Set();
  for(const x of a){if(!x||typeof x.id!=="string"||!x.id||ids.has(x.id))throw Error("invalid action ID");ids.add(x.id);if(k==="chance"&&(!Number.isFinite(x.probability)||x.probability<=0||x.probability>1))throw Error("invalid probability")}
  if(k==="chance"&&a.length&&Math.abs(a.reduce((v,x)=>v+x.probability,0)-1)>1e-9)throw Error("probabilities must sum to one");
  return a;
 }
 const root=structuredClone(initial),rootKind=kind(root);
 if(rootKind!=="max"&&rootKind!=="terminal")throw Error("root must be max or terminal");
 let best={status:"budget",depth:0,actions:[],selected:null,score:null};
 function visit(s,d,alpha,beta){
  if(nodes>=maxNodes)throw stop;nodes++;
  const k=kind(s);if(d===0||k==="terminal")return evaluate(s);
  const actions=choices(s,k);if(!actions.length)return evaluate(s);
  if(k==="chance"){
   let expected=0;
   // Exact outcome evaluation; inherited alpha/beta windows are not valid for sums.
   for(const a of actions)expected+=a.probability*visit(adapter.apply(structuredClone(s),a.id),d-1,-Infinity,Infinity);
   return expected;
  }
  let value=k==="max"?-Infinity:Infinity;
  for(const a of actions){
   const v=visit(adapter.apply(structuredClone(s),a.id),d-1,alpha,beta);
   if(k==="max"){value=Math.max(value,v);alpha=Math.max(alpha,value)}else{value=Math.min(value,v);beta=Math.min(beta,value)}
   if(alpha>=beta){cutoffs++;break}
  }
  return value;
 }
 if(rootKind==="terminal")return {status:"terminal",depth:0,actions:[],selected:null,score:evaluate(root),nodes:0,cutoffs};
 const actions=choices(root,"max");
 if(!actions.length)return {status:"no_action",depth:0,actions:[],selected:null,score:evaluate(root),nodes:0,cutoffs};
 for(let d=1;d<=depth;d++){
  try{
   // Root scores are all exact for this horizon, not bounds from sibling pruning.
   const ranked=actions.map(a=>({id:a.id,score:visit(adapter.apply(structuredClone(root),a.id),d-1,-Infinity,Infinity)}));
   ranked.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
   best={status:"complete",depth:d,actions:ranked,selected:ranked[0].id,score:ranked[0].score};
  }catch(e){if(e!==stop)throw e;return {...best,status:"budget",nodes,cutoffs}}
 }
 return {...best,nodes,cutoffs};
}
