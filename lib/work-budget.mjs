// Deterministic weighted deficit round-robin for resumable work.
// A callback consumes an explicitly reported count of abstract work units.
const pos=v=>Number.isSafeInteger(v)&&v>0;
export class WorkBudget {
 #jobs=new Map();#queue=[];#head=0;#running=false;
 constructor({capacity=10000,quantum=16,maxCredit=1024}={}){
  if(![capacity,quantum,maxCredit].every(pos)||capacity>100000||quantum>maxCredit)throw Error("invalid budget settings");
  this.capacity=capacity;this.quantum=quantum;this.maxCredit=maxCredit
 }
 add(id,step,{weight=1}={}){
  if(this.#running||typeof id!=="string"||!id||typeof step!=="function"||!pos(weight)||weight>100||this.#jobs.has(id))throw Error("invalid job");
  if(this.#jobs.size>=this.capacity)return false;
  const j={id,step,weight,credit:0};this.#jobs.set(id,j);this.#queue.push(j);return true
 }
 cancel(id){if(this.#running)throw Error("scheduler running");return this.#jobs.delete(id)}
 #compact(){if(this.#head>1024&&this.#head*2>=this.#queue.length){this.#queue=this.#queue.slice(this.#head);this.#head=0}}
 run(budget,{maxCalls=10000}={}){
  if(this.#running||!pos(budget)||!pos(maxCalls))throw Error("invalid work budget");
  this.#running=true;let used=0,calls=0;const completed=[],failed=[];
  try{while(used<budget&&calls<maxCalls&&this.#jobs.size){
   const j=this.#queue[this.#head++];if(this.#jobs.get(j.id)!==j){this.#compact();continue}
   // Carry remaining credit if the global budget interrupted this turn.
   if(j.credit===0)j.credit=Math.min(this.maxCredit,this.quantum*j.weight);
   const grant=Math.min(j.credit,budget-used);calls++;
   try{
    const r=j.step(grant);
    if(!r||!Number.isSafeInteger(r.used)||r.used<0||r.used>grant||typeof r.done!=="boolean"||r.used===0&&!r.done)throw Error("invalid work receipt");
    used+=r.used;j.credit-=r.used;
    if(r.done){this.#jobs.delete(j.id);completed.push(j.id)}
    else if(j.credit>0&&used===budget){this.#head--;break}
    else{if(j.credit>0)j.credit=0;this.#queue.push(j)}
   }catch(e){this.#jobs.delete(j.id);failed.push({id:j.id,message:String(e?.message??e).slice(0,200)})}
   this.#compact()
  }}finally{this.#running=false}
  if(!this.#jobs.size){this.#queue=[];this.#head=0}
  else if(this.#queue.length-this.#head>this.capacity*2){this.#queue=this.#queue.slice(this.#head).filter(j=>this.#jobs.get(j.id)===j);this.#head=0}
  return {used,calls,pending:this.#jobs.size,completed,failed}
 }
}
// Feedback controller for caller-observed timings; explicitly nondeterministic when real time is input.
export class AdaptiveBudget{
 #value;#average=null;#streak=0;
 constructor({initial=100,min=1,max=10000,targetMs=4,alpha=.2,deadband=.15,upAfter=4,maxChange=.2}={}){
  if(![initial,min,max,upAfter].every(pos)||min>initial||initial>max||![targetMs,alpha,deadband,maxChange].every(Number.isFinite)||targetMs<=0||alpha<=0||alpha>1||deadband<0||deadband>=1||maxChange<=0||maxChange>1)throw Error("invalid adaptive budget");
  Object.assign(this,{min,max,targetMs,alpha,deadband,upAfter,maxChange});this.#value=initial
 }
 get value(){return this.#value}
 observe(ms,{saturated=true}={}){
  if(!Number.isFinite(ms)||ms<0||typeof saturated!=="boolean")throw Error("invalid timing");
  this.#average=this.#average===null?ms:this.#average+this.alpha*(ms-this.#average);
  const ratio=this.#average/this.targetMs;
  if(ratio>1+this.deadband){this.#streak=0;this.#value=Math.max(this.min,this.#value-Math.max(1,Math.floor(this.#value*this.maxChange)))}
  else if(ratio<1-this.deadband&&saturated){if(++this.#streak>=this.upAfter){this.#value=Math.min(this.max,this.#value+Math.max(1,Math.floor(this.#value*this.maxChange)));this.#streak=0}}
  else this.#streak=0;
  return {budget:this.#value,averageMs:this.#average}
 }
}
