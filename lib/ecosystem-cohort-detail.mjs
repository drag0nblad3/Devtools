// Exact count and stock transfer between aggregated and individual simulation.
// Consumer supplies stable IDs and traits; no creation of new authority stock.
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
export function promoteCohort({cohort,ids,maxIndividuals=10000}){
 if(!cohort||!Number.isSafeInteger(cohort.count)||cohort.count<0||!qty(cohort.mass)||!qty(cohort.energy)||(!cohort.count&&(cohort.mass||cohort.energy))||!Array.isArray(ids)||!Number.isSafeInteger(maxIndividuals)||maxIndividuals<0||ids.length>maxIndividuals||ids.length>cohort.count||ids.some(id=>typeof id!=="string"||!id)||new Set(ids).size!==ids.length)throw Error("invalid promotion");
 const count=ids.length,m=cohort.count?cohort.mass/cohort.count:0,e=cohort.count?cohort.energy/cohort.count:0;
 return {cohort:{...cohort,count:cohort.count-count,mass:count===cohort.count?0:cohort.mass-m*count,energy:count===cohort.count?0:cohort.energy-e*count},individuals:ids.map(id=>({id,mass:m,energy:e}))};
}
export function demoteCohort({cohort,individuals}){
 if(!cohort||!Number.isSafeInteger(cohort.count)||cohort.count<0||!qty(cohort.mass)||!qty(cohort.energy)||(!cohort.count&&(cohort.mass||cohort.energy))||!Array.isArray(individuals)||individuals.length>1000000||!Number.isSafeInteger(cohort.count+individuals.length))throw Error("invalid demotion");
 const seen=new Set();let mass=cohort.mass,energy=cohort.energy;
 for(const a of individuals){if(!a||typeof a.id!=="string"||!a.id||seen.has(a.id)||!qty(a.mass)||!qty(a.energy))throw Error("invalid individual");seen.add(a.id);mass+=a.mass;energy+=a.energy}
 if(!qty(mass)||!qty(energy))throw Error("cohort overflow");
 return {...cohort,count:cohort.count+individuals.length,mass,energy};
}
