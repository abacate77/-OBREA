import {existsSync,writeFileSync,renameSync,readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {root,session,artifact,openMemory,event,state,rememberArtifact,syncWorkflow} from './core-store.mjs';
const [cmd,id,...args]=process.argv.slice(2);
let db;
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const token=x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]{1,80}$/.test(x);
function input(dir,name){const a=artifact(dir,name,2*1024*1024);rememberArtifact(db,a);return JSON.parse(a.bytes.toString('utf8').replace(/^\uFEFF/,''))}
function report(dir,kind,value){
 const folder=join(dir,'analysis');mkdirSync(folder,{recursive:true});
 const name='analysis/'+kind+'-'+randomUUID()+'.json';
 writeFileSync(join(dir,name),JSON.stringify(value,null,2),{flag:'wx'});
 rememberArtifact(db,artifact(dir,name));event(db,kind,name,{report:name,...(typeof value.pass==='boolean'?{pass:value.pass}:{})});state(db,'last-'+kind,{report:name});
 console.log(JSON.stringify({...value,report:name}));
 return value;
}
function workflow(dir){return input(dir,'workflow.json')}
function graphCheck(g){
 assert(Array.isArray(g.nodes)&&g.nodes.length<=1000&&Array.isArray(g.edges)&&g.edges.length<=3000,'Graph size/schema invalid');
 const nodes=new Map();
 for(const n of g.nodes){assert(token(n.id)&&!nodes.has(n.id)&&['component','requirement','evidence','test','frontend','backend','database','service','unknown'].includes(n.type),'Invalid/duplicate node');assert(['observed','inferred','unknown','planned'].includes(n.status),'Explicit provenance required');nodes.set(n.id,n)}
 for(const e of g.edges)assert(nodes.has(e.from)&&nodes.has(e.to)&&token(e.type),'Dangling or invalid edge');
 return nodes;
}
function verifyEvidence(dir,items){
 return items.map(x=>{try{return {file:x.file,pass:artifact(dir,x.file).sha256===x.sha256}}catch{return {file:x.file,pass:false}}});
}
try{
 const dir=session(id);db=openMemory(dir);
 if(cmd==='planner'){
  const x=input(dir,args[0]);
  assert(['web','windows','android','game','multi'].includes(x.platform)&&['rebuild','design','audit'].includes(x.mode),'Invalid platform/mode');
  assert(Number.isInteger(x.states)&&x.states>=1&&x.states<=1000,'States must be 1..1000');
  const f=x.features??[];assert(Array.isArray(f)&&f.every(y=>['backend','motion','audio','game'].includes(y)),'Unknown feature');
  const score=x.states+f.length*4+(x.platform==='multi'?12:0);
  const profile=score>30?'deep':score>8?'standard':'low';
  const stages=['scope','inventory','observe','specify',...(x.mode==='rebuild'&&f.includes('backend')?['backend']:[]),...(x.mode!=='audit'?['design',...(f.includes('motion')?['motion']:[]),'implement']:[]),'crosscheck',...(x.mode!=='audit'?['refine']:[]),'quality','handoff'];
  report(dir,cmd,{platform:x.platform,mode:x.mode,features:f,complexity:score,profile,stages,batches:Math.ceil(x.states/10),workflowCommand:['workflow','init',id,x.platform,x.mode,f.join(',')],note:'Planning heuristic; confirm scope and module availability before use'});
 }else if(cmd==='discovery'){
  const x=input(dir,args[0]);
  assert(Array.isArray(x.states)&&x.states.length>0&&x.states.length<=500&&Array.isArray(x.edges)&&x.edges.length<=2000,'Invalid navigation capture');
  const ids=new Set();for(const s of x.states){assert(token(s.name)&&!ids.has(s.name)&&Array.isArray(s.elements),'Invalid state');ids.add(s.name)}
  for(const e of x.edges)assert(ids.has(e.from)&&ids.has(e.to)&&typeof e.action==='string','Invalid navigation edge');
  const visited=new Set([x.states[0].name]);let changed=true;while(changed){changed=false;for(const e of x.edges)if(visited.has(e.from)&&!visited.has(e.to)){visited.add(e.to);changed=true}}
  report(dir,cmd,{states:x.states.map(s=>({id:s.name,controls:s.elements.length})),edges:x.edges,reachable:[...visited],unreachable:[...ids].filter(n=>!visited.has(n)),coverage:'observed states only; no claim of complete target exploration'});
 }else if(cmd==='design'){
  const x=input(dir,args[0]);assert(Array.isArray(x.states)&&x.states.length<=500,'Invalid capture');
  const colors=new Set(),fonts=new Set(),screens=[];
  for(const s of x.states){assert(Array.isArray(s.elements)&&s.elements.length<=2000,'Invalid controls');const elements=s.elements.map(e=>{const b=e.box;assert(b&&[b.x,b.y,b.w,b.h].every(finite)&&b.w>=0&&b.h>=0,'Invalid geometry');for(const c of [e.color,e.background])if(typeof c==='string')colors.add(c);if(typeof e.font==='string')fonts.add(e.font);return {tag:e.tag,box:b,color:e.color,background:e.background,font:e.font,size:e.size}});const gaps=[];for(let i=1;i<elements.length;i++){const a=elements[i-1].box,b=elements[i].box;gaps.push({vertical:b.y-a.y-a.h,horizontal:b.x-a.x-a.w})}screens.push({name:s.name,elements,gaps})}
  report(dir,cmd,{colors:[...colors],fonts:[...fonts],screens,note:'Measured DOM geometry; gaps follow capture order, not inferred layout rules'});
 }else if(cmd==='motion'){
  const x=input(dir,args[0]);assert(Array.isArray(x.samples)&&x.samples.length>=2&&x.samples.length<=2000,'Need 2..2000 tracked samples');
  const s=x.samples;assert(s.every(a=>[a.t,a.x,a.y].every(finite))&&s.every((a,i)=>!i||a.t>s[i-1].t),'Samples require increasing milliseconds');
  const segments=[];for(let i=1;i<s.length;i++){const a=s[i-1],b=s[i],dt=(b.t-a.t)/1000;segments.push({t:b.t,speed:Math.hypot(b.x-a.x,b.y-a.y)/dt})}
  const duration=s.at(-1).t-s[0].t,dist=segments.reduce((a,b,i)=>a+b.speed*(s[i+1].t-s[i].t)/1000,0);
  const first=segments[0].speed,last=segments.at(-1).speed;const trend=segments.every(a=>Math.abs(a.speed-first)<1e-6)?'constant':last>first?'accelerating overall':last<first?'decelerating overall':'variable';
  report(dir,cmd,{durationMs:duration,distancePx:dist,meanSpeedPxSec:dist/(duration/1000),peakSpeedPxSec:Math.max(...segments.map(a=>a.speed)),trend,segments,note:'Derived from provided tracked samples; no automatic object tracking or exact easing identification'});
 }else if(cmd==='architecture'||cmd==='graph'){
  const g=input(dir,args[0]),nodes=graphCheck(g);
  for(const n of g.nodes)if(n.status==='observed'){assert(typeof n.evidence==='string','Observed node requires evidence');rememberArtifact(db,artifact(dir,n.evidence))}
  const requirements=g.nodes.filter(n=>n.type==='requirement'),trace=requirements.map(n=>({id:n.id,tests:g.edges.filter(e=>e.from===n.id&&nodes.get(e.to).type==='test').map(e=>e.to),evidence:g.edges.filter(e=>e.from===n.id&&nodes.get(e.to).type==='evidence').map(e=>e.to)}));
  report(dir,cmd,{nodes:g.nodes,edges:g.edges,trace,uncovered:trace.filter(n=>!n.tests.length||!n.evidence.length).map(n=>n.id),unknown:g.nodes.filter(n=>n.status==='unknown'||n.status==='inferred').map(n=>n.id),note:'Declared relationships; does not discover private backend internals'});
 }else if(cmd==='dependencies'){
  const r=spawnSync(process.execPath,[join(root,'scripts','module-router.mjs'),'status'],{encoding:'utf8',timeout:45000,maxBuffer:1024*1024,windowsHide:true});assert(r.status===0,'Module status failed');
  const m=JSON.parse(r.stdout).modules,lock=JSON.parse(readFileSync(join(root,'engines.lock.json'),'utf8'));
  const engines=Object.entries(lock.engines).map(([name,e])=>{const r=spawnSync('git',['-C',join(root,'engines',name),'rev-parse','HEAD'],{encoding:'utf8',timeout:3000,windowsHide:true});return {name,pinned:r.status===0&&r.stdout.trim()===e.commit}});
  report(dir,cmd,{node:process.version,nodeSupported:Number(process.versions.node.split('.')[0])>=22,modules:m.map(x=>({id:x.id,state:x.state,license:x.license})),engines,note:'Presence and revision checks, not full compatibility or licensing certification'});
 }else if(cmd==='benchmark'||cmd==='regression'){
  const a=input(dir,args[0]),b=input(dir,args[1]);
  assert(Array.isArray(a.metrics)&&Array.isArray(b.metrics)&&a.metrics.length>0&&a.metrics.length<=100&&a.metrics.length===b.metrics.length,'Metric set mismatch');
  const map=new Map(b.metrics.map(x=>[x.id,x]));assert(map.size===b.metrics.length&&new Set(a.metrics.map(x=>x.id)).size===a.metrics.length,'Duplicate metric');
  const metrics=a.metrics.map(x=>{const y=map.get(x.id);assert(token(x.id)&&y&&x.unit===y.unit&&x.direction===y.direction&&['lower','higher'].includes(x.direction)&&finite(x.value)&&finite(y.value)&&finite(x.tolerance)&&x.tolerance>=0,'Metric schema mismatch');const delta=y.value-x.value;return {id:x.id,unit:x.unit,before:x.value,after:y.value,delta,pass:x.direction==='lower'?delta<=x.tolerance:delta>=-x.tolerance}});
  const tests=Array.isArray(b.tests)?b.tests:[],prior=Array.isArray(a.tests)?a.tests:[];
  assert(prior.length<=500&&tests.length<=500,'Too many tests');
  assert([...prior,...tests].every(x=>token(x.id)&&typeof x.pass==='boolean')&&new Set(prior.map(x=>x.id)).size===prior.length&&new Set(tests.map(x=>x.id)).size===tests.length,'Invalid or duplicate tests');
  const missing=prior.filter(t=>!tests.some(y=>y.id===t.id)).map(t=>t.id),failed=tests.filter(t=>!t.pass).map(t=>t.id);
  const pass=metrics.every(m=>m.pass)&&!missing.length&&!failed.length&&(cmd==='benchmark'||(prior.length>0&&tests.length>0));
  report(dir,cmd,{pass,metrics,missingTests:missing,failedTests:failed,note:'Compares provided measured records; not proof tests were executed'});if(!pass)process.exitCode=2;
 }else if(cmd==='recovery'){
  const w=workflow(dir),sync=syncWorkflow(dir,db),checks=[];
  for(const st of w.stages)if(st.status==='passed'){const e=[...(st.evidence??[])].reverse().find(x=>x.outcome==='passed');checks.push({stage:st.id,files:verifyEvidence(dir,e?.files??[]),missingRecord:!e||!e.files?.length})}
  const invalid=checks.filter(c=>c.missingRecord||c.files.some(f=>!f.pass)).map(c=>c.stage);
  report(dir,cmd,{next:sync.next,completed:sync.completed,invalid,checks,action:invalid.length?'review scope/evidence; reopen earliest invalid stage if permitted':'resume recorded next stage',note:'Does not replay side effects or assume interrupted actions succeeded'});
 }else if(cmd==='auditor'){
  const w=workflow(dir),checks=w.stages.map(st=>{const e=[...(st.evidence??[])].reverse().find(x=>x.outcome==='passed');return {id:st.id,status:st.status,pass:st.status==='passed'&&!!e?.files?.length&&verifyEvidence(dir,e.files).every(x=>x.pass)}});
  const pass=checks.every(x=>x.pass);report(dir,cmd,{pass,checks,blockers:checks.filter(x=>!x.pass).map(x=>x.id),note:'Independent bookkeeping/integrity check, not security or functional certification'});if(!pass)process.exitCode=2;
 }else throw Error('advanced planner|discovery|design|motion|architecture|dependencies|regression|benchmark|graph|recovery|auditor ID [JSON inputs]');
}catch(e){console.error(e.message);process.exitCode=1}finally{db?.close()}
