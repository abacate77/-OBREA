import {existsSync,realpathSync,readFileSync,statSync} from 'node:fs';
import {join,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
export const root=dirname(dirname(fileURLToPath(import.meta.url)));
export function session(id){
 if(!/^[a-zA-Z0-9-]+$/.test(id??''))throw Error('Valid session ID required');
 const base=realpathSync(join(root,'sessions')), dir=realpathSync(join(base,id));
 if(relative(base,dir)!==id||!existsSync(join(dir,'scope.md')))throw Error('Invalid session');
 return dir;
}
export function artifact(dir,name,limit=32*1024*1024){
 if(!name||isAbsolute(name))throw Error('Relative session artifact required');
 const p=realpathSync(join(dir,name)),r=relative(dir,p);
 if(!r||r==='..'||r.startsWith('..\\')||r.startsWith('../')||isAbsolute(r))throw Error('Artifact outside session');
 const st=statSync(p);if(!st.isFile()||st.size>limit)throw Error('Artifact invalid or too large');
 const bytes=readFileSync(p);return {path:r,bytes,sha256:createHash('sha256').update(bytes).digest('hex'),size:bytes.length};
}
export function openMemory(dir){
 const db=new DatabaseSync(join(dir,'obrea-memory.sqlite'));
 db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS obrea_events (seq INTEGER PRIMARY KEY, kind TEXT NOT NULL, key TEXT NOT NULL, payload TEXT NOT NULL, created TEXT NOT NULL, fingerprint TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS obrea_artifacts (path TEXT NOT NULL, sha256 TEXT NOT NULL, size INTEGER NOT NULL, created TEXT NOT NULL, PRIMARY KEY(path,sha256));
 CREATE TABLE IF NOT EXISTS obrea_state (key TEXT PRIMARY KEY, payload TEXT NOT NULL, updated TEXT NOT NULL);`);
 return db;
}
export function event(db,kind,key,data){
 const payload=JSON.stringify(data);
 if(Buffer.byteLength(payload)>65536)throw Error('Event payload too large');
 const fingerprint=createHash('sha256').update(JSON.stringify([kind,key,payload])).digest('hex');
 return db.prepare('INSERT OR IGNORE INTO obrea_events(kind,key,payload,created,fingerprint) VALUES(?,?,?,?,?)').run(kind,key,payload,new Date().toISOString(),fingerprint).changes===1;
}
export function rememberArtifact(db,a){
 db.prepare('INSERT OR IGNORE INTO obrea_artifacts VALUES(?,?,?,?)').run(a.path,a.sha256,a.size,new Date().toISOString());
}
export function state(db,key,data){
 const value=JSON.stringify(data);if(Buffer.byteLength(value)>65536)throw Error('State too large');
 db.prepare('INSERT INTO obrea_state VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload,updated=excluded.updated').run(key,value,new Date().toISOString());
}
export function syncWorkflow(dir,db){
 if(!existsSync(join(dir,'workflow.json')))return null;
 const w=JSON.parse(artifact(dir,'workflow.json',4*1024*1024).bytes.toString('utf8'));
 if(!Array.isArray(w.stages)||w.stages.length>64)throw Error('Invalid workflow');
 db.exec('BEGIN IMMEDIATE');
 try{
  let imported=0;
  for(const st of w.stages)for(const e of st.evidence??[]){
   if(event(db,'workflow',st.id,e))imported++;
   for(const f of e.files??[]){
    try{const a=artifact(dir,f.file);if(a.sha256===f.sha256)rememberArtifact(db,a)}catch{}
   }
  }
  const snapshot={platform:w.platform,mode:w.mode,next:w.stages.find(s=>s.status!=='passed')?.id??null,total:w.stages.length,completed:w.stages.filter(s=>s.status==='passed').length,stages:w.stages.map(({id,status,attempts})=>({id,status,attempts}))};
  state(db,'workflow',snapshot);db.exec('COMMIT');return {imported,...snapshot};
 }catch(e){db.exec('ROLLBACK');throw e}
}
