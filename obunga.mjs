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
  for(const tool of ['adb','scrcpy','ffmpeg']) console.log(tool+': '+(check('where.exe',[tool])?'on PATH':'not on PATH'));
  console.log('REA MCP runtime and live capture require separate verification in Codex.');
  break;
}
case 'new-session': {
  const id=new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8);
  const path=join(root,'sessions',id); mkdirSync(path,{recursive:true});
  for(const f of ['scope','evidence','requirements','design','decisions','tests','limitations'])writeFileSync(join(path,f+'.md'),'# '+f+'\n\n');
  console.log(path);break;
}
case 'craft-capabilities': if(!existsSync(craft)){console.error('Craft missing');process.exitCode=1;break;}run(craft,['--clean-room','capabilities']);break;
case 'games-test': if(!existsSync(games)){console.error('Games missing');process.exitCode=1;break;}run(process.execPath,[games,'verify','2048','--port','web']);break;
default: console.error('Commands: menu, doctor, new-session, craft-capabilities, games-test');process.exitCode=1;
}
