// Exact squared Euclidean distances to marked cell centers on a finite grid.
// Two separable lower-envelope passes: O(width*height) work, no dependencies.
export function squaredDistanceField(width,height,mask){
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger(width*height)||mask?.length!==width*height)throw new RangeError("invalid grid");
  const n=width*height, m=Math.max(width,height), tmp=new Float64Array(n), out=new Float64Array(n), f=new Float64Array(m), d=new Float64Array(m), sites=new Int32Array(m), cuts=new Float64Array(m+1);
  for(let i=0;i<n;i++)if(mask[i]!==0&&mask[i]!==1)throw new TypeError("mask must contain 0 or 1");
  function transform(length){
    let k=-1;
    for(let q=0;q<length;q++){
      if(!Number.isFinite(f[q]))continue;
      let s=-Infinity;
      while(k>=0){const p=sites[k];s=((f[q]+q*q)-(f[p]+p*p))/(2*(q-p));if(s>cuts[k])break;k--;}
      if(k<0)s=-Infinity;
      sites[++k]=q;cuts[k]=s;cuts[k+1]=Infinity;
    }
    if(k<0){d.fill(Infinity,0,length);return;}
    let j=0;
    for(let q=0;q<length;q++){while(j<k&&cuts[j+1]<q)j++;const p=sites[j];d[q]=(q-p)**2+f[p];}
  }
  for(let y=0;y<height;y++){for(let x=0;x<width;x++)f[x]=mask[y*width+x]===1?0:Infinity;transform(width);tmp.set(d.subarray(0,width),y*width);}
  for(let x=0;x<width;x++){for(let y=0;y<height;y++)f[y]=tmp[y*width+x];transform(height);for(let y=0;y<height;y++)out[y*width+x]=d[y];}
  return out;
}
