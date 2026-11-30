// Immutable local stratigraphic column. Layers bottom to top; heights in
// world units, event ages monotonically increase toward the present.
export function evolveColumn({base=0,layers=[],events,maxLayers=1024}){
 if(!Number.isFinite(base)||Math.abs(base)>1e12||!Array.isArray(layers)||!Array.isArray(events)||events.length>10000||!Number.isInteger(maxLayers)||maxLayers<1||maxLayers>10000||layers.length>maxLayers)throw Error("invalid stratigraphy");
 const rock=v=>typeof v==="string"&&v.length>0&&v.length<=128;
 const amount=v=>Number.isFinite(v)&&v>=0&&v<=1e9;
 let last=-Infinity;
 const stack=layers.map(l=>{
  if(!l||!rock(l.rock)||!amount(l.thickness)||l.thickness===0||!Number.isFinite(l.age)||l.age<last)throw Error("invalid layer");last=l.age;
  return {...l};
 });
 let deposited=0,eroded=0,compacted=0,metamorphosed=0,applied=0;
 for(const e of events){
  if(!e||!Number.isFinite(e.age)||e.age<last)throw Error("invalid event age");last=e.age;
  if(e.kind==="deposit"){
   if(!rock(e.rock)||!amount(e.thickness)||e.thickness===0)throw Error("invalid deposition");
   if(stack.length>=maxLayers)return result("budget");
   stack.push({rock:e.rock,thickness:e.thickness,age:e.age});deposited+=e.thickness;
  }else if(e.kind==="erode"){
   if(!amount(e.thickness))throw Error("invalid erosion");let remaining=e.thickness;
   while(remaining>0&&stack.length){const l=stack.at(-1),cut=Math.min(remaining,l.thickness);remaining-=cut;l.thickness-=cut;eroded+=cut;if(l.thickness===0)stack.pop()}
  }else if(e.kind==="compact"){
   if(!rock(e.rock)||!Number.isFinite(e.factor)||e.factor<=0||e.factor>1)throw Error("invalid compaction");
   for(const l of stack)if(l.rock===e.rock){const t=l.thickness*e.factor;if(t<=0)throw Error("compaction underflow");compacted+=l.thickness-t;l.thickness=t}
  }else if(e.kind==="metamorphose"){
   if(!rock(e.from)||!rock(e.to)||!amount(e.minBurial))throw Error("invalid metamorphism");
   let burial=0;for(let i=stack.length-1;i>=0;i--){const l=stack[i];if(l.rock===e.from&&burial>=e.minBurial){l.rock=e.to;l.metamorphicAge=e.age;metamorphosed+=l.thickness}burial+=l.thickness}
  }else if(e.kind==="uplift"){
   if(!Number.isFinite(e.offset)||Math.abs(e.offset)>1e9)throw Error("invalid uplift");base+=e.offset;
  }else throw Error("unknown stratigraphic event");
  applied++;
 }
 return result("complete");
 function result(status){
  let h=base;const intervals=stack.map(l=>{const bottom=h;h+=l.thickness;if(!Number.isFinite(h)||h<=bottom)throw Error("layer precision exhausted");return {...l,bottom,top:h}});
  return {status,base,surface:h,layers:intervals,deposited,eroded,compacted,metamorphosed,applied};
 }
}
export function sampleColumn(column,elevation){
 if(!Number.isFinite(elevation)||!Array.isArray(column?.layers))throw Error("invalid column query");
 return column.layers.find(l=>elevation>=l.bottom&&elevation<l.top)??null;
}
