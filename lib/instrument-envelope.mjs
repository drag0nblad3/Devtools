// Seed-independent ADSR amplitude evaluation. Explicit sustain duration
// and release even when the note ends before attack/decay finish.
export function sampleEnvelope({attack,decay,sustain,release,noteDuration,times}){
 const n=x=>Number.isFinite(x)&&x>=0;
 if(![attack,decay,release,noteDuration].every(n)||!n(sustain)||sustain>1||!Array.isArray(times)||times.length>1000000||!times.every(n)||!Number.isFinite(attack+decay)||!Number.isFinite(noteDuration+release))throw Error("invalid envelope");
 const held=t=>attack>0&&t<attack?t/attack:decay>0&&t<attack+decay?1-(1-sustain)*(t-attack)/decay:sustain;
 const peak=held(noteDuration);
 return times.map(t=>t<noteDuration?held(t):release===0||t>=noteDuration+release?0:peak*(1-(t-noteDuration)/release));
}
