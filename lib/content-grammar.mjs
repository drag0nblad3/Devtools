import {generationStream,weightedIndex,generationIdentity} from "./generation-seeds.mjs";
import {fingerprint} from "./simulation.mjs";
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const plain=x=>x!==null&&typeof x==="object"&&Object.getPrototypeOf(x)===Object.prototype;
const copy=x=>structuredClone(x);
// Hierarchical data grammar; each named child has a private deterministic path.
// Rules emit structured records, not executable expressions or interpolated code.
export class ContentGrammar{
 #rules=new Map();#spec;
 constructor(rules){
  if(!Array.isArray(rules)||!rules.length||rules.length>1024)throw Error("invalid grammar");
  fingerprint(rules);this.#spec=copy(rules);
  for(const rule of this.#spec){
   if(!label(rule?.id)||this.#rules.has(rule.id)||!Array.isArray(rule.variants)||!rule.variants.length||rule.variants.length>256)throw Error("invalid rule");
   const seen=new Set();
   for(const v of rule.variants){
    if(!label(v?.id)||seen.has(v.id)||!int(v.weight??1,1,1000000)||!plain(v.data??{})||!plain(v.when??{})||Object.keys(v.when??{}).length>64||!Array.isArray(v.children??[])||(v.children??[]).length>128)throw Error("invalid grammar variant");
    seen.add(v.id);
    const slots=new Set();
    for(const child of v.children??[]){
     if(!label(child?.slot)||slots.has(child.slot)||!label(child.rule)||!int(child.min??1,0,128)||!int(child.max??child.min??1,child.min??1,128)||!plain(child.context??{}))throw Error("invalid child recipe");
     slots.add(child.slot)
    }
   }
   this.#rules.set(rule.id,rule.variants)
  }
  for(const variants of this.#rules.values())for(const v of variants)for(const c of v.children??[])if(!this.#rules.has(c.rule))throw Error("unknown child rule "+c.rule)
 }
 generate(root,{seed=1,context={},maxNodes=1024,maxDepth=24}={}){
  if(!this.#rules.has(root)||!plain(context)||!int(maxNodes,1,10000)||!int(maxDepth,0,64))throw Error("invalid generation request");
  fingerprint(context);let nodes=0,reason=null,failedPath=null;
  const fail=(status,path)=>{reason=status;failedPath=path.slice();return null};
  const expand=(rule,ctx,path,depth)=>{
   if(nodes>=maxNodes||depth>maxDepth)return fail("budget",path);
   const variants=this.#rules.get(rule).filter(v=>Object.entries(v.when??{}).every(([key,value])=>Object.hasOwn(ctx,key)&&fingerprint(ctx[key])===fingerprint(value)));
   if(!variants.length)return fail("no_variant",path);
   const pick=variants[weightedIndex(generationStream(seed,...path,"variant"),variants.map(v=>v.weight??1))];
   nodes++;
   const children=[];
   for(const c of pick.children??[]){
    if(path.length+2>64)return fail("budget",path);
    const lo=c.min??1,hi=c.max??lo,count=lo+generationStream(seed,...path,c.slot,"count").int(hi-lo+1);
    for(let i=0;i<count;i++){
     const childPath=[...path,c.slot,i];
     // Address length is bounded by the seed utility; report budget rather than throw.
     if(childPath.length+1>64)return fail("budget",childPath);
     const child=expand(c.rule,{...ctx,...c.context},childPath,depth+1);if(!child)return null;
     children.push({slot:c.slot,index:i,node:child})
    }
   }
   return {rule,variant:pick.id,path:path.slice(),data:copy(pick.data??{}),children}
  };
  const tree=expand(root,copy(context),[root],0);
  return {status:tree?"complete":reason,tree,nodes,failedPath,identity:generationIdentity("content-grammar",1,seed,{root,context,rules:this.#spec})}
 }
}
