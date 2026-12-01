import {advanceCampaign} from "./campaign-branches.mjs";
// Enumerate reachable authoritative campaign states and reverse-mark paths
// to a terminal. Finite state key excludes transport revision, not facts.
export function auditCampaignSolvability({nodes,initial,maxStates=10000,maxTransitions=100000}){
 if(!Number.isSafeInteger(maxStates)||maxStates<1||maxStates>100000||!Number.isSafeInteger(maxTransitions)||maxTransitions<0||maxTransitions>1000000)throw Error("invalid audit budget");
 const start=advanceCampaign({nodes,state:initial,commands:[]}),key=s=>JSON.stringify([s.node,s.budget,Object.entries(s.facts).sort((a,b)=>a[0]<b[0]?-1:1),[...new Set(s.visited)].sort()]);
 const rows=[{state:start.state,parent:-1,edge:null,terminal:start.terminal,back:[]}],seen=new Map([[key(start.state),0]]);let transitions=0;
 for(let i=0;i<rows.length;i++){const row=rows[i],current=advanceCampaign({nodes,state:row.state,commands:[]});
  for(const edge of current.available){if(transitions>=maxTransitions)return {status:"budget",states:rows.length,transitions};transitions++;const next=advanceCampaign({nodes,state:row.state,commands:[{id:"audit",edge,expected:row.state.revision,approved:true}]});if(next.receipts[0].status!=="committed")throw Error("invalid audit transition");const k=key(next.state);let j=seen.get(k);
   if(j===undefined){if(rows.length>=maxStates)return {status:"budget",states:rows.length,transitions};j=rows.length;seen.set(k,j);rows.push({state:next.state,parent:i,edge,terminal:next.terminal,back:[]})}rows[j].back.push(i)
  }
 }
 const queue=rows.flatMap((r,i)=>r.terminal?[i]:[]),reachable=new Set(queue);for(let i=0;i<queue.length;i++)for(const p of rows[queue[i]].back)if(!reachable.has(p)){reachable.add(p);queue.push(p)}
 const trace=i=>{const steps=[];while(rows[i].parent>=0){steps.push(rows[i].edge);i=rows[i].parent}return steps.reverse()};
 const trap=rows.findIndex((_,i)=>!reachable.has(i));return {status:"complete",solvable:reachable.has(0),allStatesSolvable:trap<0,states:rows.length,transitions,terminalStates:rows.filter(r=>r.terminal).length,trappedStates:rows.length-reachable.size,witness:trap<0?null:{state:rows[trap].state,path:trace(trap)}};
}
