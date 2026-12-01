// Synthetic game presets: dimensionless stocks per standardized patch and
// coefficients per reference tick. Not empirical biome climate normals.
// Profiles are detached and editable; no mandatory catalog dependency.
const land=(kind,temperature,season,rain,rainSeason,space,waterCapacity,vegetation)=>({kind,temperature,season,rain,rainSeason,space,waterCapacity,vegetation});
const water=(temperature,season,depth,salinity,oxygenCapacity,reaeration,producerCapacity,thermalRange,vegetation)=>({kind:"aquatic",temperature,season,depth,salinity,oxygenCapacity,reaeration,producerCapacity,thermalRange,vegetation});
const catalog={
 "tropical-forest":land("forest",26,2,10,.25,125,40,{growth:.16,youngMaturation:.09,saplingMaturation:.02,litterDecay:.12,waterScale:1.1,minTemp:12,maxTemp:42}),
 "temperate-forest":land("forest",12,13,5,.3,95,26,{growth:.12,youngMaturation:.08,saplingMaturation:.02,litterDecay:.06,waterScale:1,minTemp:-30,maxTemp:40}),
 "boreal-forest":land("forest",1,18,3,.4,65,24,{growth:.07,youngMaturation:.055,saplingMaturation:.012,litterDecay:.025,waterScale:.8,minTemp:-48,maxTemp:32}),
 "dry-woodland":land("forest",21,7,3,.85,55,18,{growth:.085,youngMaturation:.07,saplingMaturation:.018,litterDecay:.04,waterScale:.65,minTemp:-8,maxTemp:48}),
 "savanna":land("open",24,4,4,.85,75,20,{herbGrowth:.19,shrubGrowth:.09,waterScale:.65,minTemp:5,maxTemp:48,fireSensitivity:.5}),
 "temperate-grassland":land("open",11,15,4,.4,65,24,{herbGrowth:.18,shrubGrowth:.065,waterScale:.9,minTemp:-35,maxTemp:40,fireSensitivity:.65}),
 "mediterranean-scrub":land("open",16,9,3,.85,50,16,{herbGrowth:.10,shrubGrowth:.14,waterScale:.55,minTemp:-10,maxTemp:45,fireSensitivity:.8}),
 "hot-desert":land("open",26,12,.5,.5,22,9,{herbGrowth:.05,shrubGrowth:.08,waterScale:.3,minTemp:-5,maxTemp:55,fireSensitivity:.25}),
 "tundra":land("open",-5,17,1.8,.4,25,17,{herbGrowth:.085,shrubGrowth:.045,waterScale:.6,minTemp:-55,maxTemp:28,fireSensitivity:.3}),
 "alpine-meadow":land("open",3,13,3,.35,35,16,{herbGrowth:.12,shrubGrowth:.045,waterScale:.7,minTemp:-40,maxTemp:30,fireSensitivity:.4}),
 "freshwater-stream":water(12,9,1.4,0,13,.65,40,[-1,15,34],{growthRate:.14,decomposition:.10,feedingScale:1.25}),
 "temperate-lake":water(12,12,6,0,12,.20,80,[-1,18,34],{growthRate:.18,decomposition:.085,feedingScale:1.2}),
 "seasonal-pond":water(18,11,.6,0,9,.23,35,[0,22,42],{growthRate:.23,decomposition:.13,feedingScale:1.2}),
 "freshwater-marsh":water(17,10,.9,0,8,.22,65,[0,23,40],{growthRate:.18,decomposition:.09,feedingScale:1.15}),
 "peat-wetland":water(7,11,.6,0,7,.14,28,[-2,13,30],{growthRate:.08,decomposition:.025,feedingScale:.7}),
 "estuary":water(17,8,2.5,12,10,.45,65,[0,22,40],{growthRate:.2,decomposition:.12,feedingScale:1.3}),
 "salt-marsh":water(18,8,.7,23,8,.3,55,[0,22,42],{growthRate:.15,decomposition:.075,feedingScale:1.1}),
 "coastal-sea":water(20,6,12,34,11,.4,65,[0,23,39],{growthRate:.13,decomposition:.07,feedingScale:1.3}),
 "open-ocean":water(17,5,35,35,10,.22,30,[-2,20,36],{growthRate:.09,decomposition:.055,feedingScale:1.1})
};
export function listEcologicalBiomes(){return Object.keys(catalog).sort()}
export function ecologicalBiome(id){if(!Object.hasOwn(catalog,id))throw Error("unknown ecological biome");return structuredClone(catalog[id])}
export function biomeSeason({profile,phase,drought=0,temperatureOffset=0,rainMultiplier=1,depthMultiplier=1,salinityOffset=0}){
 if(!profile||!["forest","open","aquatic"].includes(profile.kind)||![profile.temperature,profile.season,phase,drought,temperatureOffset,rainMultiplier,depthMultiplier,salinityOffset].every(Number.isFinite)||profile.season<0||drought<0||drought>1||rainMultiplier<0||depthMultiplier<0)throw Error("invalid biome forcing");
 const cycle=Math.cos(2*Math.PI*phase),temperature=profile.temperature-profile.season*cycle+temperatureOffset,light=Math.max(.05,Math.min(1,.65-.25*cycle));
 if(profile.kind==="aquatic"){
  if(![profile.depth,profile.salinity,profile.oxygenCapacity].every(v=>Number.isFinite(v)&&v>=0))throw Error("invalid aquatic climate");
  const depth=Math.max(0,profile.depth*depthMultiplier*(1-drought*(profile.depth<1?.95:.4))-(profile.depth<1?Math.max(0,-cycle)*.25*drought:0));
  const salinity=Math.max(0,profile.salinity+salinityOffset),salinityStress=Math.min(1,Math.abs(salinity-profile.salinity)/Math.max(5,profile.salinity*.75));
  const iceCover=temperature<0?Math.min(1,-temperature/5):0;
  return {temperature,light,depth,salinity,salinityStress,iceCover,oxygenCapacity:depth?Math.max(0,profile.oxygenCapacity*(1-.012*Math.max(0,temperature-profile.temperature))):0};
 }
 if(![profile.rain,profile.rainSeason].every(v=>Number.isFinite(v)&&v>=0)||profile.rainSeason>1)throw Error("invalid land climate");
 return {temperature,light,rain:profile.rain*(1+profile.rainSeason*cycle)*(1-drought)*rainMultiplier,dormancy:Math.max(0,Math.min(1,(5-temperature)/10))};
}
// A transparent coarse classification helper, not a scientific biome map.
export function chooseLandBiome({temperature,rain,elevation=0}){
 if(![temperature,rain,elevation].every(Number.isFinite)||rain<0)throw Error("invalid biome classification");
 if(elevation>=2500&&temperature<10)return "alpine-meadow";
 if(temperature< -2)return "tundra";
 if(rain<1)return "hot-desert";
 if(temperature<6)return rain>=2?"boreal-forest":"tundra";
 if(temperature>=20)return rain>=7?"tropical-forest":rain>=3?"savanna":"dry-woodland";
 if(rain>=4.5)return "temperate-forest";
 return rain>=2.5?"temperate-grassland":"mediterranean-scrub";
}
