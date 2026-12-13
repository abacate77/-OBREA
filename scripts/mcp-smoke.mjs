import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
const script=process.argv[2]??join(homedir(),'AppData','Local','Programs','REA','6.10.1','scripts','rea.mjs');
if(!existsSync(script)){console.error('REA runtime not found');process.exit(1)}
const child=spawn(process.execPath,[script,'mcp'],{stdio:['pipe','pipe','pipe'],windowsHide:true});
let buffer='',done=false,stage='initialize';
function finish(ok,message){if(done)return;done=true;clearTimeout(timer);console.log(message);child.kill();process.exitCode=ok?0:1;}
const timer=setTimeout(()=>finish(false,'MCP timeout at '+stage),25000);
child.on('error',()=>finish(false,'MCP spawn error'));
child.on('exit',code=>{if(!done)finish(false,'MCP exited before response: '+code)});
child.stderr.resume();
const send=msg=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...msg})+'\n');
child.stdout.on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\n'))!==-1){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);let msg;try{msg=JSON.parse(line)}catch{continue}if(msg.id===1){if(!msg.result||msg.error){finish(false,'MCP initialize failed');return}console.log('Initialized: '+JSON.stringify(msg.result.serverInfo));stage='tools/list';send({method:'notifications/initialized'});send({id:2,method:'tools/list',params:{}})}else if(msg.id===2){if(!Array.isArray(msg.result?.tools)||!msg.result.tools.length){finish(false,'No MCP tools');return}finish(true,'MCP tools/list OK: '+msg.result.tools.length+' tools advertised (not individually tested)')}}});
send({id:1,method:'initialize',params:{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'obrea-smoke',version:'0.1.1'}}});
