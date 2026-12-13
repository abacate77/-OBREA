import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import {spawnSync} from 'node:child_process';
import {root} from './core-store.mjs';
const cli=join(root,'obunga.mjs');let checks=0;
function check(label,code,args,expectedError){
 const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:100000,maxBuffer:1024*1024,windowsHide:true,shell:false});
 assert.equal(r.status,code,label+': '+(r.stderr??'')+' '+(r.stdout??''));
 if(expectedError)assert.match(r.stderr,expectedError,label);
 checks++;console.log('PASS '+label);return r.stdout.trim();
}
const dir=check('Create session',0,['new-session']),id=basename(dir);
writeFileSync(join(dir,'scope.md'),'Authorized synthetic OBREA regression fixture only.');
check('Managed AutoRefine',0,['resource','run',id,'standard','refine']);
const fixture=JSON.parse(readFileSync(join(dir,'autorefine-fixture','result.json'),'utf8'));
assert.equal(fixture.final,0);assert.equal(fixture.history.filter(h=>h.accepted).length,3);assert.equal(fixture.states,3);
check('Workflow init',0,['workflow','init',id,'web','design']);
check('Scope record',0,['workflow','record',id,'scope','passed','scope.md']);
const sync=JSON.parse(check('Workflow sync',0,['memory','sync',id]));assert.equal(sync.imported,0);assert.equal(sync.next,'inventory');
const note=['memory','note',id,'decision','fixture','Synthetic test only'];
assert.equal(JSON.parse(check('Record note',0,note)).added,true);
assert.equal(JSON.parse(check('Deduplicate note',0,note)).added,false);
function compare(state,candidate,code){
 return JSON.parse(check(state+' '+candidate,code,['crosscheck',id,'autorefine-fixture/reference-'+state+'.png','autorefine-fixture/'+candidate+'-'+state+'.png','0']));
}
const a=compare('home','initial',2),b=compare('home','attempt-3',0);
const c=compare('settings','initial',2),d=compare('settings','attempt-3',0);
const decision=JSON.parse(check('Multi-state improvement',0,['refine','evaluate',id,a.report,b.report,c.report,d.report]));
assert.equal(decision.noVisualRegression,true);assert.equal(decision.visualWithinTolerance,true);
check('Reject worsening',2,['refine','evaluate',id,b.report,a.report]);
writeFileSync(join(dir,'fabricated-score.json'),JSON.stringify({...a,changedFraction:0}));
check('Reject false score',1,['refine','evaluate',id,'fabricated-score.json',b.report],/Reported visual score does not match evidence/);
check('Evidence integrity',0,['memory','verify',id]);
const context=JSON.parse(check('Context deduplication',0,['resource','context',id,'scope.md','scope.md']));assert.equal(context.files.length,1);
check('Reject unknown resource job',1,['resource','run',id,'low','unknown'],/Unknown profile or allowlisted task/);
check('Managed memory job',0,['resource','run',id,'low','memory']);
writeFileSync(join(dir,'mutable-fixture.txt'),'before');check('Index test artifact',0,['memory','index',id,'mutable-fixture.txt']);
writeFileSync(join(dir,'mutable-fixture.txt'),'after');check('Detect changed evidence',2,['memory','verify',id]);
console.log(JSON.stringify({pass:true,checks,session:id,fixtureFinal:fixture.final,scope:'synthetic local only'}));
