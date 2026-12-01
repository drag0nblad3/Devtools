// Caller-clocked adaptive count allowance for a bounded frame-time phase.
// Observations are actual per-item elapsed milliseconds, not total frame time.
export class AdaptiveWorkBudget{
 #estimate;#min;#max;#alpha;#target;
 constructor({targetMs=2,initialItemMs=0.5,minItems=0,maxItems=8,alpha=0.25}={}){
  if(![targetMs,initialItemMs,alpha].every(Number.isFinite)||targetMs<=0||initialItemMs<=0||alpha<=0||alpha>1||!Number.isSafeInteger(minItems)||!Number.isSafeInteger(maxItems)||minItems<0||maxItems<1||maxItems>100000||minItems>maxItems)throw Error("invalid work budget");
  this.#estimate=initialItemMs;this.#min=minItems;this.#max=maxItems;this.#alpha=alpha;this.#target=targetMs;
 }
 observe({items,elapsedMs}){
  if(!Number.isSafeInteger(items)||items<1||!Number.isFinite(elapsedMs)||elapsedMs<0)throw Error("invalid work observation");
  const sample=Math.max(0.000001,elapsedMs/items);
  // React immediately to expensive work; recover slowly after cheaper frames.
  this.#estimate=sample>this.#estimate?sample:this.#estimate*(1-this.#alpha)+sample*this.#alpha;
  return this.#estimate;
 }
 allowance({availableMs=this.#target,backlog=this.#max}={}){
  if(!Number.isFinite(availableMs)||availableMs<0||!Number.isSafeInteger(backlog)||backlog<0)throw Error("invalid allowance");
  if(availableMs===0||backlog===0)return 0;
  return Math.min(backlog,this.#max,Math.max(this.#min,Math.floor(Math.min(availableMs,this.#target)/this.#estimate)));
 }
 get estimatedItemMs(){return this.#estimate}
}
