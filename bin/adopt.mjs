import {listProfiles,planProfile} from "../lib/adoption-profiles.mjs";
try{
 const [command,root,id,mode="native",destination="-",revision="-",...extra]=process.argv.slice(2);
 if(command==="list"&&!root)console.log(JSON.stringify(listProfiles(),null,2));
 else if(command==="plan"&&root&&id&&!extra.length)console.log(JSON.stringify(planProfile(root,id,{mode,destination:destination==="-"?null:destination,revision:revision==="-"?null:revision}),null,2));
 else throw Error("Usage: adopt.mjs list | plan ROOT PROFILE [native|reference|both] [DESTINATION|-] [COMMIT|-]");
}catch(e){console.error(e.message);process.exitCode=1}
