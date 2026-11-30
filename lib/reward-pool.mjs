// Integer weighted selection with consumer-supplied private RNG. No grants.
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const pos=x=>Number.isSafeInteger(x)&&x>0;
const uint=x=>Number.isSafeInteger(x)&&x>=0;
export class RewardPool{
 #entries;
 constructor(entries){
  if(!Array.isArray(entries)||!entries.length||entries.length>10000)throw Error("invalid reward pool");
  const seen=new Set();
  this.#entries=entries.map(e=>{
   if(!label(e?.id)||seen.has(e.id)||!pos(e.weight)||e.weight>4294967296||!uint(e.cost??0)||!pos(e.maxCount??1)||(e.maxCount??1)>10000)throw Error("invalid reward");
   seen.add(e.id);return {id:e.id,weight:e.weight,cost:e.cost??0,maxCount:e.maxCount??1}
  })
 }
 // Bounded draws. Eligibility supplied explicitly; never retry until a desired reward appears.
 draw(rng,{count=1,budget=Number.MAX_SAFE_INTEGER,eligible=null}={}){
  if(typeof rng?.int!=="function"||!uint(count)||count>10000||!uint(budget)||eligible!==null&&(!Array.isArray(eligible)||eligible.length>10000||eligible.some(x=>!label(x))))throw Error("invalid reward request");
  const allowed=eligible===null?null:new Set(eligible),counts=new Map(),selected=[];let remaining=budget;
  for(let i=0;i<count;i++){
   const candidates=this.#entries.filter(e=>(allowed===null||allowed.has(e.id))&&e.cost<=remaining&&(counts.get(e.id)??0)<e.maxCount);
   let sum=0;for(const e of candidates){sum+=e.weight;if(sum>4294967296)throw Error("reward weight overflow")}
   if(!sum)break;
   let roll=rng.int(sum);if(!uint(roll)||roll>=sum)throw Error("invalid RNG receipt");
   for(const e of candidates){if(roll<e.weight){selected.push(e.id);counts.set(e.id,(counts.get(e.id)??0)+1);remaining-=e.cost;break}roll-=e.weight}
  }
  return {status:selected.length===count?"complete":"exhausted",selected,spent:budget-remaining,remaining}
 }
}
