import {writeFileSync} from 'node:fs';
import {createGeologyNoise} from '../lib/geology-noise.mjs';
import {seedPlates,plateFields,advancePlates} from '../lib/tectonic-plates.mjs';
import {geologicalStep} from '../lib/geological-evolution.mjs';
import {selectGeologicalEpochs,geologyMetrics} from '../lib/geological-epochs.mjs';
import {classifyLithology} from '../lib/lithology-rules.mjs';
import {formDeposits} from '../lib/mineral-formation.mjs';
import {drainage} from '../lib/drainage.mjs';
import {transportPlacer} from '../lib/placer-transport.mjs';

const [mode='tectonic',seedArg='17',out='geology-example.json']=process.argv.slice(2),seed=Number(seedArg),width=64,height=40;
if(!['noise','tectonic','hybrid'].includes(mode)||!Number.isSafeInteger(seed))throw Error('usage: node examples/geology-world.mjs noise|tectonic|hybrid SEED OUTPUT');
const noise=createGeologyNoise({seed,frequency:.08,relief:2000}),fast=noise.lattice({width,height}).fields;
let fields=fast,selection=null;
if(mode!=='noise'){
 const domain=seedPlates({width,height,count:12,seed,wrapX:false,speed:.8});
 const initial={domain,fields:geologicalStep({...domain,fields:plateFields(domain),dt:0})};
 const criteria=[{id:'landFraction',min:.25,max:.65,tolerance:.4,weight:3,required:true},{id:'mountainFraction',min:.02,max:.22,tolerance:.12,weight:2,required:true},{id:'coastFraction',min:.04,max:.22,tolerance:.12,weight:2},{id:'strain',min:.03,max:.25,tolerance:.15,weight:1}];
 selection=selectGeologicalEpochs({initial,step:s=>{const domain=advancePlates(s.domain,5);return {domain,fields:geologicalStep({...domain,fields:plateFields(domain),previous:s.fields,dt:5,upliftRate:40,relaxation:.01})}},measure:s=>geologyMetrics({...s.domain,fields:s.fields,mountainHeight:250}),criteria,maxSteps:60,interval:3,retain:4,minScore:.94});
 fields=selection.epochs[0].state.fields;
 if(mode==='hybrid')fields={...fields,elevation:Float64Array.from(fields.elevation,(v,i)=>v+fast.elevation[i]*.2),composition:fast.composition};
}
const metrics=geologyMetrics({width,height,fields,mountainHeight:250});
const samples=Array.from({length:width*height},(_,i)=>({heat:fields.heat[i],strain:fields.strain[i],composition:fields.composition[i],sediment:fields.sediment[i]}));
const lithology=classifyLithology({samples,fallback:'mixed',rules:[{id:'igneous',rock:'igneous',conditions:[{field:'heat',min:.4,max:1}]},{id:'sedimentary',rock:'sedimentary',conditions:[{field:'sediment',min:.2,max:1}]}]});
const sites=samples.map((s,i)=>({id:String(i),at:[i%width,fields.elevation[i],Math.floor(i/width)],rock:lithology.rocks[i],fields:s}));
const formation=formDeposits({seed,sites,rules:[{id:'hydrothermal',resource:'metal',chance:.12,grade:[.005,.04],volume:[10,100],conditions:[{field:'heat',min:.2,max:1},{field:'strain',min:.05,max:1}]},{id:'sedimentary',resource:'salt',chance:.06,grade:[.2,.6],volume:[10,200],rocks:['sedimentary'],conditions:[]}]});
const hydro=drainage({width,height,elevation:[...fields.elevation]});
const source=new Float64Array(width*height);for(const d of formation.deposits)if(d.resource==='metal')source[Number(d.site)]+=d.quantity;
const placer=transportPlacer({receiver:hydro.receiver,source,capture:new Float64Array(source.length).fill(.1)});
const result={version:1,mode,seed,width,height,metrics,selection:selection&&{status:selection.status,steps:selection.steps,epochs:selection.epochs.map(({step,score,metrics,missingRequired})=>({step,score,metrics,missingRequired}))},fields,lithology:lithology.rocks,deposits:formation.deposits,placer};
writeFileSync(out,JSON.stringify(result,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v));
console.log(JSON.stringify({mode,seed,metrics,selection:result.selection,deposits:formation.deposits.length,placerResidual:placer.residual,output:out}));
