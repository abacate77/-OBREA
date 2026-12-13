import {openMemory,session,artifact,event,rememberArtifact,state,syncWorkflow} from './core-store.mjs';
const [cmd,id,...args]=process.argv.slice(2);
let db;
try{
 const dir=session(id);db=openMemory(dir);
 if(cmd==='sync')console.log(JSON.stringify(syncWorkflow(dir,db)));
 else if(cmd==='index'){
  const a=artifact(dir,args[0]);rememberArtifact(db,a);console.log(JSON.stringify({path:a.path,sha256:a.sha256,size:a.size}));
 }else if(cmd==='note'){
  const [kind,key,...rest]=args;
  if(!['decision','requirement','limitation','test','checkpoint'].includes(kind)||!/^[-\w.]{1,80}$/.test(key??''))throw Error('Invalid note type/key');
  const note=rest.join(' ').trim();if(!note||note.length>4000)throw Error('Note length must be 1..4000');
  console.log(JSON.stringify({added:event(db,kind,key,{note})}));
 }else if(cmd==='resume'){
  syncWorkflow(dir,db);
  const snapshot=db.prepare("SELECT payload FROM obrea_state WHERE key='workflow'").get();
  const events=db.prepare('SELECT seq,kind,key,payload,created FROM obrea_events ORDER BY seq DESC LIMIT 20').all().map(r=>({...r,payload:JSON.parse(r.payload)}));
  const artifacts=db.prepare('SELECT count(*) AS n FROM obrea_artifacts').get().n;
  const total=db.prepare('SELECT count(*) AS n FROM obrea_events').get().n;
  console.log(JSON.stringify({workflow:snapshot?JSON.parse(snapshot.payload):null,totalEvents:total,indexedArtifacts:artifacts,recent:events},null,2));
 }else if(cmd==='verify'){
  const rows=db.prepare('SELECT path,sha256,size FROM obrea_artifacts ORDER BY path').all();
  if(rows.length>2000)throw Error('Index too large for one verification; split work');
  const result=rows.map(r=>{try{return {path:r.path,sha256:r.sha256,status:artifact(dir,r.path).sha256===r.sha256?'match':'changed'}}catch{return {path:r.path,sha256:r.sha256,status:'missing-or-invalid'}}});
  console.log(JSON.stringify({total:rows.length,results:result}));if(result.some(r=>r.status!=='match'))process.exitCode=2;
 }else throw Error('memory sync|index|note|resume|verify ID [arguments]');
}catch(e){console.error(e.message);process.exitCode=1}finally{db?.close()}
