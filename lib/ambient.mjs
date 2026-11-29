// Periodic, original audio textures. A continuous periodic function is sampled
// on [0,T); the endpoint is deliberately not duplicated in the WAV.
export function ambientLoop(spec={}){
 const {kind="wind",seed=1,duration=4,sampleRate=24000,peak=.65}=spec;
 if(!["wind","water","machine"].includes(kind)||!Number.isSafeInteger(seed)||!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>48000||!Number.isFinite(duration)||duration<1||duration>10||!Number.isFinite(peak)||peak<=0||peak>1)throw Error("invalid ambient settings");
 const n=Math.round(duration*sampleRate),T=n/sampleRate;
 const rng={x:seed>>>0,next(){this.x=(Math.imul(this.x,1664525)+1013904223)>>>0;return this.x/4294967296}};
 const tau=2*Math.PI;
 // Periodic noise represented as a wrapped lattice with smooth interpolation.
 // At high lattice rates the spectral image is not strictly band-limited;
 // restrict the rate to well below Nyquist.
 const layer=(hz)=>{
  const count=Math.max(2,Math.min(Math.floor(n/8),Math.round(hz*T)));
  const values=Float64Array.from({length:count},()=>rng.next()*2-1);
  return p=>{const x=((p%1)+1)%1*count,i=Math.floor(x),f=x-i,t=f*f*f*(f*(f*6-15)+10);return values[i%count]*(1-t)+values[(i+1)%count]*t;};
 };
 const slow=layer(.75),mid=layer(5),low=layer(kind==="machine"?70:45),body=layer(kind==="water"?240:130),fine=layer(kind==="water"?1200:680);
 const oscillators=(kind==="machine"?[47,94,141,187]:[19,33,61]).map((hz,i)=>({cycles:Math.max(1,Math.round(hz*T)),phase:rng.next()*tau,gain:1/(i+1)}));
 const raw=p=>{
  const mod=.65+.28*slow(p)+.07*mid(p);
  if(kind==="wind")return mod*(.46*low(p)+.28*body(p)+.09*fine(p));
  if(kind==="water")return (.55+.25*mid(p)+.18*slow(p))*(.12*low(p)+.48*body(p)+.3*fine(p));
  const hum=oscillators.reduce((s,o)=>s+Math.sin(tau*o.cycles*p+o.phase)*o.gain,0);
  return (.7+.18*slow(p))*(hum*.21+low(p)*.15+body(p)*.07+fine(p)*.025);
 };
 const samples=new Float32Array(n);let sum=0;
 for(let i=0;i<n;i++){samples[i]=raw(i/n);sum+=samples[i]}
 const dc=sum/n;let actual=0;for(let i=0;i<n;i++){samples[i]-=dc;actual=Math.max(actual,Math.abs(samples[i]))}
 const gain=actual>0?Math.min(1,peak/actual):1;
 let finalPeak=0,energy=0,maxAdjacent=0;
 for(let i=0;i<n;i++){samples[i]*=gain;finalPeak=Math.max(finalPeak,Math.abs(samples[i]));energy+=samples[i]*samples[i];if(i)maxAdjacent=Math.max(maxAdjacent,Math.abs(samples[i]-samples[i-1]))}
 const seam=Math.abs(samples[0]-samples[n-1]);
 return {samples,sampleRate,duration:T,peak:finalPeak,rms:Math.sqrt(energy/n),seamDelta:seam,maxAdjacentDelta:maxAdjacent,periodicEndpointError:Math.abs(raw(0)-raw(1))*gain,kind,seed};
}
