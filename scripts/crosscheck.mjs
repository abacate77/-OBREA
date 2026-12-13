import {existsSync,readFileSync,writeFileSync,mkdirSync,realpathSync,statSync} from 'node:fs';
import {join,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {randomUUID,createHash} from 'node:crypto';
import {openMemory,artifact,rememberArtifact,event} from './core-store.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const [id,refName,candidateName,tolerance='0.01']=process.argv.slice(2);
const require=createRequire(join(root,'runtime-js','package.json'));
try{
 if(!/^[a-zA-Z0-9-]+$/.test(id??'')||!existsSync(join(root,'sessions',id,'scope.md')))throw Error('Valid session required');
 const dir=realpathSync(join(root,'sessions',id));
 function load(name){
  if(!name||isAbsolute(name))throw Error('Relative session PNG required');
  const p=realpathSync(join(dir,name)),r=relative(dir,p);
  if(!r||r.startsWith('..')||isAbsolute(r)||!statSync(p).isFile()||statSync(p).size>16*1024*1024)throw Error('Invalid session PNG');
  const bytes=readFileSync(p);
  if(bytes.length<24||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('PNG required');
  const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
  if(w<1||h<1||w*h>8_000_000)throw Error('Image dimensions exceed budget');
  return {bytes,name:r,sha256:createHash('sha256').update(bytes).digest('hex')};
 }
 const limit=Number(tolerance);
 if(!Number.isFinite(limit)||limit<0||limit>1)throw Error('Tolerance must be 0..1');
 const a=load(refName),b=load(candidateName),{PNG}=require('pngjs');
 const x=PNG.sync.read(a.bytes),y=PNG.sync.read(b.bytes);
 const report={reference:a.name,candidate:b.name,referenceHash:a.sha256,candidateHash:b.sha256,referenceDimensions:[x.width,x.height],candidateDimensions:[y.width,y.height],maxDifferentFraction:limit};
 const out=join(dir,'crosscheck');mkdirSync(out,{recursive:true});
 const key=randomUUID();
 if(x.width!==y.width||x.height!==y.height){report.pass=false;report.reason='dimension mismatch; do not stretch or crop automatically'}
 else{
  const {default:pixelmatch}=await import(pathToFileURL(require.resolve('pixelmatch')));
  const diff=new PNG({width:x.width,height:x.height});
  const changed=pixelmatch(x.data,y.data,diff.data,x.width,x.height,{threshold:0.1,includeAA:true});
  report.changedPixels=changed;report.totalPixels=x.width*x.height;report.changedFraction=changed/report.totalPixels;report.pass=report.changedFraction<=limit;
  report.diff=join('crosscheck',key+'.png');writeFileSync(join(dir,report.diff),PNG.sync.write(diff));
 }
 report.report=join('crosscheck',key+'.json');writeFileSync(join(dir,report.report),JSON.stringify(report,null,2));
 let db;try{db=openMemory(dir);rememberArtifact(db,artifact(dir,report.report));if(report.diff)rememberArtifact(db,artifact(dir,report.diff));rememberArtifact(db,artifact(dir,a.name));rememberArtifact(db,artifact(dir,b.name));event(db,'crosscheck',key,report)}catch(e){console.error('Comparison saved; memory indexing needs retry: '+e.message)}finally{db?.close()}
 console.log(JSON.stringify(report));if(!report.pass)process.exitCode=2;
}catch(e){console.error(e.message);process.exitCode=1}
