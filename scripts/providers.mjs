import {existsSync,readdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {homedir} from 'node:os';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const roots=[process.env.OBREA_MUMU_ROOT,...['C:','D:','E:'].map(d=>d+'\\Program Files\\Netease\\MuMuPlayer')].filter(Boolean).map(r=>join(r,'nx_main'));
function portable(name){
 const base=join(root,'tools',name);
 if(!existsSync(base))return [];
 const sub=readdirSync(base,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>join(base,d.name));
 return [base,...sub,...sub.map(d=>join(d,'bin'))].map(d=>join(d,name+'.exe'));
}
function findExe(name,candidates=[]){
 for(const p of candidates)if(p&&existsSync(p))return p;
 const r=spawnSync('where.exe',[name+'.exe'],{encoding:'utf8',shell:false,timeout:5000,windowsHide:true});
 return r.status===0?r.stdout.trim().split(/\r?\n/)[0]:null;
}
export function discover(){
 const base=join(homedir(),'AppData','Local','Programs','REA');
 const versions=existsSync(base)?readdirSync(base,{withFileTypes:true}).filter(d=>d.isDirectory()&&/^\d+\.\d+\.\d+$/.test(d.name)).map(d=>d.name).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})):[];
 return {
 adb:findExe('adb',[process.env.OBREA_ADB,...roots.map(r=>join(r,'adb.exe'))]),
 mumu:findExe('MuMuManager',roots.map(r=>join(r,'MuMuManager.exe'))),
 scrcpy:findExe('scrcpy',[process.env.OBREA_SCRCPY,...portable('scrcpy')]),
 ffmpeg:findExe('ffmpeg',[process.env.OBREA_FFMPEG,...portable('ffmpeg')]),
 rea:[process.env.OBREA_REA_SCRIPT,...versions.map(v=>join(base,v,'scripts','rea.mjs'))].find(p=>p&&existsSync(p))??null
 };
}
export function probe(file,args,timeout=10000){
 if(!file)return {status:'missing'};
 const r=spawnSync(file,args,{encoding:'utf8',shell:false,timeout,windowsHide:true,maxBuffer:1024*1024});
 return {status:r.status===0?'ok':'failed',exit:r.status,output:(r.stdout??'').trim(),error:r.error?.message??null};
}
