import {existsSync,mkdirSync,writeFileSync,readdirSync,readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {root,session,artifact,openMemory,event,rememberArtifact} from './core-store.mjs';
import {discover} from './providers.mjs';
const require=createRequire(join(root,'runtime-js','package.json'));
const [cmd,id,...args]=process.argv.slice(2);let db;
const fail=m=>{throw Error(m)};
function ff(args){const exe=discover().ffmpeg;if(!exe)fail('FFmpeg missing');const r=spawnSync(exe,['-hide_banner','-loglevel','error',...args],{shell:false,timeout:45000,windowsHide:true,encoding:'utf8',maxBuffer:1024*1024});if(r.status!==0)fail(r.error?.message??r.stderr);return r}
function track(dir,video,options){
 const {PNG}=require('pngjs');
 const a=artifact(dir,video,32*1024*1024),config=options;
 const {fps=20,seconds=3,rgb,tolerance=20,roi}=config;
 if(!Number.isInteger(fps)||fps<5||fps>30||!Number.isFinite(seconds)||seconds<0.2||seconds>5||!Array.isArray(rgb)||rgb.length!==3||rgb.some(x=>!Number.isInteger(x)||x<0||x>255)||!Number.isInteger(tolerance)||tolerance<0||tolerance>80)fail('Invalid tracking configuration');
 if(!Array.isArray(roi)||roi.length!==4||roi.some(x=>!Number.isInteger(x)||x<0)||!roi[2]||!roi[3]||roi[0]+roi[2]>640||roi[1]+roi[3]>640)fail('ROI must fit the 640x640 analysis canvas');
 const key='motion-'+randomUUID(),out=join(dir,key);mkdirSync(out);
 // Copy verified local bytes into the analysis folder; FFmpeg never receives a URL.
 const local=join(out,'input.mp4');writeFileSync(local,a.bytes,{flag:'wx'});
 ff(['-protocol_whitelist','file,pipe','-threads','2','-i',local,'-t',String(seconds),'-vf','fps='+fps+',scale=640:640:force_original_aspect_ratio=decrease,pad=640:640:(ow-iw)/2:(oh-ih)/2','-frames:v',String(Math.ceil(fps*seconds)),'-threads','1',join(out,'frame-%04d.png')]);
 const files=readdirSync(out).filter(n=>/^frame-\d+\.png$/.test(n)).sort(),samples=[],missing=[];
 for(const [i,name] of files.entries()){
  const im=PNG.sync.read(readFileSync(join(out,name)));let sx=0,sy=0,n=0,minX=640,maxX=-1,minY=640,maxY=-1;
  for(let y=roi[1];y<roi[1]+roi[3];y++)for(let x=roi[0];x<roi[0]+roi[2];x++){
   const p=(y*im.width+x)*4;
   if(Math.max(...rgb.map((v,k)=>Math.abs(im.data[p+k]-v)))<=tolerance){sx+=x;sy+=y;n++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
  }
  if(n<4){missing.push(i);continue}
  samples.push({t:i*1000/fps,x:sx/n,y:sy/n,area:n,box:[minX,minY,maxX-minX+1,maxY-minY+1]});
 }
 if(samples.length<2)fail('Marker insufficiently visible');
 const speeds=[];let distance=0;
 for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],d=Math.hypot(b.x-a.x,b.y-a.y);distance+=d;speeds.push(d/((b.t-a.t)/1000))}
 const first=samples[0],last=samples.at(-1),span=last.t-first.t;
 const result={video:a.path,videoHash:a.sha256,canvas:[640,640],fps,frameCount:files.length,missing,samples,durationMs:span,distancePx:distance,peakSpeedPxSec:Math.max(...speeds),meanSpeedPxSec:distance/(span/1000),coverage:samples.length/files.length,method:'color centroid in explicit ROI; multiple matching objects can merge; resampled timing; not universal object tracking',report:key+'/result.json'};
 writeFileSync(join(dir,result.report),JSON.stringify(result,null,2));rememberArtifact(db,a);rememberArtifact(db,artifact(dir,result.report));event(db,'motion','track',{report:result.report,coverage:result.coverage,distancePx:distance});return result;
}
try{
 const dir=session(id);db=openMemory(dir);
 if(cmd==='track'){
  if(!/\.mp4$/i.test(args[0]??''))fail('Local session MP4 required');
  const config=JSON.parse(artifact(dir,args[1],65536).bytes.toString('utf8').replace(/^\uFEFF/,''));
  console.log(JSON.stringify(track(dir,args[0],config)));
 }else if(cmd==='selftest'){
  const out=join(dir,'motion-fixture');mkdirSync(out);
  const {PNG}=require('pngjs');for(let i=0;i<21;i++){
   const im=new PNG({width:320,height:320});for(let p=0;p<im.data.length;p+=4){im.data[p]=20;im.data[p+1]=20;im.data[p+2]=20;im.data[p+3]=255}
   for(let y=120;y<132;y++)for(let x=40+Math.round(i*i/4);x<52+Math.round(i*i/4);x++){const p=(y*320+x)*4;im.data[p]=0;im.data[p+1]=240;im.data[p+2]=60}
   writeFileSync(join(out,'source-'+String(i+1).padStart(3,'0')+'.png'),PNG.sync.write(im));
  }
  ff(['-framerate','20','-i',join(out,'source-%03d.png'),'-c:v','libx264','-pix_fmt','yuv420p','-threads','2',join(out,'fixture.mp4')]);
  const r=track(dir,'motion-fixture/fixture.mp4',{fps:20,seconds:1.05,rgb:[0,240,60],tolerance:60,roi:[0,180,640,180]});
  const pass=r.coverage===1&&Math.abs(r.distancePx-200)<5&&Math.abs(r.durationMs-1000)<1;
  console.log(JSON.stringify({pass,frames:r.frameCount,distance:r.distancePx,duration:r.durationMs,peak:r.peakSpeedPxSec,report:r.report}));if(!pass)process.exitCode=2;
 }else fail('motion-video track ID VIDEO.mp4 CONFIG.json | selftest ID');
}catch(e){console.error(e.message);process.exitCode=1}finally{db?.close()}
