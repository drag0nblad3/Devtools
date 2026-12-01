import {auditCampaignSolvability} from "../lib/campaign-solvability.mjs";
export function runCampaignAudit(){
 const edge=(id,to,cost,when={},set={})=>({id,to,cost,when,set,once:false});
 const nodes=[{id:"start",terminal:false,edges:[edge("collect","crossing",1,{key:false}, {key:true}),edge("shortcut","crossing",0)]},{id:"crossing",terminal:false,edges:[edge("open","end",2,{key:true}),edge("wander","crossing",0)]},{id:"end",terminal:true,edges:[]}];
 const initial={node:"start",revision:0,budget:3,facts:{key:false},visited:[]};
 const unsafe=auditCampaignSolvability({nodes,initial});
 const repaired=nodes.map(n=>n.id==="crossing"?{...n,edges:[...n.edges,edge("return","start",0)]}:n);
 const safe=auditCampaignSolvability({nodes:repaired,initial});
 return {unsafe,safe};
}
