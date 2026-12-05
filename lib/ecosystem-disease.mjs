// Bounded deterministic compartmental disease transition. No spontaneous
// infection; imported exposure is explicit and no same-tick reinfection.
export function diseaseStep({susceptible,infected,recovered,transmission,recovery,mortality,immunityLoss=0,externalExposure=0}){
 if(![susceptible,infected,recovered].every(v=>Number.isFinite(v)&&v>=0&&v<=1e12)||![transmission,recovery,mortality,immunityLoss,externalExposure].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||recovery+mortality>1)throw Error("invalid disease");
 const before=susceptible+infected+recovered,pressure=before?transmission*infected/before:0;
 const newInfections=susceptible*(1-(1-pressure)*(1-externalExposure)),healed=infected*recovery,deaths=infected*mortality,lost=recovered*immunityLoss;
 const s=susceptible-newInfections+lost,i=infected+newInfections-healed-deaths,r=recovered+healed-lost;
 return {susceptible:s,infected:i,recovered:r,newInfections,healed,deaths,residual:before-s-i-r-deaths};
}
