// Greedy deterministic pairwise coverage from bounded candidate configurations.
// No claim of exhaustive higher-order coverage. Optional caller legality filter.
export function pairwiseTestPlan({dimensions,valid=()=>true,maxCandidates=10000,maxPairs=100000,maxChecks=5000000,maxCases=1000}){
 const integer=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(dimensions)||!dimensions.length||dimensions.length>16||typeof valid!=="function"||![maxCandidates,maxPairs,maxChecks,maxCases].every(integer)||maxCandidates>100000||maxPairs>1000000||maxChecks>100000000||maxCases>10000)throw Error("invalid pairwise plan");
 const ids=new Set();let product=1;for(const d of dimensions){if(!d||typeof d.id!=="string"||!d.id||ids.has(d.id)||!Array.isArray(d.values)||!d.values.length||d.values.length>256||!d.values.every(v=>typeof v==="string"||typeof v==="boolean"||Number.isFinite(v))||new Set(d.values).size!==d.values.length)throw Error("invalid dimension");ids.add(d.id);product*=d.values.length;if(product>maxCandidates)return {status:"candidate_budget",cases:[]}}
 const rows=[],uncovered=new Set(),indices=[];let legal=0,overflow=false,storedPairs=0;
 function visit(i){
  if(overflow)return;
  if(i<dimensions.length){for(let j=0;j<dimensions[i].values.length;j++){indices.push(j);visit(i+1);indices.pop();if(overflow)break}return}
  const config=Object.fromEntries(dimensions.map((d,j)=>[d.id,d.values[indices[j]]]));if(valid({...config})!==true)return;legal++;
  const pairs=[];for(let a=0;a<indices.length;a++){pairs.push(a+":"+indices[a]);for(let b=a+1;b<indices.length;b++)pairs.push(a+":"+indices[a]+"/"+b+":"+indices[b])}
  storedPairs+=pairs.length;if(storedPairs>maxChecks){overflow=true;return}for(const k of pairs){uncovered.add(k);if(uncovered.size>maxPairs){overflow=true;return}}rows.push({config,pairs});
 }
 visit(0);if(overflow)return {status:uncovered.size>maxPairs?"pair_budget":"budget",cases:[]};
 const total=uncovered.size,cases=[];let checks=0;
 while(uncovered.size&&cases.length<maxCases){
  let best=-1,score=0;
  for(let i=0;i<rows.length;i++){let hit=0;for(const k of rows[i].pairs){if(++checks>maxChecks)return {status:"budget",cases,legal,total,uncovered:uncovered.size,checks};if(uncovered.has(k))hit++}if(hit>score){score=hit;best=i}}
  if(best<0)break;const row=rows[best];cases.push(row.config);for(const k of row.pairs)uncovered.delete(k);rows.splice(best,1);
 }
 return {status:uncovered.size?"budget":"complete",cases,legal,total,uncovered:uncovered.size,checks};
}
