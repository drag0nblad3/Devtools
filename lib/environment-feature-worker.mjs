import {createGeologyNoise} from "./geology-noise.mjs";
import {generationStream} from "./generation-seeds.mjs";
// Deterministic global-cell feature proposals, independent of chunk request order.
// One independent feature draw per cell and type. Consumer owns persistence.
export default function generateEnvironmentFeatures({origin,size,seed,noise={},types,maxCells=100000}){
 if(!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isSafeInteger)||!Array.isArray(size)||size.length!==2||!size.every(v=>Number.isSafeInteger(v)&&v>0)||!Number.isSafeInteger(seed)||!Array.isArray(types)||types.length>64||!Number.isSafeInteger(maxCells)||maxCells<0)throw Error("invalid feature job");
 const cells=size[0]*size[1];if(!Number.isSafeInteger(cells)||cells>maxCells||cells*types.length>1000000)return {status:"budget",features:[]};
 const ids=new Set();for(const t of types){if(!t||typeof t.id!=="string"||!t.id||t.id.length>128||ids.has(t.id)||!Number.isFinite(t.probability)||t.probability<0||t.probability>1||!["elevation","heat","sediment","orePotential","strain","continental","composition","age","uplift"].includes(t.field)||![t.min,t.max].every(Number.isFinite)||t.min>t.max)throw Error("invalid feature type");ids.add(t.id)}
 const field=createGeologyNoise({...noise,seed}),features=[];
 for(let y=0;y<size[1];y++)for(let x=0;x<size[0];x++){const a=origin[0]+x,b=origin[1]+y,s=field.sample(a,b);for(const t of types){if(s[t.field]<t.min||s[t.field]>t.max)continue;const rng=generationStream(seed,"environment-feature-v1",t.id,a,b);if(rng.next()<t.probability)features.push({id:JSON.stringify([t.id,a,b]),type:t.id,x:a,y:b,elevation:s.elevation,offset:[rng.next(),rng.next()]})}}
 return {status:"complete",features,cells};
}
