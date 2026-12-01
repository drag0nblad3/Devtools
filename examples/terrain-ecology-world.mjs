import {createGeologyNoise} from "../lib/geology-noise.mjs";
import {layoutEcologicalTerrain} from "../lib/ecosystem-terrain-layout.mjs";
import {terrainBiomeProfile} from "../lib/ecosystem-terrain-profile.mjs";
import {initialBiomePatch,stepBiomePatch,biomeStockTotal} from "../lib/ecosystem-biome-step.mjs";
import {exchangeBiomeNetwork} from "../lib/ecosystem-biome-network.mjs";
import {ecologicalLandUse,landUseCorridors} from "../lib/ecosystem-land-use.mjs";
// Seeded coarse geography -> climate and habitat graph -> regional ecology.
// Example economics use explicit exported receipts, not a duplicate stock.
export function simulateTerrainEcology({width=20,height=14,seed=17,weeks=104,develop=false}={}){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<3||height<3||width*height>4096||!Number.isSafeInteger(seed)||!Number.isSafeInteger(weeks)||weeks<1||weeks>10000||typeof develop!=="boolean")throw Error("invalid terrain ecology world");
 const noise=createGeologyNoise({seed,frequency:.09,octaves:3,relief:2200});
 // West-edge ocean, continental interior and seeded local relief. Explicit
 // world-shape envelope rather than claiming a realistic plate simulation.
 const elevation=Array.from({length:width*height},(_,i)=>noise.sample(i%width,Math.floor(i/width)).elevation+((i%width)/(width-1)-.35)*650-180);
 const layout=layoutEcologicalTerrain({width,height,elevation,baseRain:9,streamThreshold:24,lakeDepth:15,wetlandDepth:3,coastalDepth:100});
 let patches=layout.cells.map(c=>initialBiomePatch({id:c.id,biome:c.biome})),profiles=new Map(layout.cells.map(c=>[c.id,terrainBiomeProfile({cell:c})]));
 const total=()=>patches.reduce((s,p)=>s+biomeStockTotal(p.stock),0),initial=total();
 const forest=layout.cells.find(c=>c.biome.endsWith("forest")||c.biome==="dry-woodland"),fish=layout.cells.find(c=>c.biome==="freshwater-stream")??layout.cells.find(c=>c.aquatic);
 const pressures=develop&&forest?[{id:forest.id,fragmentation:.6}]:[],edges=landUseCorridors({edges:layout.edges,pressures});
 let exported=0,added=0,maximumResidual=0,maximumWaterResidual=0,maximumOxygenResidual=0,transfer=0,harvested=0;const history=[];
 for(let w=0;w<weeks;w++){
  if(develop)patches=patches.map(p=>{
   if(p.id!==forest?.id&&p.id!==fish?.id)return p;
   const isForest=p.id===forest?.id,pool=isForest?"mature":"fish",r=ecologicalLandUse({patch:p,requests:[{id:"work",pool,quantity:isForest?1:.25,reserve:isForest?5:.4,hoursPerUnit:2,wasteFraction:.15}],hours:2,clearing:isForest&&w===26?.3:0,nutrientInput:isForest?.1:0});
   exported+=r.exported;added+=r.nutrientInput;harvested+=r.receipts[0].taken;return r.patch;
  });
  const updates=patches.map(p=>stepBiomePatch({patch:p,profile:profiles.get(p.id),phase:(w%52)/52}));
  for(const u of updates){maximumWaterResidual=Math.max(maximumWaterResidual,Math.abs(u.metrics.waterResidual??0));maximumOxygenResidual=Math.max(maximumOxygenResidual,Math.abs(u.metrics.oxygenResidual??0));maximumResidual=Math.max(maximumResidual,Math.abs(u.metrics.materialResidual))}
  const r=exchangeBiomeNetwork({updates,edges});patches=r.patches;transfer+=r.transfers.reduce((a,t)=>a+t.amount,0);
  maximumResidual=Math.max(maximumResidual,Math.abs(initial+added-exported-total()),Math.abs(r.residual));
  if(w%52===51||w===weeks-1)history.push({week:w+1,forestCover:updates.find(u=>u.patch.id===forest?.id)?.metrics.cover??null,fish:patches.find(p=>p.id===fish?.id)?.stock.fish??null,exported,added});
 }
 return {seed,weeks,width,height,layout,patches,initial,final:total(),exported,added,harvested,transfer,maximumResidual,maximumWaterResidual,maximumOxygenResidual,history,biomes:Object.fromEntries([...new Set(layout.cells.map(c=>c.biome))].sort().map(b=>[b,layout.cells.filter(c=>c.biome===b).length]))};
}
