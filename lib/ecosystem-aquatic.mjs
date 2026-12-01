import {dietStep} from "./ecosystem-diet.mjs";
// One habitat, nutrient-equivalent biomass and separate oxygen units.
// Rates are fractions per caller-selected tick, not calibrated daily rates.
const keys=["nutrients","algae","plants","invertebrates","fish","predators","detritus"];
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,ratio=v=>qty(v)&&v<=1;
export function aquaticHabitatStep({stock,depth,light=1,temperature=20,oxygenCapacity=10,reaeration=.2,growthRate=.2,decomposition=.12,oxygenPerGrowth=.5,oxygenPerDecay=1,oxygenPerAnimal=.08,minimumOxygen=2,producerCapacity=1e12}){
 if(!stock||!keys.every(k=>qty(stock[k]))||!qty(stock.oxygen)||!qty(depth)||!ratio(light)||!Number.isFinite(temperature)||!qty(oxygenCapacity)||!ratio(reaeration)||!ratio(growthRate)||!ratio(decomposition)||![oxygenPerGrowth,oxygenPerDecay,oxygenPerAnimal,minimumOxygen,producerCapacity].every(qty))throw Error("invalid aquatic habitat");
 const s=Object.fromEntries([...keys,"oxygen"].map(k=>[k,stock[k]])),before=keys.reduce((a,k)=>a+s[k],0),openingOxygen=s.oxygen;
 const wet=depth>0,capacity=wet?oxygenCapacity:0,thermal=Math.max(0,Math.min(1,(temperature+2)/22,(40-temperature)/15));
 // Drying and reduced capacity release oxygen explicitly; no negative stock.
 const vented=Math.max(0,s.oxygen-capacity);s.oxygen-=vented;
 const aerated=(capacity-s.oxygen)*reaeration;s.oxygen+=aerated;
 const shade=light*Math.exp(-Math.min(50,s.algae/(1+depth)*.15));
 const a=wet?s.algae*growthRate*light*thermal:0,p=wet?s.plants*growthRate*.6*shade*thermal:0,total=a+p,scale=total?Math.min(1,s.nutrients/total,Math.max(0,producerCapacity-s.algae-s.plants)/total):0;
 const growth=(a+p)*scale;s.algae+=a*scale;s.plants+=p*scale;s.nutrients-=growth;
 const production=growth*oxygenPerGrowth,photosynthetic=Math.min(capacity-s.oxygen,production);s.oxygen+=photosynthetic;
 const food=dietStep({biomass:[s.algae,s.plants,s.invertebrates,s.fish,s.predators,s.detritus],consumers:[{id:2,maxIntake:wet?.25:0,halfSaturation:1},{id:3,maxIntake:wet?.18:0,halfSaturation:1},{id:4,maxIntake:wet?.12:0,halfSaturation:1}],links:[{prey:0,predator:2,efficiency:.4},{prey:5,predator:2,preference:.35,efficiency:.3},{prey:2,predator:3,efficiency:.5},{prey:1,predator:3,preference:.2,efficiency:.3},{prey:3,predator:4,efficiency:.5}]});
 [s.algae,s.plants,s.invertebrates,s.fish,s.predators,s.detritus]=food.biomass;s.detritus+=food.waste;
 const animal=s.invertebrates+s.fish+s.predators,demand=wet?animal*oxygenPerAnimal:0,respired=Math.min(s.oxygen,demand);s.oxygen-=respired;
 const stress=wet?Math.max(minimumOxygen?1-Math.min(1,s.oxygen/minimumOxygen):0,demand?1-respired/demand:0):1;
 let deaths=0;
 for(const k of ["algae","plants","invertebrates","fish","predators"]){const livingPlant=k==="algae"||k==="plants",rate=wet?(livingPlant?.025:.02+.4*stress):livingPlant?.25:.75,dead=s[k]*rate;s[k]-=dead;s.detritus+=dead;deaths+=dead}
 const wanted=wet?s.detritus*decomposition*thermal:0,decayed=Math.min(wanted,oxygenPerDecay?s.oxygen/oxygenPerDecay:wanted),decayOxygen=decayed*oxygenPerDecay;
 s.oxygen-=decayOxygen;s.detritus-=decayed;s.nutrients+=decayed;
 return {stock:s,growth,deaths,stress,decayed,oxygen:{aerated,photosynthetic,vented,respired,decay:decayOxygen,residual:openingOxygen+aerated+photosynthetic-vented-respired-decayOxygen-s.oxygen},residual:before-keys.reduce((a,k)=>a+s[k],0)};
}
