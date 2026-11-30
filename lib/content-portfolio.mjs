import {generationSeed} from "./generation-seeds.mjs";
import {fingerprint} from "./simulation.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
// Offline generate -> validate -> score -> feature coverage -> curated portfolio.
// No hidden retries, no automatic publication, no claims of gameplay balance.
export function curateContent(adapter,{seed=1,attempts=100,capacity=20,maxBins=256}={}){
 if(!adapter||!["generate","evaluate"].every(k=>typeof adapter[k]==="function")||!int(attempts,1,10000)||!int(capacity,1,1000)||!int(maxBins,1,10000))throw Error("invalid portfolio");
 const seen=new Set(),bins=new Map(),rejected=new Map();let valid=0,duplicates=0,failed=0,overflow=0;
 const reject=k=>rejected.set(k,(rejected.get(k)??0)+1);
 const better=(a,b)=>a.score>b.score||a.score===b.score&&a.hash<b.hash;
 for(let i=0;i<attempts;i++){
  const child=generationSeed(seed,["portfolio",i]);
  const generated=adapter.generate(child,i);
  if(!generated||generated.status!=="complete"||!Object.hasOwn(generated,"content")){
   failed++;reject("generation:"+String(generated?.status??"invalid").slice(0,80));continue
  }
  const hash=fingerprint(generated.content);if(seen.has(hash)){duplicates++;continue}seen.add(hash);
  const result=adapter.evaluate(structuredClone(generated.content));
  if(!result||typeof result.valid!=="boolean")throw Error("invalid evaluator");
  if(!result.valid){reject("validation:"+String(result.reason??"rejected").slice(0,80));continue}
  if(!Number.isFinite(result.score)||typeof result.bin!=="string"||!result.bin||result.bin.length>160)throw Error("invalid evaluation");
  valid++;
  const candidate={seed:child,index:i,hash,score:result.score,bin:result.bin,content:structuredClone(generated.content)};
  if(!bins.has(result.bin)&&bins.size>=maxBins){overflow++;continue}
  const old=bins.get(result.bin);
  if(!old||better(candidate,old))bins.set(result.bin,candidate)
 }
 const ranked=[...bins.values()].sort((a,b)=>b.score-a.score||(a.hash<b.hash?-1:a.hash>b.hash?1:0));
 return {attempts,valid,duplicates,failed,overflow,bins:bins.size,rejected:Object.fromEntries(rejected),selected:ranked.slice(0,capacity)}
}
