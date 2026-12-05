// Exact hypergeometric draw counts for a finite unordered deck category.
// No card order, replacement or independent-draw approximation.
export function cardDrawDistribution({population,matching,draws,maxTerms=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0;
 if(![population,matching,draws,maxTerms].every(q)||matching>population||draws>population||population>100000)throw Error("invalid draw");
 let terms=0;
 function choose(n,k){if(k<0||k>n)return 0n;k=Math.min(k,n-k);let a=1n;for(let i=1;i<=k;i++){if(terms>=maxTerms)return null;terms++;a=a*BigInt(n-k+i)/BigInt(i)}return a}
 const total=choose(population,draws);if(total===null)return {status:"budget",outcomes:[],terms};const outcomes=[];
 for(let hits=Math.max(0,draws-(population-matching));hits<=Math.min(draws,matching);hits++){
  if(terms>=maxTerms)return {status:"budget",outcomes:[],terms};terms++;const a=choose(matching,hits),b=choose(population-matching,draws-hits);if(a===null||b===null)return {status:"budget",outcomes:[],terms};
  const count=a*b;outcomes.push({hits,count:count.toString(),probability:Number(count*1000000000000n/total)/1e12});
 }
 return {status:"complete",total:total.toString(),outcomes,terms};
}
