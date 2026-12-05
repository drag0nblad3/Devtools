import {ActionSession} from "../lib/action-session.mjs";
import {compileEventRuleProgram} from "../lib/event-rule-program.mjs";
import {bindOwnedRuleIntents} from "../lib/owned-rule-intents.mjs";
import {applyIntentBatch} from "../lib/rule-intent-batch.mjs";
import {observedStoryThreads} from "../lib/observed-story-threads.mjs";
import {proposeStoryObjectives} from "../lib/story-objective-proposals.mjs";
import {advanceObservedObjective} from "../lib/observed-objective-lifecycle.mjs";
import {findObjectiveRoute} from "../lib/objective-route-feasibility.mjs";
export function runRulesStory(){
 const threads=observedStoryThreads({now:2,observations:[{id:"damage",tick:1,kind:"loss",causes:[],salience:1,open:false},{id:"request",tick:2,kind:"request",causes:["damage"],salience:5,open:true}]});
 const [proposal]=proposeStoryObjectives({threads,templates:[{id:"repair",anchorKind:"request",requiresKinds:["loss"],requiresCapabilities:["build"],action:"repair",priority:1}],capabilities:["build"]});
 const route=findObjectiveRoute({start:"home",goal:"bridge",edges:[{id:"road",from:"home",to:"bridge",cost:3,requires:["build"]}],capabilities:["build"],maxCost:3});
 if(!proposal||route.status!=="complete")throw Error("objective infeasible");
 const program=compileEventRuleProgram({facts:{skill:"number"},operations:{repair:{amount:"number"}},rules:[{id:"repair-rule",event:"repair",emit:[{op:"repair",args:{amount:{fact:"skill"}}}]}]});
 const invariant=s=>Number.isSafeInteger(s.material)&&s.material>=0&&Number.isSafeInteger(s.repaired)&&s.repaired>=0&&s.repaired<=4&&s.objective.progress===s.repaired;
 const session=new ActionSession({id:"advanced-rules-story",version:1,invariant,validate:(s,c)=>({legal:c.kind==="repair"&&s.material>=2&&s.repaired<4}),apply:(s,c)=>{
  const bound=bindOwnedRuleIntents({sources:[{instance:"tool",definition:"repair",owner:"hero",active:true}],owner:"hero",event:c.kind,contextFor:()=>({skill:2}),evaluate:(d,e,ctx,o)=>program.evaluate(e,ctx,o)});
  if(bound.status!=="complete")throw Error("binding");
  const batch=applyIntentBatch({state:s,intents:bound.intents,authorize:()=>true,invariant,handlers:{repair:(draft,i)=>{
   const event={id:"repair-"+draft.objective.revision,kind:"repair",owner:"hero",tick:3+draft.objective.revision,amount:i.args.amount};
   const progress=advanceObservedObjective({objective:draft.objective,event,now:event.tick,expectedRevision:draft.objective.revision,authorize:()=>true});
   if(progress.status!=="advanced")return {ok:false};
   return {ok:true,state:{material:draft.material-i.args.amount,repaired:draft.repaired+i.args.amount,objective:progress.objective}};
  }}});
  if(batch.status!=="complete")throw Error("batch "+batch.status);
  return {state:batch.state,events:batch.receipts,revealed:false,reversible:true};
 }},{material:4,repaired:0,objective:{id:proposal.id,owner:"hero",status:"active",revision:0,progress:0,required:4,kind:"repair",startedAt:2,deadline:8,receipts:[]}});
 const command={kind:"repair"},first=session.commit(command,{preview:session.preview(command)}),second=session.commit(command,{preview:session.preview(command)});
 const complete=session.view(),undo=session.undo(),undone=session.view();
 return {route,first,second,complete,undo,undone};
}
