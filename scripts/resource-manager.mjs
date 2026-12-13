import {freemem,totalmem,availableParallelism,loadavg} from 'node:os';
import {existsSync,openSync,closeSync,unlinkSync,writeFileSync,statfsSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {root,session,artifact,openMemory,event,state} from './core-store.mjs';
const [cmd,id,...args]=process.argv.slice(2);
const MiB=1024*1024,profiles={low:{threads:1,heapMiB:256,minFreeMiB:512,timeoutMs:45000},standard:{threads:2,heapMiB:512,minFreeMiB:1024,timeoutMs:75000},deep:{threads:4,heapMiB:768,minFreeMiB:1536,timeoutMs:90000}};
const tasks={memory:{file:'module-selftest.mjs',prefix:['memory'],extra:0},vision:{file:'module-selftest.mjs',prefix:['vision'],extra:0},web:{file:'web-fixture.mjs',prefix:[],extra:0},refine:{file:'autorefine.mjs',prefix:['selftest'],extra:0},crosscheck:{file:'crosscheck.mjs',prefix:[],extra:3}};
const lock=join(root,'resource-job.lock');let db,fd;
function machine(){
 const disk=statfsSync(root);
 return {logicalCPU:availableParallelism(),totalMiB:Math.floor(totalmem()/MiB),freeMiB:Math.floor(freemem()/MiB),diskFreeMiB:Math.floor(disk.bavail*disk.bsize/MiB),jobLocked:existsSync(lock)};
}
try{
 if(cmd==='status'){console.log(JSON.stringify({machine:machine(),profiles,maxConcurrentManagedJobs:1,note:'Cooperative threads and Node heap only; not global OS or model token enforcement'},null,2))}
 else{
  const dir=session(id);db=openMemory(dir);
  if(cmd==='context'){
   if(!args.length||args.length>20)throw Error('Provide 1..20 approved text artifacts');
   let bytes=0;const seen=new Set(),files=[];
   for(const name of args){
    if(!/\.(md|txt|json|csv|log)$/i.test(name))throw Error('Text artifact only');
    const a=artifact(dir,name,1024*1024);
    if(seen.has(a.sha256))continue;seen.add(a.sha256);bytes+=a.size;files.push({file:a.path,bytes:a.size});
    if(bytes>2*MiB)throw Error('Context input budget exceeded');
   }
   const estimate=Math.ceil(bytes/4),result={files,bytes,estimatedTokens:estimate,advisory:estimate>16000?'summarize before loading':'bounded context',note:'Rough UTF-8 bytes/4 estimate; not actual Codex token use'};
   event(db,'resource','context',result);console.log(JSON.stringify(result));
  }else if(cmd==='run'){
   const [profileName,taskName,...extra]=args;
   if(!Object.hasOwn(profiles,profileName)||!Object.hasOwn(tasks,taskName))throw Error('Unknown profile or allowlisted task');
   const p=profiles[profileName],t=tasks[taskName];
   if(extra.length!==t.extra)throw Error('Invalid task arguments');
   if(taskName==='crosscheck'){artifact(dir,extra[0],16*MiB);artifact(dir,extra[1],16*MiB);const tol=Number(extra[2]);if(!Number.isFinite(tol)||tol<0||tol>1)throw Error('Invalid tolerance')}
   const before=machine();if(before.freeMiB<p.minFreeMiB||before.diskFreeMiB<512)throw Error('Insufficient available RAM or disk; no job started');
   try{fd=openSync(lock,'wx')}catch(e){if(e.code==='EEXIST')throw Error('Another managed job is active or lock needs manual review');throw e}
   writeFileSync(fd,JSON.stringify({pid:process.pid,session:id,task:taskName,started:new Date().toISOString()}));
   const threads=Math.min(p.threads,availableParallelism()),started=Date.now();
   const env={...process.env,OMP_NUM_THREADS:String(threads),OPENBLAS_NUM_THREADS:String(threads),MKL_NUM_THREADS:String(threads),UV_THREADPOOL_SIZE:String(threads)};
   const r=spawnSync(process.execPath,['--max-old-space-size='+p.heapMiB,join(root,'scripts',t.file),...t.prefix,id,...extra],{shell:false,encoding:'utf8',windowsHide:true,timeout:p.timeoutMs,maxBuffer:512*1024,env});
   const result={profile:profileName,task:taskName,threads,heapMiB:p.heapMiB,elapsedMs:Date.now()-started,exit:r.status,error:r.error?.code??null,freeBeforeMiB:before.freeMiB,freeAfterMiB:machine().freeMiB,stdoutBytes:Buffer.byteLength(r.stdout??''),stderrBytes:Buffer.byteLength(r.stderr??'')};
   event(db,'resource','job',{...result,started:new Date(started).toISOString()});state(db,'last-resource-job',result);
   if(r.stdout)console.log(r.stdout.trim());if(r.stderr)console.error(r.stderr.trim());console.log(JSON.stringify(result));
   process.exitCode=r.status??1;
  }else throw Error('resource status | context ID TEXT... | run ID low|standard|deep memory|vision|web|refine|crosscheck [arguments]');
 }
}catch(e){console.error(e.message);process.exitCode=1}finally{if(fd!==undefined){closeSync(fd);unlinkSync(lock)}db?.close()}
