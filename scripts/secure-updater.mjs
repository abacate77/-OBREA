import {createPublicKey,createHash,generateKeyPairSync,sign,verify} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {root,session,artifact,openMemory,event,rememberArtifact} from './core-store.mjs';
const [cmd,id,...args]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const max=32*1024*1024;
function validate(bytes,sig,pkg,key,currentBuild){
 if(!Number.isSafeInteger(currentBuild)||currentBuild<0)throw Error('Invalid current build');
 if(key.asymmetricKeyType!=='ed25519'||sig.length!==64||!verify(null,bytes,key,sig))throw Error('Invalid manifest signature');
 const m=JSON.parse(bytes);
 if(m.schema!==1||m.product!=='OBREA'||m.platform!=='windows-x64'||!Number.isSafeInteger(m.build)||m.build<=currentBuild)throw Error('Invalid target or stale build');
 if(!/^\d+\.\d+\.\d+$/.test(m.version)||m.package!=='obrea-update.zip'||!Number.isSafeInteger(m.size)||m.size<1||m.size>max||!/^[a-f0-9]{64}$/.test(m.sha256))throw Error('Invalid package metadata');
 if(pkg.length!==m.size||sha(pkg)!==m.sha256)throw Error('Package integrity failure');
 return m;
}
let db;
try{
 const dir=session(id);db=openMemory(dir);
 if(cmd==='stage'){
  // Trust anchor is installed separately by the owner. Never trust a key in the incoming bundle.
  const trust=join(root,'update-trust.json');
  if(!existsSync(trust))throw Error('No configured production trust anchor; staging disabled');
  if(statSync(trust).size>65536)throw Error('Trust file too large');
  const t=JSON.parse(readFileSync(trust,'utf8')),key=createPublicKey(t.publicKeyPem);
  const [manifest,sig,pkg]=args;
  const a=artifact(dir,manifest,65536),b=artifact(dir,sig,64),c=artifact(dir,pkg,max);
  const current=JSON.parse(readFileSync(join(root,'engines.lock.json'),'utf8'));
  if(!Number.isSafeInteger(current.build)||current.build<1)throw Error('Installed build unknown');
  const m=validate(a.bytes,b.bytes,c.bytes,key,current.build);
  const out=join(dir,'verified-update-'+m.build);mkdirSync(out);
  writeFileSync(join(out,'latest.json'),a.bytes,{flag:'wx'});
  writeFileSync(join(out,'latest.sig'),b.bytes,{flag:'wx'});
  writeFileSync(join(out,m.package),c.bytes,{flag:'wx'});
  const result={pass:true,build:m.build,version:m.version,sha256:m.sha256,staged:true,installed:false,note:'Verified local staging only; owner must review installation separately'};
  writeFileSync(join(out,'result.json'),JSON.stringify(result,null,2),{flag:'wx'});
  rememberArtifact(db,artifact(dir,'verified-update-'+m.build+'/result.json'));event(db,'updater','stage',result);
  console.log(JSON.stringify(result));
 }else if(cmd==='selftest'){
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const pkg=Buffer.from('synthetic test package');
  const m={schema:1,product:'OBREA',platform:'windows-x64',build:2,version:'0.0.2',package:'obrea-update.zip',size:pkg.length,sha256:sha(pkg)};
  const bytes=Buffer.from(JSON.stringify(m)),sig=sign(null,bytes,privateKey);
  assert.equal(validate(bytes,sig,pkg,publicKey,1).build,2);
  assert.throws(()=>validate(bytes,sig,pkg,publicKey,2));
  assert.throws(()=>validate(Buffer.concat([bytes,Buffer.from(' ')]),sig,pkg,publicKey,1));
  assert.throws(()=>validate(bytes,sig,Buffer.from('bad'),publicKey,1));
  assert.throws(()=>validate(bytes,sig,pkg,generateKeyPairSync('ed25519').publicKey,1));
  for(const patch of [{product:'Other'},{platform:'other'},{package:'../bad.zip'},{size:max+1}]){
   const changed=Buffer.from(JSON.stringify({...m,...patch}));assert.throws(()=>validate(changed,sign(null,changed,privateKey),pkg,publicKey,1));
  }
  const result={pass:true,checks:9,productionKey:false,channel:false,installed:false};
  event(db,'updater','selftest',result);console.log(JSON.stringify(result));
 }else throw Error('secure-update selftest ID | stage ID MANIFEST SIGNATURE PACKAGE');
}catch(e){console.error(e.message);process.exitCode=1}finally{db?.close()}
