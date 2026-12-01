// Cover/root structure modifies rainfall interception and erosion resistance.
// These are bounded configurable gameplay coefficients, not measured geology.
export function habitatFeedback({leafArea,rootMass,litter,waterDepth,rootScale=1,litterScale=1,leafScale=1}){
 const ok=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(![leafArea,rootMass,litter,waterDepth,rootScale,litterScale,leafScale].every(ok))throw Error("invalid habitat feedback");
 const cover=-Math.expm1(-leafArea*leafScale),roots=-Math.expm1(-rootMass*rootScale),mulch=-Math.expm1(-litter*litterScale);
 return {cover,rootBinding:roots,erosionMultiplier:(1-.8*roots)*(1-.5*mulch)*(1-.3*cover),evaporationMultiplier:1-.65*cover,infiltrationMultiplier:.5+.5*roots,refuge:1-(1-cover)*(1-mulch),aquatic:waterDepth>0,wetness:waterDepth/(1+waterDepth)};
}
