// Explicit eligible voters and ballots for independent institutional proposals.
// No inferred preferences, persuasion or automatic implementation.
export function decideCollectively({proposals,ballots,maxBallots=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(proposals)||proposals.length>100000||!Array.isArray(ballots)||ballots.length>maxBallots||!qty(maxBallots))throw Error("invalid decisions");
 const rows=new Map(),ids=new Set();
 for(const p of proposals){if(!p||!tag(p.id)||rows.has(p.id)||!Array.isArray(p.voters)||p.voters.length>100000||!qty(p.quorumBps)||p.quorumBps>10000||!qty(p.approvalBps)||p.approvalBps>10000)throw Error("invalid proposal");const voters=new Map();for(const v of p.voters){if(!v||!tag(v.id)||voters.has(v.id)||!qty(v.weight)||!v.weight)throw Error("invalid voter");voters.set(v.id,v.weight)}const total=[...voters.values()].reduce((s,w)=>s+BigInt(w),0n);if(total>BigInt(Number.MAX_SAFE_INTEGER))throw Error("vote weight overflow");rows.set(p.id,{p,voters,total,yes:0n,no:0n,abstain:0n,cast:new Set()})}
 for(const b of ballots){if(!b||!tag(b.id)||ids.has(b.id)||!rows.has(b.proposal)||!["yes","no","abstain"].includes(b.choice))throw Error("invalid ballot");ids.add(b.id);const r=rows.get(b.proposal);if(!r.voters.has(b.voter)||r.cast.has(b.voter))throw Error("ineligible or duplicate ballot");r.cast.add(b.voter);r[b.choice]+=BigInt(r.voters.get(b.voter))}
 return [...rows.values()].map(r=>{const turnout=r.yes+r.no+r.abstain,decisive=r.yes+r.no,quorum=r.total>0n&&turnout*10000n>=r.total*BigInt(r.p.quorumBps),approved=quorum&&decisive>0n&&r.yes*10000n>=decisive*BigInt(r.p.approvalBps);return {id:r.p.id,eligible:Number(r.total),yes:Number(r.yes),no:Number(r.no),abstain:Number(r.abstain),turnout:Number(turnout),quorum,approved}});
}
