import {existsSync,readFileSync,writeFileSync,mkdirSync,statfsSync,openSync,closeSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {root,session,artifact,openMemory,event,rememberArtifact} from './core-store.mjs';
import {discover} from './providers.mjs';
const [cmd,id,...args]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const has=(...p)=>existsSync(join(root,...p));
const probe=(f,a)=>{const r=spawnSync(f,a,{encoding:'utf8',timeout:5000,windowsHide:true,shell:false});return r.status===0};
const locks=['engines.lock.json','modules.lock.json','tools.lock.json','runtime-deps/archives.lock.json','runtime-deps/package-lock.json','runtime-deps/requirements-windows.txt','adapters/flaui/Obrea.FlaUI.csproj','install-modules.ps1','install-runtimes.ps1','install-media.ps1','scripts/dependency-consent.mjs'];
const fingerprint=()=>sha(JSON.stringify(locks.map(p=>[p,sha(readFileSync(join(root,p)))])));
let db,fd;const installLock=join(root,'dependency-install.lock');
function build(dir,mode){
 if(mode!=='all'&&mode!=='workflow')throw Error('Choose all or workflow');
 const w=mode==='all'?null:json(join(dir,'workflow.json'));
 const m=json(join(root,'modules.lock.json')).entries;
 const selected=new Set(mode==='all'?[...m.map(x=>x.id),'rea','rea-companion','rea-games','craft','adb','scrcpy','ffmpeg','windows-provider']:w.stages.flatMap(s=>s.modules));
 const d=discover(),rows=[];
 const add=(id,label,forModules,present,installer,requires=[],note='',source='')=>{
  const used=forModules.filter(x=>selected.has(x));if(!used.length)return;
  rows.push({id,label,modules:used,status:present?'present':installer?'missing':'manual',installer,requires,note,source,cost:'No paid purchase authorized; check applicable license/service terms',diskEstimate:'not measured'});
 };
 const ref=m.filter(x=>x.kind==='reference'&&selected.has(x.id));
 for(const x of ref){
  const p=join(root,'modules',x.id),r=spawnSync('git',['-C',p,'rev-parse','HEAD'],{encoding:'utf8',timeout:3000,windowsHide:true});
  const good=r.status===0&&r.stdout.trim()===x.commit&&x.paths.every(y=>existsSync(join(p,y)));
  add('ref-'+x.id,'Referências '+x.id,[x.id],good,'reference',['git'],'Somente material de referência; não executa scripts upstream.', 'https://github.com/'+x.repo);
 }
 const el=json(join(root,'engines.lock.json')).engines;
 for(const [key,alias] of Object.entries({rea:'rea',companion:'rea-companion',games:'rea-games',craft:'craft'})){
  const r=spawnSync('git',['-C',join(root,'engines',key),'rev-parse','HEAD'],{encoding:'utf8',timeout:3000,windowsHide:true});
  const ok=r.status===0&&r.stdout.trim()===el[key].commit;
  add('engine-'+key,'Motor '+key,[alias],ok,null,['git'],'Use o instalador base oficial da OBREA; não sobrescrever revisão divergente.',el[key].repository);
 }
 add('rea-runtime','Servidor MCP REA',['rea'],!!d.rea,null,[],'Instalação/registro do MCP exige fluxo oficial; presença não comprova conexão.','https://github.com/morluto/rea');
 const js=['pixelmatch','onnxruntime','playwright-cli'];
 add('javascript','Pacote Node: Pixelmatch, pngjs, ONNX Runtime, Playwright CLI',js,['pixelmatch','pngjs','onnxruntime-node','@playwright/cli'].every(x=>has('runtime-js','node_modules',x,'package.json')),'javascript',['npm'],'Instala o grupo inteiro via npm ci com lock e scripts desativados.','https://registry.npmjs.org/');
 add('python','Python 3.12, OpenCV, PaddleOCR, PaddlePaddle',['opencv','paddleocr'],has('runtime-python','Scripts','python.exe')&&has('runtime-python','Lib','site-packages','cv2')&&has('runtime-python','Lib','site-packages','paddleocr'),'python',['uv'],'Instala o grupo inteiro no ambiente local; modelos OCR não inclusos.','https://pypi.org/');
 add('flaui','FlaUI UIA2/UIA3',['flaui'],has('runtime-flaui','Obrea.FlaUI.dll'),'flaui',['dotnet'],'Compila adaptador local com NuGet; requer SDK .NET 10.','https://api.nuget.org/');
 add('ffmpeg','FFmpeg',['ffmpeg'],!!d.ffmpeg,'media',['curl'],'ZIP fixado com SHA-256.','https://github.com/FFmpeg-Builds/FFmpeg-Builds');
 add('scrcpy','Scrcpy',['scrcpy'],!!d.scrcpy,'media',['curl'],'ZIP fixado com SHA-256.','https://github.com/Genymobile/scrcpy');
 add('whisper','Whisper.cpp',['whisper'],has('tools','whisper','Release','whisper-cli.exe'),'archive',['curl'],'Binário CPU; pesos do modelo não inclusos.','https://github.com/ggml-org/whisper.cpp');
 add('java21','Temurin Java 21',['maestro'],has('tools','java21','jdk-21.0.13.1+2-jre','bin','java.exe'),'archive',['curl'],'JRE portátil verificado.','https://github.com/adoptium/temurin21-binaries');
 add('maestro','Maestro',['maestro'],has('tools','maestro','maestro','bin','maestro.bat'),'archive',['curl','java21'],'CLI portátil; necessita Java e dispositivo autorizado.','https://github.com/mobile-dev-inc/Maestro');
 add('adb','Android Platform Tools / ADB',['adb','maestro','scrcpy'],!!d.adb,null,[],'Usa ADB existente (incluindo MuMu); instalação oficial separada se ausente.','https://developer.android.com/tools/releases/platform-tools');
 add('android-device','Dispositivo Android ou emulador',['adb','maestro','scrcpy'],false,null,[],'Verificar dispositivo autorizado; MuMu é opcional. Não iniciar nem conectar automaticamente.','');
 add('browser','Navegador Chromium/Edge/Chrome',['playwright-cli'],[process.env.OBREA_CHROME,'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].some(x=>x&&existsSync(x)),null,[],'Usar navegador existente ou instalar pelo canal oficial.','');
 add('craft-cli','Craft Anything CLI',['craft'],has('engines','craft-portable',el.craft.windowsX64.cli),null,[],'Instalador base confere hash e Authenticode.','https://github.com/storytold/craft-anything');
 add('figma-connection','Conexão oficial Figma',['figma'],false,null,[],'Opcional; verificar conexão, permissões e custos separadamente.','https://www.figma.com/');
 add('remotion-runtime','Remotion runtime',['remotion'],false,null,[],'Opcional; revisão de licença e versão necessária antes de instalar.','https://github.com/remotion-dev/remotion');
 add('hyperframes-runtime','Hyperframes runtime',['hyperframes'],false,null,[],'Opcional; referência instalada não equivale a renderizador. Revisar dependências do projeto.','https://github.com/heygen-com/hyperframes');
 add('ocr-models','Modelos OCR',['paddleocr'],false,null,[],'Modelos ainda não gerenciados; conferir licença, tamanho, versão e caminho antes de baixar.','https://github.com/PaddlePaddle/PaddleOCR');
 add('whisper-model','Modelo Whisper',['whisper'],false,null,[],'Modelo ainda não gerenciado; escolher idioma/tamanho e verificar hash/licença antes de baixar.','https://github.com/ggml-org/whisper.cpp');
 add('sqlite','SQLite integrado ao Node',['sqlite'],Number(process.versions.node.split('.')[0])>=22,null,[],'Usado pela memória local; não requer instalação separada.','https://nodejs.org/');
 add('windows-provider','Controlador Win32 da OBREA',['windows-provider'],has('scripts','windows-provider.ps1'),null,[],'Incluído no pacote base.','');
 add('mumu','MuMu Player (opcional)',['adb','maestro','scrcpy'],!!d.mumu,null,[],'Alternativa ao dispositivo físico; não é obrigatório instalar.','https://www.mumuplayer.com/');
 const needed=new Set(['node','git',...rows.flatMap(x=>x.requires)]);
 const tools={node:[process.execPath,['--version']],git:['git',['--version']],npm:['where.exe',['npm.cmd']],uv:['uv',['--version']],dotnet:['dotnet',['--version']],curl:['curl.exe',['--version']]};
 for(const key of needed){if(!tools[key])continue;const [f,a]=tools[key];rows.unshift({id:key,label:key,modules:[],status:probe(f,a)?'present':'manual',installer:null,requires:[],note:'Pré-requisito externo; se ausente, apresentar método oficial e pedir autorização separada.',source:''})}
 return rows;
}
function runInstall(row){
 const ps=['-NoProfile','-File'];
 let name,extra=[];
 if(row.installer==='reference'){name='install-modules.ps1';extra=['-OnlyId',row.id.slice(4)]}
 else if(row.installer==='media'){name='install-media.ps1';extra=['-OnlyName',row.id]}
 else if(row.installer==='archive'){name='install-runtimes.ps1';extra=['-Media','-OnlyArchive',row.id]}
 else if(['javascript','python','flaui'].includes(row.installer)){name='install-runtimes.ps1';extra=['-'+({javascript:'JavaScript',python:'Python',flaui:'FlaUI'}[row.installer])]}
 else throw Error('Not an approved automatic installer');
 const r=spawnSync('powershell.exe',[...ps,join(root,name),'-Root',root,...extra],{stdio:'inherit',shell:false,timeout:240000,windowsHide:true});
 return r.status===0;
}
try{
 const dir=session(id);db=openMemory(dir);
 if(cmd==='plan'){
  const mode=args[0]??'workflow',rows=build(dir,mode),plan={schema:1,session:id,mode,created:new Date().toISOString(),fingerprint:fingerprint(),rows,notice:'Somente diagnóstico. Mostrar a lista inteira e aguardar autorização expressa por ID ou grupo; sem downloads nesta etapa. Itens manuais exigem aprovação separada. Presença não é teste funcional.'};
  const name='dependencies-'+randomUUID()+'.json',bytes=Buffer.from(JSON.stringify(plan,null,2));writeFileSync(join(dir,name),bytes,{flag:'wx'});rememberArtifact(db,artifact(dir,name));event(db,'dependencies','plan',{file:name,sha256:sha(bytes)});
  console.log(JSON.stringify({file:name,sha256:sha(bytes),...plan},null,2));
 }else if(cmd==='apply'){
  try{fd=openSync(installLock,'wx')}catch(e){if(e.code==='EEXIST')throw Error('Dependency operation active or stale lock; review before retrying');throw e}
  writeFileSync(fd,JSON.stringify({pid:process.pid,session:id,started:new Date().toISOString()}));
  const [name,digest,decision,...ids]=args;
  const a=artifact(dir,name,2*1024*1024);if(a.sha256!==digest)throw Error('Plan digest mismatch; request new approval');
  const plan=JSON.parse(a.bytes);if(!db.prepare("SELECT 1 FROM obrea_events WHERE kind='dependencies' AND key='plan' AND payload=?").get(JSON.stringify({file:name,sha256:digest})))throw Error('Plan not registered in this session');if(plan.session!==id||plan.schema!==1||plan.fingerprint!==fingerprint())throw Error('Plan no longer matches installed catalog');
  if(!['approve','decline'].includes(decision))throw Error('Explicit approve or decline required');
  const used=db.prepare("SELECT payload FROM obrea_events WHERE kind='dependencies' AND key IN ('approved','declined')").all().some(x=>JSON.parse(x.payload).plan===name);
  if(used)throw Error('Plan already decided; create a fresh plan for remaining items');
  if(decision==='decline'){if(ids.length)throw Error('Decline takes no IDs');event(db,'dependencies','declined',{plan:name,sha256:digest});console.log('Declined; no installation');}
  else{
   if(!ids.length||new Set(ids).size!==ids.length)throw Error('List unique approved IDs explicitly');
   const now=build(dir,plan.mode),selected=new Set(ids);
   const original=new Map(plan.rows.map(x=>[x.id,x]));
   for(const key of ids){const old=original.get(key),fresh=now.find(x=>x.id===key);if(!old||old.status!=='missing'||!old.installer||!fresh||fresh.installer!==old.installer)throw Error('Not an installable item in the approved plan: '+key)}
   for(const key of ids){const row=now.find(x=>x.id===key);for(const dep of row.requires){const r=now.find(x=>x.id===dep);if(!r||r.status!=='present'&&!selected.has(dep))throw Error('Unapproved or absent prerequisite: '+dep)}}
   const disk=statfsSync(root);if(disk.bavail*disk.bsize<2*1024**3)throw Error('Less than 2 GiB free; review storage before installing');
   event(db,'dependencies','approved',{plan:name,sha256:digest,ids});
   const results=[];
   for(const row of now.filter(x=>selected.has(x.id))){
    if(row.status==='present'){results.push({id:row.id,status:'already-present'});continue}
    const current=build(dir,plan.mode);
    if(row.requires.some(dep=>current.find(x=>x.id===dep)?.status!=='present')){results.push({id:row.id,status:'blocked-prerequisite'});continue}
    const ok=runInstall(row);
    const after=build(dir,plan.mode).find(x=>x.id===row.id);
    results.push({id:row.id,status:ok&&after?.status==='present'?'installed-presence-verified':'failed-or-unverified'});
   }
   event(db,'dependencies','result',{plan:name,results});console.log(JSON.stringify({results,unapproved:plan.rows.filter(x=>x.status==='missing'&&!selected.has(x.id)).map(x=>x.id),note:'Run functional selftests separately.'}));if(results.some(x=>!['installed-presence-verified','already-present'].includes(x.status)))process.exitCode=2;
  }
 }else throw Error('deps plan ID [workflow|all] | deps apply ID PLAN SHA256 approve ID... | deps apply ID PLAN SHA256 decline');
}catch(e){console.error(e.message);process.exitCode=1}finally{if(fd!==undefined){closeSync(fd);unlinkSync(installLock)}db?.close()}
