import {planDynamicContactSupport} from "../lib/dynamic-contact-support.mjs";
import {contactFrictionRays} from "../lib/contact-wrench-support.mjs";
import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
export function createContactLoadFixture(){
 const center=[0,2,0],directions=contactFrictionRays({normal:[0,1,0],friction:.5});
 const contacts=[{id:"left",position:[-.3,1.5,0],maxForce:20,directions},{id:"right",position:[.3,1.5,0],maxForce:20,directions}];
 const result=planDynamicContactSupport({center,velocity:[0,0,0],targetCenter:center,mass:2,contacts,tolerance:.0001});
 if(result.status!=="complete")throw Error("contact load fixture");
 return {version:1,center,mass:2,loads:result.loads};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==3)throw Error("usage: node examples/consolidated-contact-loads.mjs output.json");
 writeFileSync(process.argv[2],JSON.stringify(createContactLoadFixture()));
}
