import {generationStream,weightedIndex} from "./generation-seeds.mjs";
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const point=p=>Array.isArray(p)&&p.length===2&&p.every(x=>finite(x)&&Math.abs(x)<=1000000);
const tags=t=>Array.isArray(t)&&t.length<=128&&t.every(id);
// Finite candidate sites, weighted object types, per-type quotas and costs,
// conservative circular footprints. No unbounded retry or hidden collision logic.
export function placeContent({sites,types,obstacles=[],budget=Number.MAX_SAFE_INTEGER,seed=1,maxChecks=200000}){
 if(!Array.isArray(sites)||sites.length>10000||!Array.isArray(types)||!types.length||types.length>256||!Array.isArray(obstacles)||obstacles.length>10000||!int(budget,0,Number.MAX_SAFE_INTEGER)||!int(maxChecks,1,10000000))throw Error("invalid placement specification");
 const siteIds=new Set(),typeIds=new Set();
 for(const s of sites){if(!id(s?.id)||siteIds.has(s.id)||!point(s.at)||!tags(s.tags??[])||!int(s.weight??1,1,100000))throw Error("invalid site");siteIds.add(s.id)}
 const rows=types.map(t=>{
  if(!id(t?.id)||typeIds.has(t.id)||!finite(t.radius)||t.radius<0||t.radius>10000||!int(t.min??0,0,10000)||!int(t.max??1,t.min??0,10000)||!int(t.cost??0,0,Number.MAX_SAFE_INTEGER)||!int(t.weight??1,1,1000000)||!tags(t.all??[])||!tags(t.none??[]))throw Error("invalid placement type");
  typeIds.add(t.id);return {id:t.id,radius:t.radius,min:t.min??0,max:t.max??1,cost:t.cost??0,weight:t.weight??1,all:t.all??[],none:t.none??[]}
 });
 for(const o of obstacles)if(!point(o?.at)||!finite(o.radius)||o.radius<0||o.radius>10000)throw Error("invalid obstacle");
 const placed=[],used=new Set(),counts=new Map(rows.map(t=>[t.id,0])),blocked=obstacles.map(o=>({at:o.at.slice(),radius:o.radius}));let remaining=budget,checks=0,exhausted=false;
 // Spatial hash buckets sized to maximum footprint diameter, so each exact
 // overlap check needs only neighboring buckets.
 const size=Math.max(1,2*Math.max(...rows.map(t=>t.radius),...blocked.map(o=>o.radius),0)),buckets=new Map(),key=(x,z)=>x+","+z;
 function insert(o){const k=key(Math.floor(o.at[0]/size),Math.floor(o.at[1]/size));if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o)}
 for(const o of blocked)insert(o);
 const order=[...sites].sort((a,b)=>a.id<b.id?-1:1),rng=generationStream(seed,"placement");
 function fits(s,t){
  if(checks>=maxChecks){exhausted=true;return false}checks++;
  if(used.has(s.id)||!t.all.every(k=>(s.tags??[]).includes(k))||t.none.some(k=>(s.tags??[]).includes(k)))return false;
  const x=Math.floor(s.at[0]/size),z=Math.floor(s.at[1]/size);
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const o of buckets.get(key(x+i,z+j))??[]){
   if(checks>=maxChecks){exhausted=true;return false}checks++;
   const d=t.radius+o.radius;if((s.at[0]-o.at[0])**2+(s.at[1]-o.at[1])**2<d*d)return false
  }
  return true
 }
 function choose(t){
  if(t.cost>remaining)return false;
  const candidates=[];
  for(const s of order){if(fits(s,t))candidates.push(s);if(exhausted)return false}
  if(!candidates.length)return false;
  // Weighted selection over sites, with bounded aggregate weight.
  const s=candidates[weightedIndex(rng,candidates.map(s=>s.weight??1))],entry={site:s.id,type:t.id,at:s.at.slice(),radius:t.radius};
  used.add(s.id);counts.set(t.id,counts.get(t.id)+1);remaining-=t.cost;placed.push(entry);insert(entry);return true
 }
 // First satisfy minimum quotas, most constrained by compatible site count.
 // Greedy placement can shortfall even where a solution exists.
 const constrained=rows.map(t=>({t,n:order.filter(s=>t.all.every(k=>(s.tags??[]).includes(k))&&!t.none.some(k=>(s.tags??[]).includes(k))).length})).sort((a,b)=>a.n-b.n||(a.t.id<b.t.id?-1:1));
 for(const {t} of constrained)while(counts.get(t.id)<t.min&&!exhausted)if(!choose(t))break;
 const shortfalls=rows.filter(t=>counts.get(t.id)<t.min).map(t=>({id:t.id,missing:t.min-counts.get(t.id)}));
 if(!shortfalls.length&&!exhausted){
  let choices=rows.filter(t=>counts.get(t.id)<t.max&&t.cost<=remaining);
  while(choices.length&&!exhausted){
   const k=weightedIndex(rng,choices.map(t=>t.weight)),t=choices[k];
   if(!choose(t)||counts.get(t.id)>=t.max||t.cost>remaining)choices.splice(k,1)
  }
 }
 return {status:exhausted?"budget":shortfalls.length?"shortfall":"complete",placed,shortfalls,spent:budget-remaining,remaining,checks}
}
