import {deflateSync} from "node:zlib";
export function crc32(bytes){
 let crc=0xffffffff;
 for(const v of bytes){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 return (crc^0xffffffff)>>>0;
}
function chunk(type,data){
 const t=Buffer.from(type,"ascii"),body=Buffer.concat([t,data]),out=Buffer.alloc(12+data.length);
 out.writeUInt32BE(data.length,0);body.copy(out,4);out.writeUInt32BE(crc32(body),8+data.length);return out;
}
export function pngRGB(width,height,pixels){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096||!(pixels instanceof Uint8Array)||pixels.length!==width*height*3)throw Error("invalid RGB image");
 const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
 const scan=Buffer.alloc((width*3+1)*height);for(let y=0;y<height;y++)scan.set(pixels.subarray(y*width*3,(y+1)*width*3),y*(width*3+1)+1);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(scan,{level:6})),chunk("IEND",Buffer.alloc(0))]);
}
