// Compare equal-size decoded RGBA buffers. Thresholds are explicit and
// include alpha; masked pixels are excluded, not silently normalized.
export function comparePixels({width,height,before,after,mask=null,tolerance=0}){
 const q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!q(width)||!width||!q(height)||!height||width*height>16000000||!(before instanceof Uint8Array)||!(after instanceof Uint8Array)||before.length!==width*height*4||after.length!==before.length||mask!==null&&(!(mask instanceof Uint8Array)||mask.length!==width*height)||!q(tolerance)||tolerance>255)throw Error("invalid pixels");
 let compared=0,changed=0,total=0,max=0,minX=width,minY=height,maxX=-1,maxY=-1;
 for(let i=0;i<width*height;i++){if(mask&&mask[i]===0)continue;compared++;let d=0;for(let k=0;k<4;k++){const x=Math.abs(before[4*i+k]-after[4*i+k]);total+=x;d=Math.max(d,x)}max=Math.max(max,d);if(d>tolerance){changed++;const x=i%width,y=Math.floor(i/width);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}}
 return {compared,changed,fraction:compared?changed/compared:null,meanChannelDifference:compared?total/(compared*4):null,maxChannelDifference:max,bounds:changed?{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}:null};
}
