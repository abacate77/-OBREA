import {existsSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const [mode,id]=process.argv.slice(2);
if(!/^[a-zA-Z0-9-]+$/.test(id??'')||!existsSync(join(root,'sessions',id,'scope.md')))throw Error('Valid session required');
const path=join(root,'sessions',id);
const require=createRequire(join(root,'runtime-js','package.json'));
if(mode==='memory'){
 const {DatabaseSync}=await import('node:sqlite');
 const db=new DatabaseSync(join(path,'obrea-memory.sqlite'));
 try{
  db.exec('CREATE TABLE IF NOT EXISTS facts (key TEXT PRIMARY KEY,value TEXT NOT NULL)');
  db.prepare('INSERT OR REPLACE INTO facts VALUES (?,?)').run('synthetic-test','42');
  assert.equal(db.prepare('SELECT value FROM facts WHERE key=?').get('synthetic-test').value,'42');
 }finally{db.close()}
 const reopened=new DatabaseSync(join(path,'obrea-memory.sqlite'));
 try{assert.equal(reopened.prepare('SELECT value FROM facts WHERE key=?').get('synthetic-test').value,'42')}finally{reopened.close()}
 console.log('SQLite persistence: passed');
}else if(mode==='vision'){
 const {default:pixelmatch}=await import(pathToFileURL(require.resolve('pixelmatch')));
 const a=new Uint8Array([255,0,0,255,0,255,0,255]),b=new Uint8Array(a),out=new Uint8Array(a.length);
 assert.equal(pixelmatch(a,b,out,2,1),0);b.set([0,0,255,255],0);
 assert.equal(pixelmatch(a,b,out,2,1),1);
 console.log('Pixelmatch: exact synthetic difference 1/2 pixels, passed');
 const ort=require('onnxruntime-node');
 const tensor=new ort.Tensor('float32',Float32Array.from([1,2]),[2]);
 assert.deepEqual(Array.from(tensor.data),[1,2]);
 console.log('ONNX Runtime: native module and tensor loaded, backends='+JSON.stringify(ort.listSupportedBackends())+'; inference not tested');
}else throw Error('Unknown selftest');
