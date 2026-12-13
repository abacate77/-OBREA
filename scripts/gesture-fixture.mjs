import {existsSync} from 'node:fs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root,session,artifact,openMemory,event,rememberArtifact} from './core-store.mjs';
import {discover} from './providers.mjs';
const id=process.argv[2];let browser,db;
try{
 const dir=session(id),out=join(dir,'gesture-fixture');mkdirSync(out);
 db=openMemory(dir);
 const rea=discover().rea;if(!rea)throw Error('REA Playwright runtime missing');
 const {chromium}=await import(pathToFileURL(join(dirname(dirname(rea)),'node_modules','playwright-core','index.mjs')));
 const chrome=[process.env.OBREA_CHROME,'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(p=>p&&requireExists(p));
 function requireExists(p){return existsSync(p)}
 browser=await chromium.launch({executablePath:chrome,headless:true});
 const context=await browser.newContext({viewport:{width:400,height:600},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const page=await context.newPage();await page.route('**/*',r=>r.abort());
 await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#e5e7eb}#surface{width:400px;height:600px;touch-action:none;background:#fff}#dot{position:absolute;width:40px;height:40px;background:#2458bb;border-radius:50%;left:180px;top:280px}</style><div id="surface"><div id="dot"></div></div><script>window.trace=[];const s=document.querySelector("#surface");for(const type of ["touchstart","touchmove","touchend","touchcancel"])s.addEventListener(type,e=>{e.preventDefault();window.trace.push({type:e.type,t:performance.now(),points:Array.from(e.touches).map(p=>({id:p.identifier,x:p.clientX,y:p.clientY})),changed:Array.from(e.changedTouches).map(p=>({id:p.identifier,x:p.clientX,y:p.clientY}))});if(e.touches.length){const p=e.touches[0];dot.style.left=p.clientX-20+"px";dot.style.top=p.clientY-20+"px"}},{passive:false})</script>');
 const cdp=await context.newCDPSession(page);
 const point=(id,x,y)=>({id,x,y,radiusX:5,radiusY:5,force:0.5});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function send(type,points){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})}
 async function perform(seq,label){
  await page.evaluate(()=>{window.trace=[];dot.style.left="180px";dot.style.top="280px"});
  await send("touchStart",[point(1,20,20)]);await send("touchEnd",[]);await sleep(100);await page.evaluate(()=>{window.trace=[];dot.style.left="180px";dot.style.top="280px"});
  const start=performance.now(),recorded=[];
  for(const step of seq){const delay=step.t-(performance.now()-start);if(delay>0)await sleep(delay);await send(step.type,step.points);const last=await page.evaluate(()=>window.trace.at(-1));if(!last)throw Error('Missing observed touch event');recorded.push({t:last.t,type:step.type,points:last.points.map(p=>point(p.id,p.x,p.y))})}
  const base=recorded[0].t;for(const p of recorded)p.t-=base;
  const trace=await page.evaluate(()=>window.trace);await page.screenshot({path:join(out,label+'.png')});
  return {trace:trace.map(x=>({...x,t:x.t-trace[0].t})),recorded};
 }
 const sequence=[
 {t:0,type:'touchStart',points:[point(1,100,100)]},{t:100,type:'touchEnd',points:[]},
 {t:200,type:'touchStart',points:[point(1,100,200)]},{t:700,type:'touchEnd',points:[]},
 {t:800,type:'touchStart',points:[point(1,100,300)]},{t:900,type:'touchMove',points:[point(1,150,300)]},{t:1000,type:'touchMove',points:[point(1,200,300)]},{t:1100,type:'touchEnd',points:[]},
 {t:1200,type:'touchStart',points:[point(1,160,400),point(2,240,400)]},{t:1300,type:'touchMove',points:[point(1,140,400),point(2,260,400)]},{t:1400,type:'touchMove',points:[point(1,120,400),point(2,280,400)]},{t:1500,type:'touchEnd',points:[]},
 {t:1600,type:'touchStart',points:[point(1,120,400),point(2,280,400)]},{t:1700,type:'touchMove',points:[point(1,160,400),point(2,240,400)]},{t:1800,type:'touchEnd',points:[]},
 {t:1900,type:'touchStart',points:[point(1,160,400),point(2,240,400)]},{t:2000,type:'touchMove',points:[point(1,200,360),point(2,200,440)]},{t:2100,type:'touchEnd',points:[]}
 ];
 const recorded=await perform(sequence,'reference');const replay=await perform(recorded.recorded,'replay');const ref=recorded.trace,candidate=replay.trace;
 writeFileSync(join(out,'recorded-sequence.json'),JSON.stringify(recorded.recorded,null,2));
 const shape=t=>t.map(({type,points,changed})=>({type,points,changed}));
 const same=JSON.stringify(shape(ref))===JSON.stringify(shape(candidate));
 const starts=ref.filter(x=>x.type==='touchstart'),ends=ref.filter(x=>x.type==='touchend'&&x.points.length===0),multi=ref.filter(x=>x.points.length===2);
 const gap=ref.length===candidate.length?Math.max(...ref.map((x,i)=>Math.abs(x.t-candidate[i].t))):null;
 const pass=same&&starts.length>=4&&ends.length===6&&multi.length>=2&&gap!==null&&gap<200;
 const result={pass,events:ref.length,replayEvents:candidate.length,exactCoordinatesAndTypes:same,maxTimingDeltaMs:gap,multiTouchEvents:multi.length,gestures:['tap','hold','swipe','pinch-out','pinch-in','rotate'],scope:'Owned mobile Chromium fixture, CDP synthetic input; not native Android or physical touch capture',recordedSequence:recorded.recorded,reference:ref,replay:candidate};
 writeFileSync(join(out,'result.json'),JSON.stringify(result,null,2));rememberArtifact(db,artifact(dir,'gesture-fixture/result.json'));event(db,'gesture','selftest',{pass,events:ref.length,maxTimingDeltaMs:gap,multiTouchEvents:multi.length});console.log(JSON.stringify({pass,events:ref.length,maxTimingDeltaMs:gap,multiTouchEvents:multi.length}));if(!pass)process.exitCode=2;
}catch(e){console.error(e.message);process.exitCode=1}finally{try{await browser?.close()}finally{db?.close()}}
