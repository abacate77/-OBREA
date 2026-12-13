import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {discover} from './providers.mjs';
import {root,session,artifact,openMemory,event,state,rememberArtifact} from './core-store.mjs';
const require=createRequire(join(root,'runtime-js','package.json'));
const [cmd,id,...args]=process.argv.slice(2);
let db,browser;
try{
 const dir=session(id);db=openMemory(dir);
 if(cmd==='evaluate'){
  // Recompute visual scores from immutable PNG evidence; never accept a claimed score alone.
  if(args.length<2||args.length>20||args.length%2)throw Error('Provide 1..10 BEFORE/AFTER report pairs');
  const {PNG}=require('pngjs'),{default:pixelmatch}=await import(pathToFileURL(require.resolve('pixelmatch')));
  function load(name){
   const a=artifact(dir,name,256*1024),j=JSON.parse(a.bytes);
   if(!Number.isFinite(j.changedFraction)||j.changedFraction<0||j.changedFraction>1||!Number.isFinite(j.maxDifferentFraction)||j.maxDifferentFraction<0||j.maxDifferentFraction>1)throw Error('Comparable pixel report required');
   function image(name,expectedHash){
    const f=artifact(dir,name,16*1024*1024);
    if(f.sha256!==expectedHash||f.bytes.length<24||f.bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Stale or invalid PNG');
    const w=f.bytes.readUInt32BE(16),h=f.bytes.readUInt32BE(20);
    if(w<1||h<1||w*h>8_000_000)throw Error('Image dimension budget exceeded');
    return PNG.sync.read(f.bytes);
   }
   const x=image(j.reference,j.referenceHash),y=image(j.candidate,j.candidateHash);
   if(x.width!==y.width||x.height!==y.height||JSON.stringify(j.referenceDimensions)!==JSON.stringify([x.width,x.height]))throw Error('Dimension mismatch');
   const actual=pixelmatch(x.data,y.data,null,x.width,x.height,{threshold:0.1,includeAA:true})/(x.width*x.height);
   if(Math.abs(actual-j.changedFraction)>1e-12)throw Error('Reported visual score does not match evidence');
   rememberArtifact(db,a);return j;
  }
  const cases=[],seen=new Set();
  for(let i=0;i<args.length;i+=2){
   const a=load(args[i]),b=load(args[i+1]);
   if(a.referenceHash!==b.referenceHash||a.maxDifferentFraction!==b.maxDifferentFraction||JSON.stringify(a.referenceDimensions)!==JSON.stringify(b.referenceDimensions))throw Error('Different reference or threshold');
   if(seen.has(a.referenceHash))throw Error('Duplicate reference case');seen.add(a.referenceHash);
   cases.push({referenceHash:a.referenceHash,before:a.changedFraction,after:b.changedFraction,threshold:b.maxDifferentFraction,beforeReport:args[i],afterReport:args[i+1]});
  }
  const noVisualRegression=cases.every(c=>c.after<=c.before),improved=noVisualRegression&&cases.some(c=>c.after<c.before);
  const decision={cases,improved,noVisualRegression,visualWithinTolerance:cases.every(c=>c.after<=c.threshold),action:improved?'review-behavior-regressions':'stop-or-revert',note:'Visual decision only; require real functional acceptance tests before keeping changes'};
  event(db,'refine','comparison',decision);state(db,'last-refine-comparison',decision);console.log(JSON.stringify(decision));
  if(!improved)process.exitCode=2;
 }else if(cmd==='selftest'){
  const out=join(dir,'autorefine-fixture');if(existsSync(out))throw Error('Use fresh session');mkdirSync(out);
  const rea=discover().rea;if(!rea)throw Error('REA Playwright runtime missing');
  const {chromium}=await import(pathToFileURL(join(dirname(dirname(rea)),'node_modules','playwright-core','index.mjs')));
  const chrome=[process.env.OBREA_CHROME,'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(p=>p&&existsSync(p));
  if(!chrome)throw Error('Browser missing');
  const {PNG}=require('pngjs'),{default:pixelmatch}=await import(pathToFileURL(require.resolve('pixelmatch')));
  browser=await chromium.launch({executablePath:chrome,headless:true});
  const page=await browser.newPage({viewport:{width:640,height:400},deviceScaleFactor:1});
  await page.route('**/*',r=>r.abort());
  const target={color:'#2458bb',padding:24,radius:12};
  let candidate={color:'#bc2525',padding:12,radius:0};
  const fields=['color','padding','radius'],shots=['home','settings','return'];
  async function render(label,cfg){
   await page.setContent(`<!doctype html><style>body{background:#eef2fa;font:16px Arial;margin:32px}main{padding:${cfg.padding}px;background:white;border-radius:${cfg.radius}px}button{background:${cfg.color};color:white;border:0;padding:12px;border-radius:6px}</style><main><h1>Owned OBREA fixture</h1><p id="state">Home</p><button id="next">Settings</button><button id="back" hidden>Back</button></main><script>next.onclick=()=>{state.textContent='Settings';next.hidden=true;back.hidden=false};back.onclick=()=>{state.textContent='Home';next.hidden=false;back.hidden=true}</script>`);
   const images=[];let behavior=true;
   for(const [i,name] of shots.entries()){
    if(i===1)await page.getByRole('button',{name:'Settings'}).click();
    if(i===2)await page.getByRole('button',{name:'Back'}).click();
    behavior&&=(await page.locator('#state').textContent())===(i===1?'Settings':'Home');
    const path=join(out,label+'-'+name+'.png');await page.screenshot({path});images.push(PNG.sync.read(readFileSync(path)));
   }
   return {images,behavior};
  }
  const ref=await render('reference',target);
  async function measure(label,cfg){
   const r=await render(label,cfg);
   const fractions=r.images.map((x,i)=>pixelmatch(ref.images[i].data,x.data,null,x.width,x.height,{threshold:0,includeAA:true})/(x.width*x.height));
   return {fractions,total:fractions.reduce((a,b)=>a+b,0)/fractions.length,behavior:r.behavior};
  }
  let best=await measure('initial',candidate);const initial=best.total,history=[];
  for(const [i,key] of fields.entries()){
   const proposal={...candidate,[key]:target[key]},score=await measure('attempt-'+(i+1),proposal);
   const accepted=score.behavior&&score.total<best.total&&score.fractions.every((n,j)=>n<=best.fractions[j]);
   history.push({attempt:i+1,key,accepted,before:best.total,after:score.total,behavior:score.behavior});
   if(accepted){candidate=proposal;best=score}
  }
  const pass=best.total===0&&best.behavior&&initial>0&&ref.behavior&&fields.every(key=>candidate[key]===target[key]);
  const result={pass,initial,final:best.total,history,states:3,finalConfig:candidate,scope:'Owned synthetic fixture; three bounded CSS parameter corrections; not arbitrary code generation'};
  writeFileSync(join(out,'candidate-config.json'),JSON.stringify(candidate,null,2));
  const file=join(out,'result.json');writeFileSync(file,JSON.stringify(result,null,2));
  rememberArtifact(db,artifact(dir,'autorefine-fixture/result.json'));event(db,'refine','selftest',result);state(db,'last-refine',result);
  console.log(JSON.stringify(result));if(!pass)process.exitCode=2;
 }else throw Error('refine evaluate ID BEFORE_REPORT AFTER_REPORT [BEFORE AFTER ...] | refine selftest ID');
}catch(e){console.error(e.message);process.exitCode=1}finally{try{await browser?.close()}finally{db?.close()}}
