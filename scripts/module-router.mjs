import {existsSync,readFileSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const lock=JSON.parse(readFileSync(join(root,'modules.lock.json'),'utf8'));
const routes={
 brain:['superpowers'], design:['superpowers','impeccable','ui-ux-pro-max','figma','vercel'],
 motion:['hyperframes','remotion'], gaming:['gamedev','superpowers'], web:['playwright-cli','vercel','impeccable'],
 windows:['flaui','openai-skills'], mobile:['maestro','ui-ux-pro-max'], vision:['opencv','pixelmatch','paddleocr','onnxruntime'],
 audio:['whisper'], memory:['sqlite'], performance:['performance-profiler','vercel'], qa:['superpowers','openai-skills','vercel']
};
function status(item){
 const runtimePaths={maestro:['tools','maestro','maestro','bin','maestro.bat'],flaui:['runtime-flaui','Obrea.FlaUI.dll'], 'playwright-cli':['runtime-js','node_modules','@playwright','cli','package.json'], whisper:['tools','whisper','Release','whisper-cli.exe'], opencv:['runtime-python','Lib','site-packages','cv2'], paddleocr:['runtime-python','Lib','site-packages','paddleocr']};
 const runtime=runtimePaths[item.id];
 if(runtime&&existsSync(join(root,...runtime)))return {state:'runtime-present',note:'Presence is not full end-to-end certification; see MODULES.md'};
 if(item.id==='sqlite')return {state:'runtime-available',note:'Node built-in SQLite; see memory-selftest'};
 if(item.id==='onnxruntime'&&existsSync(join(root,'runtime-js','node_modules','onnxruntime-node','package.json')))return {state:'runtime-installed',note:'see vision-selftest'};
 if(item.id==='pixelmatch'&&existsSync(join(root,'runtime-js','node_modules','pixelmatch','package.json')))return {state:'runtime-installed',note:'see vision-selftest'};
 if(item.kind!=='reference')return {state:'registered',note:'runtime not verified'};
 const path=join(root,'modules',item.id);
 if(!existsSync(join(path,'.git')))return {state:'missing-reference'};
 const r=spawnSync('git',['-C',path,'rev-parse','HEAD'],{encoding:'utf8',timeout:3000,windowsHide:true});
 if(r.status!==0||r.stdout.trim()!==item.commit)return {state:'unverified-reference'};
 const missing=item.paths.filter(p=>!existsSync(join(path,p)));
 if(missing.length)return {state:'incomplete-reference',missing};
 return {state:'reference-present',path,warning:'Not executed or certified; review scope, license and scripts before use'};
}
const [cmd,group]=process.argv.slice(2);
if(cmd==='route'&&!Object.hasOwn(routes,group)){console.error('Available routes: '+Object.keys(routes).join(', '));process.exit(1)}
if(!['status','route'].includes(cmd)){console.error('modules status | modules route GROUP');process.exit(1)}
const selected=cmd==='route'?routes[group]:lock.entries.map(x=>x.id);
console.log(JSON.stringify({group:group??'all',modules:selected.map(id=>{const item=lock.entries.find(x=>x.id===id);return {id,source:'https://github.com/'+item.repo,commit:item.commit,license:item.license,referencePaths:item.paths,...status(item)}})},null,2));
