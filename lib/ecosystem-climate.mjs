// Explicit seasonal climate forcing with altitude and latitude corrections.
// A deterministic game climate envelope, not an atmospheric circulation model.
export function climateAt({day,yearLength=365,latitude,elevation,meanTemperature=18,seasonAmplitude=12,lapseRate=.0065,annualRain=365,rainSeasonality=.5,rainPhase=0}){
 if(![day,yearLength,latitude,elevation,meanTemperature,seasonAmplitude,lapseRate,annualRain,rainSeasonality,rainPhase].every(Number.isFinite)||yearLength<=0||Math.abs(latitude)>90||seasonAmplitude<0||lapseRate<0||annualRain<0||rainSeasonality<0||rainSeasonality>1)throw Error("invalid climate");
 const phase=2*Math.PI*((day%yearLength+yearLength)%yearLength)/yearLength,hemisphere=latitude>=0?1:-1,lat=Math.abs(latitude)/90;
 const temperature=meanTemperature-lapseRate*elevation-30*lat-seasonAmplitude*lat*hemisphere*Math.cos(phase);
 const precipitation=annualRain/yearLength*(1+rainSeasonality*Math.cos(phase-rainPhase));
 const light=Math.max(0,Math.min(1,.65-.3*lat-.3*lat*hemisphere*Math.cos(phase)));
 return {temperature,precipitation,light};
}
