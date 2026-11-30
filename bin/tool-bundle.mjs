import {planToolBundle} from "../lib/tool-bundle.mjs";
try{
 const [root,destination,...tools]=process.argv.slice(2);
 if(!root||!destination||!tools.length)throw Error("Usage: tool-bundle.mjs DEVTOOLS_ROOT DESTINATION_OR_DASH ROOT_FILE...");
 console.log(JSON.stringify(planToolBundle(root,tools,{destination:destination==="-"?null:destination}),null,2));
}catch(e){console.error(e.message);process.exitCode=1}
