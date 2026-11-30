// Finite alternative cash-flow scenarios with explicit probability weights.
// Evaluate discounted value, worst case and liquidity; do not create capital.
export function evaluateInvestmentScenarios({projects,cash,reserve=0,discount=0,maxTerms=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(projects)||projects.length>100000||!q(cash)||!q(reserve)||!Number.isFinite(discount)||discount<0||discount>1||!q(maxTerms))throw Error("invalid investment scenarios");
 const ids=new Set(),ranked=[];let terms=0;
 for(const p of projects){
  if(!p||!t(p.id)||ids.has(p.id)||!q(p.capital)||!Array.isArray(p.scenarios)||!p.scenarios.length||p.scenarios.length>1000)throw Error("invalid project");ids.add(p.id);
  const seen=new Set();let weight=0,expected=0,worst=Infinity,liquid=true,shortfall=0;
  for(const s of p.scenarios){if(!s||!t(s.id)||seen.has(s.id)||!Number.isFinite(s.weight)||s.weight<=0||s.weight>1e6||!Array.isArray(s.flows)||s.flows.length>10000)throw Error("invalid scenario");seen.add(s.id);
   if(terms+s.flows.length>maxTerms)return {status:"budget",ranked:[],terms};terms+=s.flows.length;
   let value=-p.capital,balance=BigInt(cash)-BigInt(p.capital),minimum=balance;for(let i=0;i<s.flows.length;i++){const f=s.flows[i];if(!Number.isSafeInteger(f))throw Error("invalid cashflow");value+=f/(1+discount)**(i+1);balance+=BigInt(f);if(balance<minimum)minimum=balance}
   const gap=BigInt(reserve)-minimum;if(gap>BigInt(Number.MAX_SAFE_INTEGER))throw Error("liquidity overflow");if(gap>0n){liquid=false;shortfall=Math.max(shortfall,Number(gap))}
   weight+=s.weight;expected+=s.weight*value;worst=Math.min(worst,value);
  }
  ranked.push({id:p.id,capital:p.capital,expected:expected/weight,worst,liquid,shortfall});
 }
 ranked.sort((a,b)=>Number(b.liquid)-Number(a.liquid)||b.expected-a.expected||b.worst-a.worst||(a.id<b.id?-1:1));return {status:"complete",ranked,terms};
}
