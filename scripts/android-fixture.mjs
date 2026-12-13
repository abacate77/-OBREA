import {existsSync,mkdirSync,writeFileSync,statSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {discover} from './providers.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const id=process.argv[2]??'',serial=process.argv[3]??'';
if(!/^[a-zA-Z0-9-]+$/.test(id)||!existsSync(join(root,'sessions',id,'scope.md')))throw Error('Valid session required');
if(!/^127\.0\.0\.1:\d{1,5}$/.test(serial))throw Error('Explicit local emulator serial required');
const d=discover();if(!d.adb||!d.scrcpy)throw Error('ADB and Scrcpy required');
const out=join(root,'sessions',id,'android-fixture');mkdirSync(out,{recursive:true});
function call(file,args,encoding='utf8',timeout=20000){
 const r=spawnSync(file,args,{encoding,shell:false,windowsHide:true,timeout,maxBuffer:16*1024*1024,env:{...process.env,ADB:d.adb}});
 if(r.status!==0)throw Error(r.error?.message??String(r.stderr).slice(-1000));
 return r.stdout;
}
const adb=(args,encoding)=>call(d.adb,['-s',serial,...args],encoding);
if(adb(['shell','getprop','sys.boot_completed']).trim()!=='1')throw Error('Android not ready');
adb(['shell','am','start','-W','-a','android.settings.DISPLAY_SETTINGS']);
const top=adb(['shell','dumpsys','activity','activities']);
if(!/topResumedActivity[^\r\n]*com\.android\.settings\//.test(top))throw Error('Settings foreground not verified; no capture');
const png=adb(['exec-out','screencap','-p'],null);
if(!Buffer.isBuffer(png)||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid PNG');
writeFileSync(join(out,'settings.png'),png);
const clip=join(out,'settings.mp4');
call(d.scrcpy,['--serial='+serial,'--no-control','--no-playback','--no-audio','--time-limit=2','--record='+clip], 'utf8',30000);
const result={screenshotBytes:png.length,videoBytes:statSync(clip).size,pass:statSync(clip).size>0,scope:'Android display settings only; no audio'};
writeFileSync(join(out,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
