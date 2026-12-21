const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

(async()=>{
  const CHUNK=6*1024*1024;
  const events=[];
  let standard=0,sessions=0,tusCalls=0,loads=0,fail=null,data={session:{access_token:'test-session'}};
  const window={};
  class Upload{
    constructor(file,options){tusCalls++;this.file=file;this.options=options}
    start(){
      const o=this.options;
      assert.equal(o.endpoint,'https://example.storage.supabase.co/storage/v1/upload/resumable');
      assert.deepEqual({...o.headers},{authorization:'Bearer test-session',apikey:'test-key'});
      assert.equal(o.chunkSize,CHUNK);
      assert.equal(o.storeFingerprintForResuming,false);
      assert.equal(o.uploadDataDuringCreation,true);
      assert.deepEqual({...o.metadata},{bucketName:'chat-files',objectName:'fake-id',contentType:'application/octet-stream',cacheControl:'3600'});
      assert.deepEqual([...o.retryDelays],[0,3000,5000,10000,20000]);
      o.onProgress(CHUNK,this.file.size);
      if(fail)o.onError(fail);else o.onSuccess();
    }
  }
  const document={
    currentScript:{src:'https://demo.invalid/club/chat-upload.js?v=1'},
    createElement(tag){assert.equal(tag,'script');return {}},
    head:{append(el){
      assert.equal(el.src,'https://demo.invalid/club/assets/vendor/tus-js-client-4.3.1.min.js');
      loads++;window.tus={Upload};el.onload();
    }}
  };
  vm.runInNewContext(read('chat-upload.js'),{window,document,URL});
  const client={
    supabaseUrl:'https://example.supabase.co',
    supabaseKey:'test-key',
    auth:{async getSession(){sessions++;return {data}}},
    storage:{from(bucket){
      assert.equal(bucket,'chat-files');
      return {async upload(path,file,options){
        standard++;
        assert.equal(path,'fake-id');
        assert.equal(file.size,CHUNK);
        assert.deepEqual({...options},{contentType:'text/plain',upsert:false});
        return {data:{path},error:null};
      }}
    }}
  };
  const send=(file)=>window.clubUpload(client,'chat-files','fake-id',file,{onProgress:(bytes,total)=>events.push([bytes,total])});
  assert.equal((await send({type:'text/plain',size:CHUNK})).data.path,'fake-id');
  assert.deepEqual(events.splice(0),[[0,CHUNK],[CHUNK,CHUNK]]);
  assert.equal(loads,0);
  assert.equal((await send({type:'',size:CHUNK+100})).data.path,'fake-id');
  assert.deepEqual(events.splice(0),[[0,CHUNK+100],[CHUNK,CHUNK+100],[CHUNK+100,CHUNK+100]]);
  assert.equal(loads,1);
  fail=new Error('induced TUS failure');
  assert.equal((await send({type:'',size:CHUNK+100})).error,fail);
  assert.equal(standard,1,'must not retry using standard transport');
  assert.equal(tusCalls,2);
  data={session:null};
  assert.match((await send({type:'',size:CHUNK+100})).error.message,/Войди/);
  assert.equal(tusCalls,2);
  assert.equal(sessions,3);
  assert.equal(loads,1);
  const vendor={};
  vm.runInNewContext(read('assets/vendor/tus-js-client-4.3.1.min.js'),vendor);
  assert.equal(typeof vendor.tus.Upload,'function','distribution exports browser upload');
  console.log('PASS standard threshold, lazy pinned TUS, session/auth, file metadata, progress, no duplicate fallback, vendor export');
})().catch(err=>{console.error(err);process.exitCode=1});
