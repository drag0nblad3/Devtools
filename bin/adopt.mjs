import {listProfiles,planProfile} from "../lib/adoption-profiles.mjs";
import {listToolkitProfiles,planRecommendedAdoption} from "../lib/toolkit-adoption-advisor.mjs";
try{
 const [command,root,id,mode="native",destination="-",revision="-",...extra]=process.argv.slice(2);
 if(command==="list"&&!root)console.log(JSON.stringify(listProfiles(),null,2));
 else if(command==="list-all"&&!root)console.log(JSON.stringify(listToolkitProfiles(),null,2));
 else if(command==="plan-any"&&root&&id&&!extra.length)console.log(JSON.stringify(planRecommendedAdoption(root,id,{mode,destination:destination==="-"?null:destination,revision:revision==="-"?null:revision}),null,2));
 else if(command==="plan"&&root&&id&&!extra.length)console.log(JSON.stringify(planProfile(root,id,{mode,destination:destination==="-"?null:destination,revision:revision==="-"?null:revision}),null,2));
 else throw Error("Usage: adopt.mjs list | list-all | plan/plan-any ROOT PROFILE [native|reference|both] [DESTINATION|-] [COMMIT|-]");
}catch(e){console.error(e.message);process.exitCode=1}
