export function synthEffect(spec={}){
 const {sampleRate=24000,duration=.3,seed=1,peak=.85}=spec;
 if(!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>48000||!Number.isFinite(duration)||duration<.02||duration>10||!Number.isSafeInteger(seed)||!Number.isFinite(peak)||peak<=0||peak>1||!Array.isArray(spec.layers)||!spec.layers.length||spec.layers.length>16)throw Error("invalid effect settings");
 const n=Math.round(duration*sampleRate),out=new Float64Array(n);
 const waves=["sine","triangle","square","saw","noise"];
 for(let index=0;index<spec.layers.length;index++){
   const a=spec.layers[index],wave=a.wave??"sine",start=a.start??0,length=a.duration??(duration-start),gain=a.gain??.5,f0=a.frequency??440,f1=a.endFrequency??f0,attack=a.attack??.01,decay=a.decay??0,sustain=a.sustain??1,release=a.release??.03,lowpass=a.lowpass??0,highpass=a.highpass??0;
   if(!waves.includes(wave)||![start,length,gain,f0,f1,attack,decay,sustain,release,lowpass,highpass].every(Number.isFinite)||start<0||length<.002||start+length>duration+1e-9||gain<0||gain>4||f0<=0||f1<=0||Math.max(f0,f1)>=sampleRate*.48||attack<0||decay<0||release<0||attack+decay+release>length+1e-9||sustain<0||sustain>1||lowpass<0||highpass<0||Math.max(lowpass,highpass)>=sampleRate*.49)throw Error("invalid layer "+index);
   const first=Math.round(start*sampleRate),count=Math.min(n-first,Math.round(length*sampleRate));
   let rng=(seed+Math.imul(index+1,1013904223))>>>0,phase=0,lp=0,hp=0,last=0;
   const alpha=lowpass?1-Math.exp(-2*Math.PI*lowpass/sampleRate):1,ha=highpass?Math.exp(-2*Math.PI*highpass/sampleRate):0;
   for(let i=0;i<count;i++){
     const t=i/sampleRate,p=i/Math.max(1,count-1),f=f0*Math.pow(f1/f0,p),angle=phase*2*Math.PI;
     let x=0;
     if(wave==="noise"){rng=(Math.imul(rng,1664525)+1013904223)>>>0;x=rng/2147483648-1;}
     else if(wave==="sine")x=Math.sin(angle);
     else {
       // Band-limited additive harmonics; capped for predictable offline cost.
       const harmonics=Math.min(24,Math.floor(sampleRate*.48/f));
       for(let k=1;k<=harmonics;k++){
         if(wave==="square"&&k%2===1)x+=Math.sin(angle*k)/k;
         if(wave==="triangle"&&k%2===1)x+=((k%4===1)?1:-1)*Math.sin(angle*k)/(k*k);
         if(wave==="saw")x+=((k%2===1)?1:-1)*Math.sin(angle*k)/k;
       }
       x*=wave==="square"?4/Math.PI:wave==="triangle"?8/(Math.PI*Math.PI):2/Math.PI;
     }
     phase=(phase+f/sampleRate)%1;
     lp+=alpha*(x-lp);x=lp;
     if(highpass){hp=ha*(hp+x-last);last=x;x=hp}
     let envelope=1;
     if(t<attack&&attack>0)envelope=t/attack;
     else if(t<attack+decay&&decay>0)envelope=1-(1-sustain)*(t-attack)/decay;
     else envelope=sustain;
     if(release>0&&t>length-release)envelope*=Math.max(0,(length-t)/release);
     // Short safety fades avoid clicks even with zero configured attack/release.
     const guard=Math.max(1,Math.min(Math.round(sampleRate*.002),Math.floor(count/2)));
     envelope*=Math.min(1,i/guard,(count-1-i)/guard);
     out[first+i]+=x*gain*envelope;
   }
 }
 let before=0;for(const x of out)before=Math.max(before,Math.abs(x));
 const scale=before>peak?peak/before:1;
 const samples=new Float32Array(n);let actual=0,sum=0;
 for(let i=0;i<n;i++){samples[i]=out[i]*scale;actual=Math.max(actual,Math.abs(samples[i]));sum+=samples[i]*samples[i];}
 return {samples,sampleRate,duration:n/sampleRate,peak:actual,rms:Math.sqrt(sum/n),gainReduction:scale};
}
