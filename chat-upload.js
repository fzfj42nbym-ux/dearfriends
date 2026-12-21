/* Private Supabase Storage uploads. No service key; the user's session and RLS
   apply to both transports. Large uploads resume within the current attempt. */
(function(w){
'use strict';
const CHUNK=6*1024*1024;
const script=document.currentScript;
const bundle=script&&new URL('assets/vendor/tus-js-client-4.3.1.min.js',script.src);
let loadingTus;
function getTus(){
  if(w.tus&&typeof w.tus.Upload==='function')return Promise.resolve(w.tus);
  if(!bundle)return Promise.reject(new Error('Модуль загрузки недоступен.'));
  if(!loadingTus)loadingTus=new Promise((resolve,reject)=>{
    const el=document.createElement('script');
    el.src=bundle.href;
    el.onload=()=>w.tus&&typeof w.tus.Upload==='function'?resolve(w.tus):reject(new Error('Модуль загрузки недоступен.'));
    el.onerror=()=>{el.remove();reject(new Error('Не удалось загрузить модуль отправки файлов.'))};
    document.head.append(el);
  }).catch(error=>{loadingTus=null;throw error});
  return loadingTus;
}
function directEndpoint(client){
  const u=new URL(client.supabaseUrl);
  const match=/^([a-z0-9]+)\.supabase\.co$/.exec(u.hostname);
  if(!match||u.protocol!=='https:'||u.port)throw new Error('Адрес хранилища не поддерживает возобновляемую загрузку.');
  return 'https://'+match[1]+'.storage.supabase.co/storage/v1/upload/resumable';
}
w.clubUpload=async function(client,bucket,path,file,{onProgress}={}){
  const emit=(sent,total)=>typeof onProgress==='function'&&onProgress(sent,total);
  const type=file.type||'application/octet-stream';
  try{
    emit(0,file.size);
    if(file.size<=CHUNK){
      const result=await client.storage.from(bucket).upload(path,file,{contentType:type,upsert:false});
      if(!result.error)emit(file.size,file.size);
      return result;
    }
    const endpoint=directEndpoint(client);
    const {data,error}=await client.auth.getSession();
    if(error)throw error;
    if(!data?.session?.access_token)throw new Error('Войди снова, чтобы отправить файл.');
    const tus=await getTus();
    const headers={authorization:'Bearer '+data.session.access_token};
    if(client.supabaseKey)headers.apikey=client.supabaseKey;
    await new Promise((resolve,reject)=>{
      const upload=new tus.Upload(file,{
        endpoint,headers,chunkSize:CHUNK,retryDelays:[0,3000,5000,10000,20000],
        uploadDataDuringCreation:true,
        // A chat attachment is assigned a new unique object path by the caller.
        // TUS can resume failed chunks within this attempt without storing paths on disk.
        storeFingerprintForResuming:false,
        metadata:{bucketName:bucket,objectName:path,contentType:type,cacheControl:'3600'},
        onProgress:emit,onError:reject,onSuccess:resolve
      });
      upload.start();
    });
    emit(file.size,file.size);
    return {data:{path},error:null};
  }catch(error){return {data:null,error}}
};
})(window);
