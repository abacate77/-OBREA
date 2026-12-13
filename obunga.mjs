import {discover,probe} from './scripts/providers.mjs';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
const root = dirname(fileURLToPath(import.meta.url));
const lock = JSON.parse(readFileSync(join(root,'engines.lock.json'),'utf8'));
const engine = (name,...parts) => join(root,'engines',name,...parts);
const craft = engine('craft-portable',lock.engines.craft.windowsX64.cli);
const games = engine('games','bin','rea-games.mjs');
const menu = ['Funcionamento e arquitetura','Design, telas e navegacao','Capturar prints, videos e audio','Reconstruir interface','Reconstruir funcionalidades','Jogos, mods e animacoes','Comparar e validar','ULTRA REBUILD','Retomar sessao','Diagnostico'];
function run(file,args) {
  const result=spawnSync(file,args,{stdio:'inherit',shell:false,timeout:120000});
  if(result.error) console.error(result.error.message);
  process.exitCode=result.status ?? 1;
}
function check(file,args) {
  const r=spawnSync(file,args,{encoding:'utf8',shell:false,timeout:10000,windowsHide:true});
  return r.status===0;
}
switch(process.argv[2] ?? 'menu'){
case 'menu': menu.forEach((m,i)=>console.log((i+1)+'. '+m)); break;
case 'doctor': {
  console.log('OBREA '+lock.version);
  for(const [name,item] of Object.entries(lock.engines)){
    const p=engine(name);
    const ref=spawnSync('git',['-C',p,'rev-parse','HEAD'],{encoding:'utf8',shell:false,timeout:5000});
    console.log(name+': '+(ref.stdout?.trim()===item.commit?'pinned checkout':'missing or revision differs')+(item.skill?' | skill '+(existsSync(join(p,item.skill))?'present':'missing'):''));
  }
  console.log('Craft CLI: '+(existsSync(craft)&&check(craft,['--version'])?'responding':'unavailable'));
  console.log('Games CLI: '+(existsSync(games)&&check(process.execPath,[games,'list'])?'responding':'unavailable'));
  const d=discover(); for(const [name,file] of Object.entries(d)) console.log(name+': '+(file??'missing')); if(d.rea) console.log('REA runtime version: '+probe(process.execPath,[d.rea,'--version']).output); if(d.adb) console.log('ADB version: '+probe(d.adb,['version']).status);
  console.log('REA MCP runtime and live capture require separate verification in Codex.');
  break;
}
case 'new-session': {
  const id=new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8);
  const path=join(root,'sessions',id); mkdirSync(path,{recursive:true});
  for(const f of ['scope','evidence','requirements','design','decisions','tests','limitations'])writeFileSync(join(path,f+'.md'),'# '+f+'\n\n');
  console.log(path);break;
}
case 'mcp-test': {const d=discover(); if(!d.rea){console.error('REA runtime missing');process.exitCode=1;break;} run(process.execPath,[join(root,'scripts','mcp-smoke.mjs'),d.rea]);break;}
case 'android-doctor': {const d=discover(); for(const [name,info] of Object.entries({adb:probe(d.adb,['version']),devices:probe(d.adb,['devices']),mumu:probe(d.mumu,['info','-v','all']),scrcpy:probe(d.scrcpy,['--version']),ffmpeg:probe(d.ffmpeg,['-version'])})) console.log(name+': '+info.status);break;}
case 'session': run(process.execPath,[join(root,'scripts','session-tools.mjs'),...process.argv.slice(3)]);break;
case 'android-selftest': run(process.execPath,[join(root,'scripts','android-fixture.mjs'),...process.argv.slice(3)]);break;
case 'core-selftest': run(process.execPath,[join(root,'scripts','core-selftest.mjs')]);break;
case 'dependency-selftest': run(process.execPath,[join(root,'scripts','dependency-selftest.mjs')]);break;
case 'deps': process.argv.splice(2,1); await import('./scripts/dependency-consent.mjs'); break;
case 'motion-video': run(process.execPath,[join(root,'scripts','motion-video.mjs'),...process.argv.slice(3)]);break;
case 'gesture-selftest': run(process.execPath,[join(root,'scripts','gesture-fixture.mjs'),...process.argv.slice(3)]);break;
case 'key-selftest': {
 const id=process.argv[3]??'';
 if(!/^[a-zA-Z0-9-]+$/.test(id)||!existsSync(join(root,'sessions',id,'scope.md'))){console.error('Valid session required');process.exitCode=1;break;}
 run('powershell.exe',['-NoProfile','-STA','-File',join(root,'scripts','key-fixture-test.ps1'),'-Output',join(root,'sessions',id,'key-fixture')]);break;
}
case 'motion-input-selftest': run(process.execPath,[join(root,'scripts','motion-input-selftest.mjs')]);break;
case 'advanced': run(process.execPath,[join(root,'scripts','advanced.mjs'),...process.argv.slice(3)]);break;
case 'secure-update': run(process.execPath,[join(root,'scripts','secure-updater.mjs'),...process.argv.slice(3)]);break;
case 'advanced-selftest': run(process.execPath,[join(root,'scripts','advanced-selftest.mjs')]);break;
case 'memory': run(process.execPath,[join(root,'scripts','memory.mjs'),...process.argv.slice(3)]);break;
case 'refine': run(process.execPath,[join(root,'scripts','autorefine.mjs'),...process.argv.slice(3)]);break;
case 'resource': run(process.execPath,[join(root,'scripts','resource-manager.mjs'),...process.argv.slice(3)]);break;
case 'crosscheck': run(process.execPath,[join(root,'scripts','crosscheck.mjs'),...process.argv.slice(3)]);break;
case 'workflow': run(process.execPath,[join(root,'scripts','workflow.mjs'),...process.argv.slice(3)]);break;
case 'modules': run(process.execPath,[join(root,'scripts','module-router.mjs'),...process.argv.slice(3)]);break;
case 'module-selftest': run(process.execPath,[join(root,'scripts','module-selftest.mjs'),...process.argv.slice(3)]);break;
case 'windows-selftest': {
  const id=process.argv[3]??'';
  if(!/^[a-zA-Z0-9-]+$/.test(id)||!existsSync(join(root,'sessions',id,'scope.md'))){console.error('Valid session required');process.exitCode=1;break;}
  run('powershell.exe',['-NoProfile','-STA','-File',join(root,'scripts','windows-fixture-test.ps1'),'-Output',join(root,'sessions',id,'windows-fixture')]);break;
}
case 'web-selftest': run(process.execPath,[join(root,'scripts','web-fixture.mjs'),...process.argv.slice(3)]);break;
case 'update-selftest': run(process.execPath,[join(root,'scripts','update-verify.mjs'),'selftest']);break;
case 'craft-capabilities': if(!existsSync(craft)){console.error('Craft missing');process.exitCode=1;break;}run(craft,['--clean-room','capabilities']);break;
case 'games-test': if(!existsSync(games)){console.error('Games missing');process.exitCode=1;break;}run(process.execPath,[games,'verify','2048','--port','web']);break;
default: console.error('Commands: menu, doctor, mcp-test, android-doctor, new-session, session, android-selftest, windows-selftest, core-selftest, dependency-selftest, deps, motion-video, gesture-selftest, key-selftest, motion-input-selftest, advanced, secure-update, advanced-selftest, memory, refine, resource, crosscheck, workflow, modules, module-selftest, web-selftest, update-selftest, craft-capabilities, games-test');process.exitCode=1;
}
