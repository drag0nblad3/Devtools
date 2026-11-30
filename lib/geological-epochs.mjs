// Select geological epochs by explicit objectives and a hard work budget.
// Caller supplies pure step(state) and measure(state); no hidden retries.
export function selectGeologicalEpochs({initial,step,measure,criteria,maxSteps=100,interval=5,retain=5,minScore=.8}){
 if(typeof step!=="function"||typeof measure!=="function"||!Array.isArray(criteria)||!criteria.length||criteria.length>64||!Number.isSafeInteger(maxSteps)||maxSteps<0||maxSteps>10000||!Number.isInteger(interval)||interval<1||!Number.isInteger(retain)||retain<1||retain>32||!Number.isFinite(minScore)||minScore<0||minScore>1)throw Error("invalid epoch selection");
 const ids=new Set();
 for(const c of criteria){if(!c||typeof c.id!=="string"||!c.id||ids.has(c.id)||![c.min,c.max,c.tolerance,c.weight].every(Number.isFinite)||c.min>c.max||c.tolerance<=0||c.weight<=0||c.weight>1e9||typeof(c.required??false)!=="boolean")throw Error("invalid epoch criterion");ids.add(c.id)}
 let state=initial,steps=0,checks=0;const epochs=[],weight=criteria.reduce((s,c)=>s+c.weight,0);
 function evaluate(){
  const raw=measure(state),metrics={},scores={},missingRequired=[];let total=0;
  for(const c of criteria){const v=raw?.[c.id];if(!Number.isFinite(v))throw Error("invalid epoch metric "+c.id);
   const score=Math.max(0,1-Math.max(c.min-v,v-c.max,0)/c.tolerance);
   if(c.required&&(v<c.min||v>c.max))missingRequired.push(c.id);
   Object.defineProperty(metrics,c.id,{value:v,enumerable:true});Object.defineProperty(scores,c.id,{value:score,enumerable:true});total+=score*c.weight}
  const score=total/weight;checks++;
  const epoch={step:steps,score,metrics,scores,missingRequired,state:structuredClone(state)};
  epochs.push(epoch);epochs.sort((a,b)=>a.missingRequired.length-b.missingRequired.length||b.score-a.score||a.step-b.step);if(epochs.length>retain)epochs.pop();
  return missingRequired.length===0&&score>=minScore;
 }
 if(evaluate())return {status:"target",steps,checks,epochs};
 while(steps<maxSteps){state=step(state);steps++;if((steps%interval===0||steps===maxSteps)&&evaluate())return {status:"target",steps,checks,epochs}}
 return {status:"budget",steps,checks,epochs};
}
// Compact world descriptors usable by either geology backend.
export function geologyMetrics({width,height,fields,wrapX=false,seaLevel=0,mountainHeight=500}){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||n>1000000||typeof wrapX!=="boolean"||!Number.isFinite(seaLevel)||!Number.isFinite(mountainHeight)||mountainHeight<=seaLevel)throw Error("invalid geology metrics");
 for(const key of ["elevation","strain","heat","composition","orePotential"]){if(fields?.[key]?.length!==n)throw Error("missing metric field");for(const v of fields[key])if(!Number.isFinite(v)||Math.abs(v)>1e12)throw Error("invalid metric field")}
 let land=0,mountains=0,coast=0,links=0,roughness=0,heat=0,strain=0,ore=0;const rocks=new Uint8Array(10);
 function edge(i,j){links++;if((fields.elevation[i]>seaLevel)!==(fields.elevation[j]>seaLevel))coast++;roughness+=Math.abs(fields.elevation[i]-fields.elevation[j])}
 for(let i=0;i<n;i++){const x=i%width,y=Math.floor(i/width),h=fields.elevation[i];if(h>seaLevel)land++;if(h>=mountainHeight)mountains++;heat+=fields.heat[i];strain+=fields.strain[i];ore+=fields.orePotential[i];rocks[Math.min(9,Math.max(0,Math.floor(fields.composition[i]*10)))]=1;
  if(x+1<width)edge(i,i+1);else if(wrapX&&width>2)edge(i,y*width);if(y+1<height)edge(i,i+width);
 }
 return {landFraction:land/n,mountainFraction:mountains/n,coastFraction:links?coast/links:0,roughness:links?roughness/links:0,heat:heat/n,strain:strain/n,orePotential:ore/n,compositionDiversity:rocks.reduce((a,b)=>a+b,0)/10};
}
