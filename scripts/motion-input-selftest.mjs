import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {join,basename} from 'node:path';
import {writeFileSync,readFileSync} from 'node:fs';
import {root,session,openMemory,artifact,rememberArtifact,event} from './core-store.mjs';
const cli=join(root,'obunga.mjs');
function run(name,args){
 const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:60000,maxBuffer:2*1024*1024,windowsHide:true,shell:false});
 assert.equal(r.status,0,name+': '+r.stderr+' '+r.stdout);
 console.log('PASS '+name);return r.stdout.trim();
}
const dir=run('session',['new-session']).split('\n').at(-1),id=basename(dir);
writeFileSync(join(dir,'scope.md'),'Authorized synthetic local motion and input fixtures only.');
run('video tracking',['motion-video','selftest',id]);
run('mobile browser gestures',['gesture-selftest',id]);
run('owned Windows keyboard fixture',['key-selftest',id]);
const touch=JSON.parse(readFileSync(join(dir,'gesture-fixture','result.json'),'utf8'));
const keys=JSON.parse(readFileSync(join(dir,'key-fixture','result.json'),'utf8').replace(/^\uFEFF/,''));
assert.equal(touch.pass,true);assert.equal(keys.pass,true);assert.equal(touch.events,24);assert.equal(keys.eventsPerRun,11);
const db=openMemory(session(id));
try{
 for(const name of ['gesture-fixture/result.json','gesture-fixture/recorded-sequence.json','key-fixture/result.json','key-fixture/recorded-sequence.json','key-fixture/keys.csv'])rememberArtifact(db,artifact(dir,name));
 event(db,'input','fixture-summary',{gestureEvents:touch.events,keyEvents:keys.eventsPerRun,gestureTimingMs:touch.maxTimingDeltaMs,keyTimingMs:keys.maxTimingDeltaMs});
}finally{db.close()}
console.log(JSON.stringify({pass:true,checks:3,session:id,gestureEvents:touch.events,keyEvents:keys.eventsPerRun,gestureTimingMs:touch.maxTimingDeltaMs,keyTimingMs:keys.maxTimingDeltaMs,scope:'synthetic video, mobile Chromium, owned Windows fixture only'}));
