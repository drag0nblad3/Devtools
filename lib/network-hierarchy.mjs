// Load-driven infrastructure classification with promotion/demotion hysteresis.
// Independent of routing: explicit loads, minimum class and prior class.
export function classifyNetwork({loads,tiers,previous=null,minimum=null}){
 const n=loads?.length;
 if(!Number.isSafeInteger(n)||n<0||n>2000000||!Array.isArray(tiers)||!tiers.length||tiers.length>64||previous!==null&&previous.length!==n||minimum!==null&&minimum.length!==n)throw Error("invalid hierarchy");
 const names=new Set();
 for(let i=0;i<tiers.length;i++){
  const t=tiers[i];if(!t||typeof t.id!=="string"||!t.id||names.has(t.id)||!Number.isFinite(t.promote)||!Number.isFinite(t.demote)||t.demote<0||t.promote<t.demote||i===0&&(t.promote!==0||t.demote!==0)||i>0&&(t.promote<=tiers[i-1].promote||t.demote<tiers[i-1].demote))throw Error("invalid tier");
  names.add(t.id);
 }
 const tier=new Uint8Array(n),counts=new Int32Array(tiers.length),changes=[];
 for(let i=0;i<n;i++){
  const load=loads[i],prior=previous?.[i]??0,floor=minimum?.[i]??0;
  if(!Number.isFinite(load)||load<0||!Number.isInteger(prior)||prior<0||prior>=tiers.length||!Number.isInteger(floor)||floor<0||floor>=tiers.length)throw Error("invalid link classification");
  let k=prior;
  while(k>floor&&load<tiers[k].demote)k--;
  while(k+1<tiers.length&&load>=tiers[k+1].promote)k++;
  k=Math.max(k,floor);tier[i]=k;counts[k]++;
  if(k!==prior)changes.push({edge:i,from:prior,to:k});
 }
 return {tier,counts,changes,ids:tiers.map(t=>t.id)};
}
