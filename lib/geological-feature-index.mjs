// Spatial feature index for seam-consistent local geology. Closed AABBs,
// explicit stable IDs, integer bucket addresses, exact intersection filtering.
// Long features are indexed once in a separate overflow list.
export class GeologicalFeatureIndex{
 #size;#buckets=new Map();#large=[];#features=[];
 constructor(features,{bucketSize=32,maxBucketsPerFeature=512,maxReferences=2000000}={}){
  if(!Array.isArray(features)||features.length>100000||!Number.isFinite(bucketSize)||bucketSize<=0||bucketSize>1e9||!Number.isSafeInteger(maxBucketsPerFeature)||maxBucketsPerFeature<1||!Number.isSafeInteger(maxReferences)||maxReferences<0)throw Error("invalid geological index");
  this.#size=bucketSize;
  const ids=new Set();let references=0;
  for(const f of features){
   if(!f||typeof f.id!=="string"||!f.id||ids.has(f.id)||!this.#valid(f.bounds))throw Error("invalid geological feature");
   ids.add(f.id);const item={...f,bounds:f.bounds.map(p=>p.slice())};this.#features.push(item);
   const [a,b]=this.#range(item.bounds),count=a.reduce((s,v,i)=>s*(b[i]-v+1),1);
   if(count>maxBucketsPerFeature){this.#large.push(item);continue}
   if(references+count>maxReferences)throw Error("geological index reference budget");
   references+=count;
   for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++)for(let x=a[0];x<=b[0];x++){const key=x+":"+y+":"+z;if(!this.#buckets.has(key))this.#buckets.set(key,[]);this.#buckets.get(key).push(item)}
  }
 }
 #valid(b){return Array.isArray(b)&&b.length===2&&b.every(p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9))&&b[0].every((v,i)=>v<=b[1][i])}
 #range(b){const a=b.map(p=>p.map(v=>Math.floor(v/this.#size)));if(a.some(p=>p.some(v=>!Number.isSafeInteger(v)||Math.abs(v)>1e12)))throw Error("bucket coordinate overflow");return a}
 query(bounds,{maxBuckets=100000,maxResults=100000}={}){
  if(!this.#valid(bounds)||!Number.isSafeInteger(maxBuckets)||maxBuckets<0||!Number.isSafeInteger(maxResults)||maxResults<0)throw Error("invalid feature query");
  const [a,b]=this.#range(bounds),count=a.reduce((s,v,i)=>s*(b[i]-v+1),1);
  if(count>maxBuckets)return {status:"budget",features:[],checked:0};
  const seen=new Set(),matches=[];let checked=0;
  const consider=f=>{if(seen.has(f.id))return;seen.add(f.id);checked++;if(bounds[0].every((v,i)=>v<=f.bounds[1][i]&&bounds[1][i]>=f.bounds[0][i]))matches.push(f)};
  for(const f of this.#large)consider(f);
  for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++)for(let x=a[0];x<=b[0];x++)for(const f of this.#buckets.get(x+":"+y+":"+z)??[])consider(f);
  matches.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  return {status:matches.length>maxResults?"budget":"complete",features:matches.slice(0,maxResults).map(f=>({...f,bounds:f.bounds.map(p=>p.slice())})),checked};
 }
}
