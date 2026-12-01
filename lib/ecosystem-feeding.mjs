// Saturating local feeding demand; resolve competing requests separately
// using trophicStep. No prey is sensed or imported from other habitats.
export function encounterFeeding({consumer,prey,maxIntake,halfSaturation}){
 if(![consumer,prey,maxIntake,halfSaturation].every(v=>Number.isFinite(v)&&v>=0&&v<=1e12)||halfSaturation<=0)throw Error("invalid feeding parameters");
 return Math.min(prey,consumer*maxIntake*(prey/(prey+halfSaturation)));
}
