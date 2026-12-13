import {generateKeyPairSync,sign,verify,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Verify the exact manifest bytes before trusting any field. Production public key must be pinned separately.
export function verifyManifest(bytes,signature,publicKey,currentBuild){
 if(!verify(null,bytes,publicKey,signature))throw Error('Invalid signature');
 const m=JSON.parse(bytes.toString('utf8'));
 if(m.schema!==1||!Number.isSafeInteger(m.build)||m.build<=currentBuild)throw Error('Invalid or stale build');
 if(!Number.isSafeInteger(m.size)||m.size<0||!(/^[a-f0-9]{64}$/).test(m.sha256))throw Error('Invalid package metadata');
 return m;
}
export function verifyPackage(bytes,m){
 if(bytes.length!==m.size||createHash('sha256').update(bytes).digest('hex')!==m.sha256)throw Error('Package integrity failure');
 return true;
}
if(process.argv[2]==='selftest'){
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const data=Buffer.from('OBREA synthetic package');
 const manifest=Buffer.from(JSON.stringify({schema:1,build:2,size:data.length,sha256:createHash('sha256').update(data).digest('hex')}));
 const sig=sign(null,manifest,privateKey);
 const m=verifyManifest(manifest,sig,publicKey,1);
 assert.equal(verifyPackage(data,m),true);
 assert.throws(()=>verifyManifest(Buffer.concat([manifest,Buffer.from(' ')]),sig,publicKey,1));
 assert.throws(()=>verifyManifest(manifest,sig,publicKey,2));
 assert.throws(()=>verifyPackage(Buffer.from('invalid'),m));
 console.log('4/4 updater primitive tests passed. Ephemeral test key only; no update channel configured.');
}
