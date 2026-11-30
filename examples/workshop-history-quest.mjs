import {generateCharacterHistory} from "../lib/character-history.mjs";
import {deriveHistoryQuestSeeds} from "../lib/history-quest-seeds.mjs";
import {advanceQuestObjectives} from "../lib/quest-objectives.mjs";
import {advanceDialogue} from "../lib/stateful-dialogue.mjs";
export function runHistoryQuest({seed=17}={}){
 const history=generateCharacterHistory({people:[{id:"smith",location:"harbor",born:0,died:null,traits:["craft"]},{id:"sailor",location:"harbor",born:0,died:null,traits:["craft"]},{id:"visitor",location:"harbor",born:15,died:null,traits:[]}],templates:[{id:"workshop",kind:"shared-work",location:"harbor",minimumAge:5,participants:2,requires:["craft"],weight:1}],periods:[8,12,16],seed});
 const events=history.events,observations=[{actor:"visitor",event:events[0].id,observed:18,confidenceBps:8500,knownParticipants:["smith"]},{actor:"visitor",event:events[1].id,observed:21,confidenceBps:9000},{actor:"smith",event:events[2].id,observed:17,confidenceBps:10000}];
 const result=deriveHistoryQuestSeeds({actor:"visitor",events,observations,tick:20,templates:[{id:"investigate",kind:"shared-work",objective:"inspect-workshop",goal:1,minConfidenceBps:7000,maxAge:20}]});
 const chosen=result.seeds[0],progress=advanceQuestObjectives({objectives:[{id:chosen.id,...chosen.objective,requires:[]}],events:[{id:"inspect",kind:"inspect-workshop",quantity:1}]});
 const nodes=[{id:"start",terminal:false,choices:[{id:"ask",to:"end",when:{complete:true},set:{asked:true}}]},{id:"end",terminal:true,choices:[]}];
 const dialogue=advanceDialogue({nodes,state:{node:"start",revision:0,facts:{complete:progress.objectives[0].progress===1}},choices:[{id:"ask",choice:"ask",expected:0,approved:true}]});
 return {history,result,progress,dialogue};
}
