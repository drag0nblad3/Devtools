// Exact Float64 snapshot/delta codec for finite numeric state.
// Runs of adjacent changes are packed; no quantization, implicit compression or hidden I/O.
const int=n=>Number.isSafeInteger(n)&&n>=0;
const valid=a=>a instanceof Float64Array&&a.length<=2000000;
function check(a){if(!valid(a))throw Error("invalid numeric buffer");for(const v of a)if(!Number.isFinite(v))throw Error("nonfinite buffer")}
export function numericPatch(before,after,{base=0,to=base+1,maxRuns=100000}={}){
 if(!int(base)||!int(to)||to<=base||!int(maxRuns)||maxRuns<1||maxRuns>100000)throw Error("invalid numeric revision");
 check(before);check(after);if(before.length!==after.length)throw Error("length mismatch");
 const starts=[],lengths=[],values=[];let changed=0;
 for(let i=0;i<after.length;){
  if(Object.is(before[i],after[i])){i++;continue}
  const start=i;while(i<after.length&&!Object.is(before[i],after[i])){values.push(after[i]);i++;changed++}
  starts.push(start);lengths.push(i-start);
  if(starts.length>maxRuns)return {status:"snapshot_required",base,to,length:after.length,reason:"run_limit"}
 }
 return {status:"delta",base,to,length:after.length,starts:Uint32Array.from(starts),lengths:Uint32Array.from(lengths),values:Float64Array.from(values),changed}
}
export function applyNumericPatch(buffer,revision,patch){
 if(!valid(buffer)||!int(revision)||!patch||patch.status!=="delta"||patch.base!==revision)return {status:"stale_or_invalid",revision};
 const {starts,lengths,values,to,length,changed}=patch;
 if(!int(to)||to<=revision||length!==buffer.length||!(starts instanceof Uint32Array)||!(lengths instanceof Uint32Array)||!valid(values)||starts.length!==lengths.length||starts.length>100000||changed!==values.length)throw Error("invalid patch");
 let end=0,offset=0;
 for(let i=0;i<starts.length;i++){
  if(lengths[i]===0||starts[i]<end||starts[i]+lengths[i]>buffer.length)throw Error("invalid patch run");
  end=starts[i]+lengths[i];offset+=lengths[i];if(offset>values.length)throw Error("invalid patch values")
 }
 if(offset!==values.length)throw Error("invalid patch count");check(values);
 // Copy changed values before writing, including if caller supplied overlapping views.
 const data=values.slice(),positions=starts.slice(),counts=lengths.slice();offset=0;
 for(let i=0;i<positions.length;i++){buffer.set(data.subarray(offset,offset+counts[i]),positions[i]);offset+=counts[i]}
 return {status:"applied",revision:to,changed:values.length}
}
