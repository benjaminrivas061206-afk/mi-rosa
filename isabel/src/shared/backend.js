export class ConflictError extends Error{
  constructor(){super('La partida cambió en otra sesión. Se recuperará el estado más reciente.');this.name='ConflictError'}
}
export function createBackend(client,roomId,role){
  const table='mi_rosa_records',bucket='mi-rosa-files',listeners=new Set(),fileCache=new Map();
  let channel=null;
  const check=({data,error})=>{if(error)throw Error(error.message);return data};
  const query=()=>client.from(table).select('*').eq('room_id',roomId);
  async function row(kind,id){
    return check(await query().eq('kind',kind).eq('item_id',id).maybeSingle());
  }
  async function rows(kind){
    const all=[];let start=0;
    while(true){
      const batch=check(await query().eq('kind',kind).eq('deleted',false)
        .order('item_id').range(start,start+499));
      all.push(...batch);if(batch.length<500)break;start+=500;
    }
    return all;
  }
  async function encode(value,kind,id,field=''){
    if(value instanceof Blob||field==='image'&&typeof value==='string'&&value.startsWith('data:')){
      const blob=value instanceof Blob?value:await (await fetch(value)).blob();
      const path=roomId+'/'+kind+'/'+encodeURIComponent(id)+'/'+crypto.randomUUID();
      const result=await client.storage.from(bucket).upload(path,blob,{contentType:blob.type||'application/octet-stream'});
      check(result);
      return {__miRosaObject:path,name:value.name||'archivo',type:blob.type,image:field==='image'};
    }
    if(Array.isArray(value))return Promise.all(value.map(v=>encode(v,kind,id)));
    if(value&&typeof value==='object')return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k,v])=>[k,await encode(v,kind,id,k)])));
    return value;
  }
  async function decode(value){
    if(value?.__miRosaObject){
      const path=value.__miRosaObject;
      if(!fileCache.has(path)){
        const task=(async()=>{
          const blob=check(await client.storage.from(bucket).download(path));
          if(value.image)return new Promise((resolve,reject)=>{
            const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
          });
          return new File([blob],value.name||'archivo',{type:value.type||blob.type});
        })();
        fileCache.set(path,task);task.catch(()=>fileCache.delete(path));
      }
      return fileCache.get(path);
    }
    if(Array.isArray(value))return Promise.all(value.map(decode));
    if(value&&typeof value==='object')return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k,v])=>[k,await decode(v)])));
    return value;
  }
  async function read(kind,id){
    const r=await row(kind,id);return !r||r.deleted?null:{state:await decode(r.payload),revision:r.revision};
  }
  async function list(kind){return Promise.all((await rows(kind)).map(r=>decode(r.payload)))}
  async function write(kind,id,state,expected){
    const payload=await encode(state,kind,id);
    if(expected===null){
      const result=await client.from(table).insert({room_id:roomId,kind,item_id:id,payload,revision:1,deleted:false});
      if(result.error?.code==='23505')throw new ConflictError();
      check(result);return 1;
    }
    const result=await client.from(table).update({payload,revision:expected+1,deleted:false})
      .eq('room_id',roomId).eq('kind',kind).eq('item_id',id).eq('revision',expected).select('revision').maybeSingle();
    const saved=check(result);if(!saved)throw new ConflictError();return saved.revision;
  }
  async function put(kind,item){
    const old=await row(kind,item.id);
    try{return await write(kind,item.id,item,old?.revision??null)}
    catch(e){
      if(e instanceof ConflictError){
        const current=await row(kind,item.id);
        if(current&&(item.isSeed||JSON.stringify(current.payload)===JSON.stringify(item)))return;
      }
      throw e;
    }
  }
  async function remove(kind,id){
    const old=await row(kind,id);if(!old)return;
    const result=await client.from(table).update({deleted:true,revision:old.revision+1})
      .eq('room_id',roomId).eq('kind',kind).eq('item_id',id).eq('revision',old.revision).select('revision').maybeSingle();
    if(!check(result))throw new ConflictError();
  }
  function notify(event){for(const fn of listeners){try{fn(event)}catch(e){console.error(e)}}}
  function start(onStatus){
    channel=client.channel('mi-rosa-'+roomId).on('postgres_changes',{
      event:'*',schema:'public',table,filter:'room_id=eq.'+roomId
    },event=>{if(event.new?.kind)notify({kind:event.new.kind,id:event.new.item_id})})
      .subscribe(status=>{
        onStatus(status);
        if(status==='SUBSCRIBED')notify({kind:'*'});
      });
  }
  return {role,read,list,write,put,remove,start,
    listen(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
    refresh(){notify({kind:'*'})},
    stop(){if(channel)client.removeChannel(channel);listeners.clear()}
  };
}
