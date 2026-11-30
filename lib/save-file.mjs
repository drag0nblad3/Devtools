import {openSync,closeSync,readFileSync,writeFileSync,fsyncSync,renameSync,unlinkSync,lstatSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {randomUUID} from "node:crypto";
import {openCheckpoint} from "./checkpoint.mjs";
const MAX_BYTES=64*1024*1024;
const err=e=>String(e?.message??e).slice(0,200);
function inspect(path,manifest,maxBytes){
 try{
  const st=lstatSync(path);
  if(!st.isFile()||st.size>maxBytes)throw Error("invalid save file or size");
  const bytes=readFileSync(path);
  if(bytes.length>maxBytes)throw Error("save exceeds size");
  const packet=JSON.parse(bytes.toString("utf8"));
  // A checksum-valid envelope that this version cannot understand is not corruption.
  if(typeof packet?.kind!=="string"||!Number.isSafeInteger(packet.version)||packet.version<1)throw Error("invalid save envelope");
  openCheckpoint(packet,packet.kind,packet.version);
  try{return {status:"valid",prepared:manifest.prepare(packet),bytes}}catch(e){return {status:"incompatible",error:err(e)}}
 }catch(e){return {status:e.code==="ENOENT"?"missing":"invalid",error:err(e)}}
}
function writeAtomic(path,bytes){
 const temp=path+".tmp-"+randomUUID();let fd;
 try{
  fd=openSync(temp,"wx",0o600);writeFileSync(fd,bytes);fsyncSync(fd);closeSync(fd);fd=undefined;renameSync(temp,path)
 }finally{
  if(fd!==undefined)closeSync(fd);
  try{unlinkSync(temp)}catch(e){if(e.code!=="ENOENT")throw e}
 }
}
function options(maxBytes){if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>MAX_BYTES)throw Error("invalid save size limit")}
export function loadSave(path,manifest,{maxBytes=MAX_BYTES}={}){
 options(maxBytes);path=resolve(path);
 const primary=inspect(path,manifest,maxBytes);
 if(primary.status==="incompatible")return {status:"incompatible",source:"primary",error:primary.error};
 const backup=inspect(path+".bak",manifest,maxBytes);
 if(primary.status==="valid"&&(backup.status!=="valid"||primary.prepared.sequence>=backup.prepared.sequence))return {status:"loaded",source:"primary",...primary.prepared};
 if(backup.status==="valid")return {status:"recovered",source:"backup",primaryError:primary.error,...backup.prepared};
 if(backup.status==="incompatible")return {status:"incompatible",source:"backup",error:backup.error};
 return {status:primary.status==="missing"&&backup.status==="missing"?"missing":"unrecoverable",primaryError:primary.error,backupError:backup.error}
}
// Single writer, trusted private directory. Existing valid save is copied to
// backup before replacing primary; an invalid primary never overwrites backup.
export function storeSave(path,manifest,packet,{maxBytes=MAX_BYTES}={}){
 options(maxBytes);path=resolve(path);
 const prepared=manifest.prepare(packet),bytes=Buffer.from(JSON.stringify(prepared.packet));
 if(bytes.length>maxBytes)throw Error("save exceeds size");
 const primary=inspect(path,manifest,maxBytes),backup=inspect(path+".bak",manifest,maxBytes);
 if(primary.status==="incompatible"||backup.status==="incompatible")throw Error("incompatible existing save; use another slot");
 if(primary.status==="valid"&&prepared.sequence<=primary.prepared.sequence||backup.status==="valid"&&prepared.sequence<=backup.prepared.sequence)throw Error("save sequence must advance");
 const backupUpdated=primary.status==="valid"&&(backup.status!=="valid"||primary.prepared.sequence>=backup.prepared.sequence);
 if(backupUpdated)writeAtomic(path+".bak",primary.bytes);
 writeAtomic(path,bytes);
 // POSIX directory sync is best-effort, and explicitly reported. No guarantee
 // against platform/filesystem-specific power-loss behavior.
 let directorySynced=false,fd;
 try{fd=openSync(dirname(path),"r");fsyncSync(fd);directorySynced=true}catch{}finally{if(fd!==undefined)closeSync(fd)}
 return {status:"stored",sequence:prepared.sequence,backupUpdated,directorySynced}
}
