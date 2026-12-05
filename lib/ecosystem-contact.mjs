import {diseaseStep} from "./ecosystem-disease.mjs";
// Directed local contact graph. Transmission from opening infected fractions,
// no within-tick cascade, and imported infection is explicit.
export function contactDiseaseStep({sites,contacts}){
 if(!Array.isArray(sites)||sites.length>1000000||!Array.isArray(contacts)||contacts.length>2000000)throw Error("invalid contact network");
 const n=sites.length,miss=new Float64Array(n).fill(1),seen=new Set();
 for(const s of sites){diseaseStep(s)}
 for(const e of contacts){if(!e||![e.from,e.to].every(i=>Number.isInteger(i)&&i>=0&&i<n)||e.from===e.to||!Number.isFinite(e.probability)||e.probability<0||e.probability>1)throw Error("invalid contact");const k=e.from+":"+e.to;if(seen.has(k))throw Error("duplicate contact");seen.add(k);const s=sites[e.from],total=s.susceptible+s.infected+s.recovered;miss[e.to]*=1-(total?e.probability*s.infected/total:0)}
 return sites.map((s,i)=>diseaseStep({...s,externalExposure:1-miss[i]*(1-(s.externalExposure??0))}));
}
