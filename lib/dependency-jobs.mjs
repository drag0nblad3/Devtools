// Deterministic dependency-aware execution of bounded resumable jobs.
// A graph is immutable after construction; failure blocks downstream jobs.
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const pos=n=>Number.isSafeInteger(n)&&n>0;
export class DependencyJobs{
 #jobs=new Map();#queue=[];#head=0;#running=false;#pending=0;
 constructor(definitions){
  if(!Array.isArray(definitions)||definitions.length>10000)throw Error("invalid job graph");
  for(const d of definitions){
   if(!label(d.id)||this.#jobs.has(d.id)||!Array.isArray(d.depends)||d.depends.length>10000||new Set(d.depends).size!==d.depends.length||typeof d.step!=="function")throw Error("invalid job");
   this.#jobs.set(d.id,{id:d.id,step:d.step,depends:d.depends.slice(),children:[],remaining:d.depends.length,status:"waiting",used:0})
  }
  let edges=0;
  for(const j of this.#jobs.values())for(const parent of j.depends){
   if(!this.#jobs.has(parent)||parent===j.id||++edges>100000)throw Error("invalid dependency");
   this.#jobs.get(parent).children.push(j.id)
  }
  // Validate DAG using a separate indegree table before any callbacks can run.
  const indegree=new Map([...this.#jobs].map(([id,j])=>[id,j.remaining])),ready=[...this.#jobs.values()].filter(j=>j.remaining===0).map(j=>j.id);
  for(let i=0;i<ready.length;i++)for(const child of this.#jobs.get(ready[i]).children){const n=indegree.get(child)-1;indegree.set(child,n);if(n===0)ready.push(child)}
  if(ready.length!==this.#jobs.size)throw Error("dependency cycle");
  for(const j of this.#jobs.values())if(j.remaining===0){j.status="ready";this.#queue.push(j)}
  this.#pending=this.#jobs.size
 }
 #block(j,reason){
  const stack=[...j.children];while(stack.length){const next=this.#jobs.get(stack.pop());if(next.status==="waiting"||next.status==="ready"){next.status="blocked";next.reason=reason;this.#pending--;stack.push(...next.children)}}
 }
 #finish(j){
  j.status="complete";this.#pending--;
  for(const id of j.children){const c=this.#jobs.get(id);if(c.status!=="waiting")continue;if(--c.remaining===0){c.status="ready";this.#queue.push(c)}}
 }
 run(budget,{quantum=64,maxCalls=10000}={}){
  if(this.#running||![budget,quantum,maxCalls].every(pos))throw Error("invalid job budget");
  this.#running=true;let used=0,calls=0;const completed=[],failed=[];
  try{
   while(used<budget&&calls<maxCalls&&this.#head<this.#queue.length){
    const j=this.#queue[this.#head++];if(j.status!=="ready")continue;
    const grant=Math.min(quantum,budget-used);calls++;
    try{
     const r=j.step(grant);
     if(!r||!Number.isSafeInteger(r.used)||r.used<0||r.used>grant||typeof r.done!=="boolean"||r.used===0&&!r.done)throw Error("invalid job receipt");
     used+=r.used;j.used+=r.used;
     if(r.done){this.#finish(j);completed.push(j.id)}else this.#queue.push(j)
    }catch(e){j.status="failed";j.reason=String(e?.message??e).slice(0,200);this.#pending--;failed.push(j.id);this.#block(j,j.id)}
   }
  }finally{this.#running=false;if(this.#head>1024||this.#head===this.#queue.length){this.#queue=this.#queue.slice(this.#head);this.#head=0}}
  return {used,calls,completed,failed,pending:this.#pending,status:this.#pending?"pending":"complete"}
 }
 report(){return [...this.#jobs.values()].map(({id,status,used,reason})=>({id,status,used,...(reason===undefined?{}:{reason})}))}
}
