const positive=n=>Number.isSafeInteger(n)&&n>0;
const label=s=>typeof s==="string"&&s.length>0&&s.length<=160;
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
function hash(id){let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);return h>>>0}
// Optional workload fidelity, not authoritative physics or simulation time.
export class SimulationDetail{
 #tiers;#items=new Map();#capacity;#time=0;
 constructor(tiers,{capacity=100000}={}){
  if(!Array.isArray(tiers)||!tiers.length||tiers.length>16||!positive(capacity)||capacity>1000000)throw Error("invalid detail settings");
  const seen=new Set();let prior=-1,priorExit=-1,interval=0;
  this.#tiers=tiers.map((t,i)=>{
   if(!label(t.id)||seen.has(t.id)||!positive(t.interval)||t.interval<interval)throw Error("invalid tier");
   seen.add(t.id);interval=t.interval;
   if(i===tiers.length-1){if(t.enter!==undefined||t.exit!==undefined)throw Error("last tier must be unbounded");return {id:t.id,interval:t.interval}}
   if(!Number.isFinite(t.enter)||!Number.isFinite(t.exit)||t.enter<0||t.enter<=prior||t.exit<t.enter||t.exit<=priorExit)throw Error("invalid detail distance");
   prior=t.enter;priorExit=t.exit;return {id:t.id,enter:t.enter,exit:t.exit,interval:t.interval}
  });
  this.#capacity=capacity
 }
 update(id,position,observers,tick,{critical=false}={}){
  if(!label(id)||!vec(position)||!Array.isArray(observers)||observers.length>64||!observers.every(vec)||!Number.isSafeInteger(tick)||tick<this.#time||typeof critical!=="boolean")throw Error("invalid detail update");
  const old=this.#items.get(id);if(!old&&this.#items.size>=this.#capacity)return {status:"capacity"};
  this.#time=tick;let distance=Infinity;for(const p of observers)distance=Math.min(distance,dist(position,p));
  let level=old?.level??this.#tiers.length-1;
  if(critical)level=0;
  else{
   while(level>0&&distance<=this.#tiers[level-1].enter)level--;
   while(level<this.#tiers.length-1&&distance>this.#tiers[level].exit)level++
  }
  const tier=this.#tiers[level],changed=!old||old.level!==level,phase=hash(id)%tier.interval;
  // Run immediately when promoted or marked critical; ordinary cadence is phase-staggered.
  const due=critical||!!old&&level<old.level||tick%tier.interval===phase;
  const last=old?.last??-1,run=due&&last!==tick;
  this.#items.set(id,{level,last:run?tick:last});
  return {status:"complete",tier:tier.id,level,interval:tier.interval,changed,run,distance:Number.isFinite(distance)?distance:null}
 }
 remove(id){return this.#items.delete(id)}
}
