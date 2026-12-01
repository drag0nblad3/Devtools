// Game-agnostic deterministic command palette. Search returns suggestions,
// never executes commands or bypasses their authoritative legality checks.
const label=v=>typeof v==="string"&&v.length>0&&v.length<=160;
const normalize=v=>v.toLowerCase().trim().replace(/[^a-z0-9]+/g," ").trim();
function scoreToken(token,text){
 if(token===text)return 100;
 const words=text.split(" ");if(words.includes(token))return 85;if(words.some(w=>w.startsWith(token)))return 65;
 if(text.includes(token))return 45;
 // Bounded subsequence match for short command abbreviations.
 let p=0,first=-1,last=-1;for(let i=0;i<text.length&&p<token.length;i++)if(text[i]===token[p]){if(first<0)first=i;last=i;p++}
 return p===token.length?Math.max(5,25-(last-first+1-token.length)):0;
}
export function searchCommands({commands,query="",context=[],recent=[],limit=12,includeDisabled=false}){
 if(!Array.isArray(commands)||commands.length>10000||typeof query!=="string"||query.length>160||!Array.isArray(context)||context.length>128||!context.every(label)||!Array.isArray(recent)||recent.length>1000||!recent.every(label)||!Number.isSafeInteger(limit)||limit<1||limit>100||typeof includeDisabled!=="boolean")throw Error("invalid command query");
 const flags=new Set(context),recentRanks=new Map();for(let i=0;i<recent.length;i++)if(!recentRanks.has(recent[i]))recentRanks.set(recent[i],i);
 const terms=normalize(query).split(" ").filter(Boolean),ids=new Set(),rows=[];
 for(const c of commands){
  if(!c||!label(c.id)||ids.has(c.id)||!label(c.title)||!Array.isArray(c.aliases??[])||(c.aliases??[]).length>32||!(c.aliases??[]).every(label)||!Array.isArray(c.requires??[])||(c.requires??[]).length>32||!(c.requires??[]).every(label)||c.enabled!==undefined&&typeof c.enabled!=="boolean")throw Error("invalid command");
  ids.add(c.id);const missing=(c.requires??[]).filter(t=>!flags.has(t)),enabled=c.enabled!==false&&!missing.length;if(!enabled&&!includeDisabled)continue;
  const title=normalize(c.title),alternates=[normalize(c.id),...(c.aliases??[]).map(normalize)];
  let score=0,matched=true;for(const token of terms){const best=Math.max(scoreToken(token,title),...alternates.map(a=>scoreToken(token,a)*.85));if(!best){matched=false;break}score+=best}
  if(!matched)continue;if(terms.length&&terms.join(" ")===title)score+=120;
  const rank=recentRanks.get(c.id);if(rank!==undefined)score+=Math.max(0,12-rank);
  rows.push({id:c.id,title:c.title,enabled,missing,score});
 }
 return rows.sort((a,b)=>Number(b.enabled)-Number(a.enabled)||b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,limit);
}
