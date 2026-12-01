// Explicit detritus-to-mineral conversion, with exported nutrient losses.
// Nutrient-equivalent units; respiration is not represented as nutrient loss.
export function decomposeDetritus({detritus,nutrients,temperature,moisture,rate=.05,leachFraction=0}){
 const ok=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(!ok(detritus)||!ok(nutrients)||!Number.isFinite(temperature)||![moisture,rate,leachFraction].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error("invalid decomposition");
 const activity=Math.max(0,Math.min(1,(temperature+5)/25))*moisture,converted=detritus*rate*activity,leached=(nutrients+converted)*leachFraction;
 return {detritus:detritus-converted,nutrients:nutrients+converted-leached,converted,leached,residual:detritus+nutrients-(detritus-converted)-(nutrients+converted-leached)-leached};
}
