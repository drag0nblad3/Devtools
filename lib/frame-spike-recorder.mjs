// Opt-in bounded frame telemetry, using caller-clocked exclusive phase
// durations. No timers, sampling loop, engine hooks or external telemetry.
const qty=v=>Number.isFinite(v)&&v>=0,integer=v=>Number.isSafeInteger(v)&&v>=0;
const label=v=>typeof v==="string"&&v.length>0&&v.length<=100;
const percentile=(a,p)=>a.length?a[Math.max(0,Math.ceil(a.length*p)-1)]:null;
export class FrameSpikeRecorder{
 #ring;#spikes;#count=0;#spikeCount=0;#last=-1;#budget;#maxPhases;
 constructor({capacity=600,spikeCapacity=64,budgetMs=1000/60,maxPhases=64}={}){
  if(![capacity,spikeCapacity,maxPhases].every(v=>integer(v)&&v>0)||capacity>100000||spikeCapacity>10000||maxPhases>256||(capacity+spikeCapacity)*maxPhases>1000000||!qty(budgetMs)||budgetMs===0)throw Error("invalid frame recorder");
  this.#ring=new Array(capacity);this.#spikes=new Array(spikeCapacity);this.#budget=budgetMs;this.#maxPhases=maxPhases;
 }
 record({frame,duration,phases={},context={}}){
  if(!integer(frame)||frame<=this.#last||!qty(duration)||!phases||!context||Object.keys(phases).length>this.#maxPhases||Object.keys(context).length>16||!Object.entries(phases).every(([k,v])=>label(k)&&qty(v))||!Object.entries(context).every(([k,v])=>label(k)&&(typeof v==="boolean"||typeof v==="string"&&v.length<=160||Number.isFinite(v))))throw Error("invalid frame sample");
  const total=Object.values(phases).reduce((a,v)=>a+v,0);if(total>duration+1e-8*Math.max(1,duration))throw Error("overlapping or excessive exclusive phases");
  const sample={frame,duration,phases:{...phases},unattributed:Math.max(0,duration-total),context:{...context}};
  this.#ring[this.#count%this.#ring.length]=sample;this.#count++;this.#last=frame;
  if(duration>this.#budget){this.#spikes[this.#spikeCount%this.#spikes.length]=sample;this.#spikeCount++}
 }
 #ordered(ring,count){const n=Math.min(ring.length,count),start=count-n;return Array.from({length:n},(_,i)=>ring[(start+i)%ring.length])}
 report(){
  const frames=this.#ordered(this.#ring,this.#count),spikes=this.#ordered(this.#spikes,this.#spikeCount),sorted=frames.map(f=>f.duration).sort((a,b)=>a-b),groups=new Map();
  for(const s of spikes){for(const [name,v] of [...Object.entries(s.phases),[null,s.unattributed]]){const g=groups.get(name)??{name,total:0,max:0,spikes:0};g.total+=v;g.max=Math.max(g.max,v);g.spikes++;groups.set(name,g)}}
  return {recorded:this.#count,retained:frames.length,spikesRecorded:this.#spikeCount,spikesRetained:spikes.length,budgetMs:this.#budget,p50:percentile(sorted,.5),p95:percentile(sorted,.95),p99:percentile(sorted,.99),max:sorted.at(-1)??null,overBudgetRecent:frames.filter(f=>f.duration>this.#budget).length,spikePhases:[...groups.values()].sort((a,b)=>b.total-a.total||String(a.name).localeCompare(String(b.name))),spikes:structuredClone(spikes)};
 }
}
