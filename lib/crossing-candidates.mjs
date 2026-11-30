// Identify straight crossing spans from explicit blocked cells and valid landings.
// Four axial directions only; caller decides whether a bridge/tunnel is legal.
export function crossingCandidates({width,height,blocked,landing=null,elevations=null,cellSize=1,maxSpan=8,maxGrade=Infinity,maxCandidates=100000}){
 const n=width*height;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger(n)||n>2000000||blocked?.length!==n||landing!==null&&landing.length!==n||elevations!==null&&elevations.length!==n||!Number.isFinite(cellSize)||cellSize<=0||!Number.isSafeInteger(maxSpan)||maxSpan<1||!(maxGrade===Infinity||Number.isFinite(maxGrade)&&maxGrade>=0)||!Number.isSafeInteger(maxCandidates)||maxCandidates<0)throw Error("invalid crossing settings");
 for(let i=0;i<n;i++)if(![0,1].includes(blocked[i])||landing!==null&&![0,1].includes(landing[i])||elevations!==null&&!Number.isFinite(elevations[i]))throw Error("invalid crossing cells");
 const candidates=[];let checked=0;
 function scan(start,step,length){
  for(let i=0;i<length;){
   const a=i;if(!blocked[start+i*step]){i++;continue}
   while(i<length&&blocked[start+i*step])i++;
   const count=i-a;if(a===0||i===length||count>maxSpan)continue;
   const from=start+(a-1)*step,to=start+i*step;
   if(landing!==null&&(!landing[from]||!landing[to]))continue;
   const span=(count+1)*cellSize,grade=elevations===null?0:Math.abs(elevations[to]-elevations[from])/span;checked++;
   if(grade>maxGrade)continue;
   if(candidates.length>=maxCandidates)return false;
   candidates.push({from,to,blockedCells:count,span,grade,step});
  }return true;
 }
 for(let y=0;y<height;y++)if(!scan(y*width,1,width))return {status:"budget",candidates,checked};
 for(let x=0;x<width;x++)if(!scan(x,width,height))return {status:"budget",candidates,checked};
 return {status:"complete",candidates,checked};
}
