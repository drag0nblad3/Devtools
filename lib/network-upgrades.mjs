import {assignNetworkDemand} from './network-demand.mjs';

// Evaluate explicit single upgrades with the same ordered demand model.
// Baseline is always complete before any candidate is ranked.
export function rankNetworkUpgrades({nodeCount,edges,demands,projects,budget=Infinity,maxProjects=100,maxExpansions=1000000,batchSize=100,congestion=0,maxSearches=100000}){
 if(!Array.isArray(projects)||projects.length>10000||!(budget===Infinity||Number.isFinite(budget)&&budget>=0)||!Number.isSafeInteger(maxProjects)||maxProjects<0||!Number.isSafeInteger(maxExpansions)||maxExpansions<0||!Number.isSafeInteger(maxSearches)||maxSearches<0)throw Error("invalid upgrade settings");
 const ids=new Set(),valid=i=>Number.isInteger(i)&&i>=0&&i<nodeCount;
 for(const p of projects){
  if(!p||typeof p.id!=="string"||!p.id||ids.has(p.id)||!Number.isFinite(p.cost)||p.cost<=0||!p.edge||!valid(p.edge.a)||!valid(p.edge.b)||p.edge.a===p.edge.b||!Number.isFinite(p.edge.cost)||p.edge.cost<=0||p.edge.cost>1e12||!Number.isSafeInteger(p.edge.capacity)||p.edge.capacity<0||typeof(p.edge.directed??false)!=="boolean"||p.replace!==undefined&&(!Number.isInteger(p.replace)||p.replace<0||p.replace>=edges.length))throw Error("invalid upgrade");
  ids.add(p.id);
 }
 let expanded=0,searches=0;
 function run(es){const result=assignNetworkDemand({nodeCount,edges:es,demands,batchSize,congestion,maxExpansions:maxExpansions-expanded,maxSearches:maxSearches-searches});expanded+=result.expanded;searches+=result.searches;return result}
 const base=run(edges);if(base.status!=="complete")return {status:"budget",baseline:null,ranked:[],evaluated:0,pending:projects.length,expanded,searches};
 const ranked=[];let evaluated=0,unaffordable=0,stop=false;
 for(const p of projects){
  if(p.cost>budget){unaffordable++;continue}
  if(evaluated>=maxProjects){stop=true;break}
  const next=edges.slice();if(p.replace===undefined)next.push(p.edge);else next[p.replace]=p.edge;
  const res=run(next);if(res.status!=="complete"){stop=true;break}
  evaluated++;const gain=res.served-base.served;
  ranked.push({id:p.id,cost:p.cost,served:res.served,unmet:res.unmet,gain,gainPerCost:gain/p.cost});
 }
 ranked.sort((a,b)=>b.gainPerCost-a.gainPerCost||b.gain-a.gain||a.cost-b.cost||(a.id<b.id?-1:a.id>b.id?1:0));
 return {status:stop?"budget":"complete",baseline:{served:base.served,unmet:base.unmet},ranked,evaluated,unaffordable,pending:projects.length-evaluated-unaffordable,expanded,searches};
}
