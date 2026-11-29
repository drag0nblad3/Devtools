// Rectangular Hungarian assignment. Each agent may choose one unique task or idle.
// null means forbidden; idle slots guarantee feasibility.
export function assignTasks(agents,tasks,scores,{idleScore=0}={}){
 if(!Array.isArray(agents)||!Array.isArray(tasks)||agents.length>256||tasks.length>512||!Array.isArray(scores)||scores.length!==agents.length||!Number.isFinite(idleScore)||Math.abs(idleScore)>1e9)throw Error("invalid assignment");
 for(const ids of [agents,tasks])if(ids.some(x=>typeof x!=="string"||!x)||new Set(ids).size!==ids.length)throw Error("invalid IDs");
 if(scores.some(row=>!Array.isArray(row)||row.length!==tasks.length||row.some(x=>x!==null&&(!Number.isFinite(x)||Math.abs(x)>1e9))))throw Error("invalid score matrix");
 const n=agents.length,m=tasks.length+n;
 const u=new Float64Array(n+1),v=new Float64Array(m+1),p=new Int32Array(m+1),way=new Int32Array(m+1);
 const cost=(i,j)=>j>tasks.length?-idleScore:scores[i-1][j-1]===null?1e15:-scores[i-1][j-1];
 let examined=0;
 for(let i=1;i<=n;i++){
  p[0]=i;let j0=0;
  const min=new Float64Array(m+1).fill(Infinity),used=new Uint8Array(m+1);
  do{
   used[j0]=1;const i0=p[j0];let delta=Infinity,j1=0;
   for(let j=1;j<=m;j++)if(!used[j]){
    examined++;const cur=cost(i0,j)-u[i0]-v[j];
    if(cur<min[j]){min[j]=cur;way[j]=j0}
    if(min[j]<delta){delta=min[j];j1=j}
   }
   for(let j=0;j<=m;j++){if(used[j]){u[p[j]]+=delta;v[j]-=delta}else min[j]-=delta}
   j0=j1;
  }while(p[j0]!==0);
  do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0!==0);
 }
 const assigned=new Int32Array(n).fill(-1);
 for(let j=1;j<=m;j++)if(p[j])assigned[p[j]-1]=j-1;
 const assignments=agents.map((agent,i)=>{
  const j=assigned[i],task=j<tasks.length?tasks[j]:null,score=task===null?idleScore:scores[i][j];
  if(score===null||j<0)throw Error("invalid assignment result");return {agent,task,score};
 });
 return {assignments,total:assignments.reduce((s,a)=>s+a.score,0),examined};
}

// Observations are explicitly timestamped and copied. No access to hidden world state.
export class BeliefMemory{
 #entries=new Map();
 constructor({halfLife=5,maxAge=30,capacity=256}={}){
  if(!Number.isFinite(halfLife)||halfLife<=0||!Number.isFinite(maxAge)||maxAge<0||!Number.isInteger(capacity)||capacity<1||capacity>10000)throw Error("invalid memory settings");
  this.halfLife=halfLife;this.maxAge=maxAge;this.capacity=capacity;this.time=0;
 }
 #advance(now){if(!Number.isFinite(now)||now<this.time)throw Error("time must be monotonic");this.time=now;for(const [id,e] of this.#entries)if(now-e.time>this.maxAge)this.#entries.delete(id)}
 observe(id,position,confidence,now){
  if(typeof id!=="string"||!id||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Number.isFinite(confidence)||confidence<0||confidence>1)throw Error("invalid observation");
  this.#advance(now);this.#entries.delete(id);this.#entries.set(id,{id,position:position.slice(),confidence,time:now});
  if(this.#entries.size>this.capacity)this.#entries.delete(this.#entries.keys().next().value);
 }
 forget(id,now){this.#advance(now);return this.#entries.delete(id)}
 snapshot(now){this.#advance(now);return [...this.#entries.values()].map(e=>({...e,position:e.position.slice(),age:now-e.time,confidence:e.confidence*2**(-(now-e.time)/this.halfLife)}))}
}

// Threat influence over caller-supplied sample points, not a visibility or damage model.
// Occlusion/reachability may be encoded as an explicit multiplier by the adapter.
export function threatField(points,threats,{maxChecks=1000000}={}){
 const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 if(!Array.isArray(points)||points.length>100000||!points.every(vec)||!Array.isArray(threats)||threats.length>10000||!Number.isSafeInteger(maxChecks)||maxChecks<1)throw Error("invalid threat query");
 for(const t of threats)if(!vec(t.position)||!Number.isFinite(t.radius)||t.radius<=0||!Number.isFinite(t.strength)||t.strength<0||!Number.isFinite(t.confidence??1)||(t.confidence??1)<0||(t.confidence??1)>1)throw Error("invalid threat");
 const values=[];let checks=0;
 for(const p of points){let value=0;for(const t of threats){
  if(checks>=maxChecks)return {status:"budget",values,checks};
  checks++;const d=Math.hypot(...p.map((x,i)=>x-t.position[i]));
  if(d<t.radius)value+=t.strength*(t.confidence??1)*(1-d/t.radius)**2;
 }values.push(value)}
 return {status:"complete",values,checks};
}
