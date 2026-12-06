import {listProfiles,planProfile} from "./adoption-profiles.mjs";
import {listAdvancedProfiles,planAdvancedProfile} from "./advanced-adoption-profiles.mjs";
import {buildDevelopmentIndex,selectDevelopmentContext} from "./development-index.mjs";
const id=s=>typeof s==="string"&&s.length>0&&s.length<=160;
// Capability keywords are explicit, reviewable hints, not code replacement.
const guide=[
 ["gameplay","rules transactions action effect condition combat inventory crafting",["gameplay-foundations","compiled-mechanics","content-progression"]],
 ["agents","agent ai decision autonomous planning behavior knowledge",["independent-agents","emergent-narrative"]],
 ["navigation","pathfinding path navigation route terrain movement",["tactical-navigation","physical-world","contact-animation"]],
 ["world","procedural generation terrain ecosystem world simulation",["procedural-generation","local-ecology","regional-simulation"]],
 ["economics","economy trade household enterprise logistics society finance",["societal-development","regional-simulation"]],
 ["characters","character skeleton garment skin animation inverse kinematics",["character-realization","contact-animation"]],
 ["presentation","ui interface input camera inventory sheet",["player-presentation","game-interface"]],
 ["audio","audio sound music cue synthesis",["procedural-score","runtime-services"]],
 ["performance","performance profiling budget thread rendering lod",["runtime-diagnostics","adaptive-rendering","threaded-simulation","crowd-presentation"]],
 ["development","playtest regression tuning debug testing orchestration adoption",["development-assurance"]]
];
export function listToolkitProfiles(){
 const general=listProfiles().map(p=>({id:p.id,description:p.description,reference:p.reference,native:p.roots,catalog:"general"}));
 const advanced=listAdvancedProfiles().map(p=>({...p,catalog:"advanced"}));
 const seen=new Set();for(const p of [...general,...advanced]){if(seen.has(p.id))throw Error("duplicate profile ID "+p.id);seen.add(p.id)}
 return [...general,...advanced].sort((a,b)=>a.id<b.id?-1:1);
}
export function recommendToolkitAdoption({files,needs,mode="reference",limit=5}){
 if(!Array.isArray(files)||!Array.isArray(needs)||!needs.length||needs.length>32||needs.some(n=>!id(n))||!["reference","native","both"].includes(mode)||!Number.isSafeInteger(limit)||limit<1||limit>20)throw Error("invalid adoption request");
 const index=buildDevelopmentIndex({files}),catalog=new Map(listToolkitProfiles().map(p=>[p.id,p])),scores=new Map(),evidence=[];
 for(const need of needs){
  const terms=new Set(need.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  const context=selectDevelopmentContext({index,query:need,maxChars:2500,maxFiles:5});
  evidence.push({need,files:context.files.map(f=>({path:f.path,score:f.score,symbols:f.symbols.map(s=>s.name)}))});
  for(const [capability,keywords,profiles] of guide){const score=keywords.split(" ").filter(w=>terms.has(w)).length;if(!score)continue;
   for(const k of profiles){const p=catalog.get(k);if(!p||mode==="reference"&&!p.reference.length||mode==="native"&&!p.native.length||mode==="both"&&!p.reference.length&&!p.native.length)continue;
    const r=scores.get(k)??{id:k,score:0,needs:new Set(),capabilities:new Set()};r.score+=score;r.needs.add(need);r.capabilities.add(capability);scores.set(k,r)}
  }
 }
 const recommendations=[...scores.values()].sort((a,b)=>b.score-a.score||(a.id<b.id?-1:1)).slice(0,limit).map(r=>({...r,needs:[...r.needs],capabilities:[...r.capabilities],catalog:catalog.get(r.id).catalog}));
 return {status:"advisory",mode,indexComplete:index.complete,filesIndexed:index.files.length,evidence,recommendations,unmatchedNeeds:needs.filter(n=>!guide.some(([,words])=>words.split(" ").some(w=>n.toLowerCase().split(/[^a-z0-9]+/).includes(w))))};
}
export function planRecommendedAdoption(root,profile,{mode="reference",destination=null,revision=null}={}){
 const p=listToolkitProfiles().find(p=>p.id===profile);if(!p)throw Error("unknown profile");
 const plan=(p.catalog==="general"?planProfile:planAdvancedProfile)(root,profile,{mode,destination,revision});
 return {...plan,review:plan.files.filter(f=>f.status==="different").map(f=>({path:f.target,reason:"existing file differs; manual reconciliation required"})),automaticInstall:false};
}
