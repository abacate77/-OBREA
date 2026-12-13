import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {discover} from './providers.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const id=process.argv[2]??'';
if(!/^[a-zA-Z0-9-]+$/.test(id)||!existsSync(join(root,'sessions',id,'scope.md')))throw Error('Valid session required');
const out=join(root,'sessions',id,'web-fixture');mkdirSync(out,{recursive:true});
const rea=discover().rea;if(!rea)throw Error('REA runtime missing');
const module=join(dirname(dirname(rea)),'node_modules','playwright-core','index.mjs');
if(!existsSync(module))throw Error('Playwright core missing');
const {chromium}=await import(pathToFileURL(module));
const chrome=[process.env.OBREA_CHROME,'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(p=>p&&existsSync(p));
if(!chrome)throw Error('Chromium browser missing');
const browser=await chromium.launch({executablePath:chrome,headless:true});
try{
 const page=await browser.newPage({viewport:{width:640,height:400},deviceScaleFactor:1});
 // Owned fixture only. Block all external requests and use a fresh browser context.
 await page.route('**/*',route=>route.abort());
 await page.setContent('<!doctype html><style>body{background:#eef2fa;font:16px Arial;margin:32px}main{padding:24px;background:white;border-radius:12px}button{background:#2458bb;color:white;border:0;padding:12px;border-radius:6px}</style><main><h1>OBREA test</h1><p id="state">Home</p><button id="next">Settings</button><button id="back" hidden>Back</button></main><script>next.onclick=()=>{state.textContent="Settings";next.hidden=true;back.hidden=false};back.onclick=()=>{state.textContent="Home";next.hidden=false;back.hidden=true}</script>');
 const states=[],edges=[];
 async function capture(name){
   await page.screenshot({path:join(out,name+'.png')});
   const elements=await page.locator('h1,p,button:visible').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {tag:n.tagName,text:n.textContent,box:{x:r.x,y:r.y,w:r.width,h:r.height},color:s.color,background:s.backgroundColor,font:s.fontFamily,size:s.fontSize}}));
   states.push({name,elements});
 }
 await capture('home');
 await page.getByRole('button',{name:'Settings'}).click();await capture('settings');edges.push({from:'home',action:'Settings',to:'settings'});
 await page.getByRole('button',{name:'Back'}).click();await capture('home-return');edges.push({from:'settings',action:'Back',to:'home-return'});
 const pass=states[1].elements.some(e=>e.text==='Settings'&&e.tag==='P')&&states[2].elements.some(e=>e.text==='Home'&&e.tag==='P');
 writeFileSync(join(out,'navigation.json'),JSON.stringify({states,edges,pass},null,2));
 console.log(JSON.stringify({states:states.length,edges:edges.length,pass}));if(!pass)process.exitCode=1;
}finally{await browser.close()}
