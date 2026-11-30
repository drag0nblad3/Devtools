// Subdivide a rectangular block into street-facing rectangular plots.
// Frontage side remains fixed; no plot is created without frontage.
export function subdivideFrontage({x=0,y=0,width,height,side="north",minFrontage=3,maxFrontage=10,minDepth=3,maxPlots=10000,seed=1}){
 if(![x,y,width,height,minFrontage,maxFrontage,minDepth,maxPlots,seed].every(Number.isSafeInteger)||width<1||height<1||width>1000000||height>1000000||!Number.isSafeInteger(x+width)||!Number.isSafeInteger(y+height)||minFrontage<1||maxFrontage<minFrontage||minDepth<1||maxPlots<1||maxPlots>100000||!["north","south","east","west"].includes(side))throw Error("invalid block");
 const horizontal=side==="north"||side==="south",front=horizontal?width:height,depth=horizontal?height:width;
 const minCount=Math.ceil(front/maxFrontage),maxCount=Math.min(Math.floor(front/minFrontage),maxPlots);
 if(depth<minDepth||minCount>maxCount)return {status:"shortfall",plots:[]};
 let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const count=minCount+Math.floor(random()*(maxCount-minCount+1)),plots=[];
 let offset=0;
 for(let i=0;i<count;i++){
  const left=count-i-1,remaining=front-offset,lo=Math.max(minFrontage,remaining-left*maxFrontage),hi=Math.min(maxFrontage,remaining-left*minFrontage);
  const size=lo+Math.floor(random()*(hi-lo+1));
  plots.push({id:i,x:x+(horizontal?offset:0),y:y+(horizontal?0:offset),width:horizontal?size:depth,height:horizontal?depth:size,frontage:side});
  offset+=size;
 }
 return {status:"complete",plots};
}
