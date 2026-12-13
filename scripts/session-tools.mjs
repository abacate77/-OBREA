import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,readdirSync,statSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {discover} from './providers.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const base=join(root,'sessions');
const valid=/^[a-zA-Z0-9-]+$/;
const [mode,id,...args]=process.argv.slice(2);
const fail=m=>{throw Error(m)};
function session(){
 if(!valid.test(id??''))fail('Provide a valid session ID');
 const folder=join(base,id);
 if(!existsSync(join(folder,'scope.md')))fail('Session not found');
 return folder;
}
function save(path,value){
 const tmp=path+'.tmp';writeFileSync(tmp,JSON.stringify(value,null,2)+'\n',{encoding:'utf8'});renameSync(tmp,path);
}
function media(file,args,timeout=30000){
 if(!file)fail('Media provider unavailable');
 const r=spawnSync(file,args,{shell:false,windowsHide:true,timeout,maxBuffer:4*1024*1024,encoding:'utf8'});
 if(r.status!==0)fail(r.error?.message??r.stderr?.slice(-2000)??'Media command failed');
 return r;
}
try{
 if(mode==='list'){
  for(const f of readdirSync(base,{withFileTypes:true}).filter(d=>d.isDirectory()))console.log(f.name);
 }else if(mode==='resume'){
  const folder=session();const p=join(folder,'checkpoint.json');
  console.log(JSON.stringify({id,folder,checkpoint:existsSync(p)?JSON.parse(readFileSync(p,'utf8')):null,documents:readdirSync(folder).filter(n=>n.endsWith('.md'))},null,2));
 }else if(mode==='checkpoint'){
  const folder=session();const stage=args[0];if(!['scope','observe','specify','implement','verify','complete','blocked'].includes(stage))fail('Invalid stage');
  save(join(folder,'checkpoint.json'),{stage,updated:new Date().toISOString(),note:args.slice(1).join(' ').slice(0,4000)});console.log('Checkpoint saved');
 }else if(mode==='visual-selftest'){
  const folder=session(),out=join(folder,'visual-fixture');mkdirSync(out,{recursive:true});
  const ff=discover().ffmpeg;
  // Synthetic owned test media, no screen, microphone or user data captured.
  const ref=join(out,'reference.png'),candidate=join(out,'candidate.png'),video=join(out,'fixture.mp4');
  const make=(path,color)=>media(ff,['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','color=c='+color+':s=320x240','-frames:v','1','-threads','1',path]);
  make(ref,'blue');make(candidate,'red');
  function ssim(a,b){const r=media(ff,['-hide_banner','-i',a,'-i',b,'-lavfi','ssim','-f','null','-']);const m=r.stderr.match(/All:([0-9.]+)/);if(!m)fail('SSIM metric missing');return Number(m[1]);}
  const identical=ssim(ref,ref),different=ssim(ref,candidate);
  media(ff,['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','testsrc2=size=320x240:rate=10','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','2','-c:v','libx264','-threads','2','-c:a','aac',video]);
  const frames=join(out,'frames');mkdirSync(frames,{recursive:true});
  media(ff,['-hide_banner','-loglevel','error','-y','-i',video,'-vf','fps=10','-threads','1',join(frames,'frame-%03d.png')]);
  const count=readdirSync(frames).filter(x=>x.endsWith('.png')).length;
  const result={identical,different,frames:count,videoBytes:statSync(video).size,pass:identical>=0.999&&different<0.95&&count===20};
  save(join(out,'result.json'),result);console.log(JSON.stringify(result));if(!result.pass)process.exitCode=1;
 }else fail('Commands: list, resume ID, checkpoint ID STAGE NOTE, visual-selftest ID');
}catch(e){console.error(e.message);process.exitCode=1;}
