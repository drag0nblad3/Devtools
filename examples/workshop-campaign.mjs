import {planPacingSequence} from "../lib/pacing-sequence.mjs";
import {generateQuestTemplates} from "../lib/quest-template-generation.mjs";
import {advanceQuestObjectives} from "../lib/quest-objectives.mjs";
import {advanceCampaign} from "../lib/campaign-branches.mjs";
import {auditAdversarialPolicies} from "../lib/adversarial-policy-audit.mjs";
import {findParetoFront} from "../lib/pareto-front.mjs";
export function runWorkshopCampaign({seed=17}={}){
 const beats=[{id:"intro",kind:"explore",intensity:.2,cost:1,requires:[]},{id:"clue",kind:"investigate",intensity:.4,cost:2,requires:["intro"]},{id:"ambush",kind:"combat",intensity:.8,cost:3,requires:["clue"]},{id:"rest",kind:"recovery",intensity:.1,cost:1,requires:["ambush"]},{id:"final",kind:"combat",intensity:1,cost:4,requires:["rest"]},{id:"optional",kind:"combat",intensity:.7,cost:4,requires:["intro"]}];
 const pacing=planPacingSequence({beats,targets:[.2,.4,.8,.1,1],budget:11});
 const slots=[{id:"clue",kind:"search",requires:[]},{id:"ambush",kind:"battle",requires:["clue"]},{id:"final",kind:"battle",requires:["ambush"]}],templates=[{id:"ruins",kind:"search",event:"find",goal:1,weight:3,when:{ruins:true}},{id:"archive",kind:"search",event:"read",goal:2,weight:1,when:{}},{id:"battle",kind:"battle",event:"win",goal:1,weight:1,when:{}}];
 const quest=generateQuestTemplates({slots,templates,facts:{ruins:true},seed});
 const progress=advanceQuestObjectives({objectives:quest.objectives,events:quest.objectives.map((o,i)=>({id:"event"+i,kind:o.kind,quantity:o.goal}))});
 const complete=progress.objectives.every(o=>o.progress===o.goal);
 const nodes=[{id:"start",terminal:false,edges:[{id:"safe",to:"end",cost:1,once:true,when:{complete:true},set:{ending:"safe"}},{id:"risk",to:"end",cost:3,once:true,when:{complete:true},set:{ending:"risk"}}]},{id:"end",terminal:true,edges:[]}];
 const campaign=advanceCampaign({nodes,state:{node:"start",revision:0,budget:3,facts:{complete},visited:[]},commands:[{id:"take",edge:"safe",expected:0,approved:true}]});
 const payoffs={rush:[.95,.15,.85],guard:[.65,.65,.65],adapt:[.8,.55,.8]};
 const policies=["rush","guard","adapt"],challenges=["open","ambush","boss"];
 const audit=auditAdversarialPolicies({policies,challenges,trainSeeds:[1,2,3,4],holdoutSeeds:[7,8],evaluate:({policy,challenge})=>payoffs[policy][challenges.indexOf(challenge)]});
 const front=findParetoFront({candidates:audit.ranked.map(r=>({id:r.policy,metrics:{worst:r.worst,mean:r.mean}})),objectives:[{id:"worst",direction:"max"},{id:"mean",direction:"max"}]});
 return {pacing,quest:progress,campaign,audit,front};
}
