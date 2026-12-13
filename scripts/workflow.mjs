import {existsSync,readFileSync,writeFileSync,renameSync,realpathSync,statSync,mkdirSync} from 'node:fs';
import {join,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {openMemory,syncWorkflow} from './core-store.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const [cmd,id,...args]=process.argv.slice(2);
const valid=/^[a-zA-Z0-9-]+$/;
const fail=m=>{throw Error(m)};
function session(){
 if(!valid.test(id??''))fail('Valid session ID required');
 const folder=join(root,'sessions',id);
 if(!existsSync(join(folder,'scope.md')))fail('Session not found');
 return folder;
}
function save(file,data){
 const tmp=file+'.'+randomUUID()+'.tmp';
 writeFileSync(tmp,JSON.stringify(data,null,2)+'\n',{encoding:'utf8',flag:'wx'});
 renameSync(tmp,file);
 const dir=dirname(file);let db;
 try{db=openMemory(dir);syncWorkflow(dir,db)}catch(e){console.error('Workflow saved; memory sync needs retry: '+e.message)}finally{db?.close()}
}
function hash(b){return createHash('sha256').update(b).digest('hex')}
function plan(platform,mode,features){
 const controls={web:['playwright-cli'],windows:['flaui','windows-provider'],android:['maestro','adb','scrcpy'],game:['rea-games'],multi:['playwright-cli','flaui','windows-provider','maestro','adb','scrcpy']};
 if(!Object.hasOwn(controls,platform))fail('Platform: web, windows, android, game, multi');
 if(!['rebuild','design','audit'].includes(mode))fail('Mode: rebuild, design, audit');
 const capture=[...controls[platform],'openai-skills','ffmpeg','opencv','paddleocr'];
 const visual=['craft','impeccable','ui-ux-pro-max','figma','pixelmatch','opencv'];
 const motion=features.includes('motion');
 const audio=features.includes('audio');
 const game=platform==='game'||features.includes('game');
 const backend=mode==='rebuild'&&features.includes('backend');
 const stages=[];
 const add=(id,modules,output,check)=>stages.push({id,modules:[...new Set(modules)],output,check,status:'pending',attempts:0,evidence:[]});
 add('scope',['superpowers','sqlite'],'Confirmed scope, permissions, target/platform, deliverables, constraints','No access before explicit authorization; separate original from candidate');
 add('inventory',['superpowers','rea',...controls[platform],'rea-companion'],'Architecture hypothesis, UI/state inventory, evidence index','Inspect authorized source only; otherwise documented interfaces and observable behavior; mark unknowns');
 add('observe',[...capture,...(game?['rea-games']:[]),...(audio?['whisper']:[])],'Comparable captures, state map, interactions and measurements','Use synthetic accounts/data; capture matching viewport/state; no private content');
 add('specify',['superpowers','rea-companion',...(game?['gamedev','rea-games']:[])],'Traceable requirements, acceptance cases, dependency plan','Each requirement cites an observation or is explicitly labeled a new design decision');
 if(backend)add('backend',['superpowers','rea-companion','openai-skills','performance-profiler'],'Independent backend/API contract and tests','Only owned/authorized code or public documented contracts; mock unknown services; no private endpoint discovery');
 if(mode!=='audit'){
  add('design',visual,'Original or authorized design specification and components','Compare approved reference states; use Figma only if connected and authorized; preserve licenses');
  if(motion)add('motion',['hyperframes','remotion','ffmpeg','opencv'],'Timing, state transitions, motion tests','Use authorized captures; review Remotion license; no paid execution without approval');
  add('implement',['superpowers','craft','rea-companion',...(game?['gamedev','rea-games']:[]),...(platform==='web'||platform==='multi'?['vercel']:[])],'Independent implementation and unit/integration tests','Test-first where feasible; original code; no private assets, credentials or protection bypass');
 }
 add('crosscheck',['rea-companion','pixelmatch','opencv',...controls[platform],...(game?['rea-games']:[]),...(motion?['ffmpeg']:[])],'State-by-state behavioral and visual diffs with numeric results','Same viewport, inputs, timing and data; separate visual/behavior checks; report coverage and exclusions');
 if(mode!=='audit')add('refine',['superpowers','pixelmatch','opencv','rea-companion'],'Bounded discrepancy fixes and regression evidence','Fix only observed discrepancies; retest affected and dependent states; stop after 3 attempts or no progress');
 add('quality',['superpowers','openai-skills','performance-profiler',...(platform==='web'||platform==='multi'?['vercel']:[])],'Security, performance, accessibility and regression report','Measure against agreed baseline; only approved defensive tests; no implicit deployment');
 add('handoff',['sqlite','rea-companion','superpowers'],'Coverage summary, limitations, reproducible artifacts and checkpoint','No parity claims beyond evidence; no publishing or transfer without permission');
 return stages.map((s,i)=>({...s,dependsOn:i?[stages[i-1].id]:[]}));
}
function evidence(folder,names){
 if(!names.length)fail('Evidence file(s) required');
 const base=realpathSync(folder);
 return names.map(name=>{
  const path=realpathSync(join(folder,name)), rel=relative(base,path);
  if(!rel||rel.startsWith('..')||isAbsolute(rel)||!statSync(path).isFile())fail('Evidence must be a file inside this session');
  if(statSync(path).size>32*1024*1024)fail('Evidence exceeds 32 MiB; use a bounded report with hashes');
  return {file:rel,sha256:hash(readFileSync(path))};
 });
}
function next(p){return p.stages.find(s=>s.status!=='passed')??null}
try{
 const folder=session(),file=join(folder,'workflow.json');
 if(cmd==='init'){
  if(existsSync(file))fail('Workflow already exists; use status');
  const [platform,mode,flags='']=args;
  const features=flags.split(',').filter(Boolean);
  if(features.some(x=>!['backend','motion','audio','game'].includes(x)))fail('Unknown feature');
  const p={schema:1,platform,mode,features,created:new Date().toISOString(),policy:'authorized clean-room only; stage 1 requires confirmed scope; no automatic target access',stages:plan(platform,mode,features)};
  save(file,p);console.log(JSON.stringify(p,null,2));
 }else{
  if(!existsSync(file))fail('Initialize workflow first');
  const p=JSON.parse(readFileSync(file,'utf8')),s=next(p);
  if(cmd==='status'){console.log(JSON.stringify({next:s?.id??null,completed:p.stages.filter(x=>x.status==='passed').length,total:p.stages.length,stages:p.stages},null,2))}
  else if(cmd==='record'){
   const [stage,outcome,...files]=args;
   if(!s||s.id!==stage)fail('Out of order; next stage is '+(s?.id??'none'));
   if(!['passed','failed','blocked'].includes(outcome))fail('Outcome: passed, failed, blocked');
   if(s.attempts>=3)fail('Attempt budget exhausted; review with user');
   const ev=evidence(folder,files);
   if(stage==='scope'&&outcome==='passed'&&!ev.some(x=>x.file==='scope.md'&&readFileSync(join(folder,x.file),'utf8').trim()!=='# scope'))fail('Confirmed scope document required');
   s.attempts++;s.status=outcome;s.evidence.push({outcome,at:new Date().toISOString(),files:ev});
   save(file,p);console.log(JSON.stringify({stage,outcome,next:next(p)?.id??null,attempts:s.attempts}));
  }else if(cmd==='reopen'){
   const [stage,...files]=args;const i=p.stages.findIndex(x=>x.id===stage);
   if(i<1||p.stages[i].status!=='passed')fail('Only a previously passed non-scope stage can be reopened');
   if(p.stages[i].attempts>=3)fail('Attempt budget exhausted; review with user');
   const ev=evidence(folder,files);
   for(const st of p.stages.slice(i)){st.status='pending';st.evidence.push({outcome:'invalidated',at:new Date().toISOString(),files:ev})}
   save(file,p);console.log(JSON.stringify({reopened:stage,next:next(p)?.id}));
  }else fail('workflow init ID PLATFORM MODE [backend,motion,audio,game] | status ID | record ID STAGE OUTCOME FILE... | reopen ID STAGE FILE...');
 }
}catch(e){console.error(e.message);process.exitCode=1}
