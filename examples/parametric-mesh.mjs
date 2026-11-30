import {sampleParameters,instantiateTemplate} from "../lib/parametric-content.mjs";
import {buildMesh,inspect} from "../lib/geometry.mjs";
const ref=id=>({$parameter:id});
// Abstract original mesh recipe; correlated measurements, not a game asset.
const parameters=[
 {id:"height",kind:"uniform",min:1.2,max:2.2},
 {id:"width",kind:"uniform",min:.35,max:.65},
 {id:"depth",kind:"uniform",min:.25,max:.5},
 {id:"shoulderY",kind:"derived",terms:[{parameter:"height",scale:.7}]},
 {id:"baseWidth",kind:"derived",terms:[{parameter:"width",scale:.6}]},
 {id:"capWidth",kind:"derived",terms:[{parameter:"width",scale:.55}]},
 {id:"capDepth",kind:"derived",terms:[{parameter:"depth",scale:.55}]},
 {id:"shape",kind:"choice",values:[{value:.7},{value:1},{value:1.3}]}
];
const template={segments:16,rings:[
 {y:0,rx:ref("baseWidth"),rz:ref("depth"),exponent:ref("shape")},
 {y:ref("shoulderY"),rx:ref("width"),rz:ref("depth"),exponent:ref("shape")},
 {y:ref("height"),rx:ref("capWidth"),rz:ref("capDepth"),exponent:ref("shape")}
]};
export function parametricMesh(seed){
 const sampled=sampleParameters(parameters,{seed}),recipe=instantiateTemplate(template,sampled);
 const lods=[16,8,4].map(segments=>{const mesh=buildMesh(recipe,segments),report=inspect(mesh);if(!report.ok)throw Error("invalid generated mesh");return {segments,report,mesh}});
 return {recipe,sampled,lods}
}
