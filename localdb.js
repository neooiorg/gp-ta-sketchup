// Adapter for the original app's document and collection interface.
async function openLocalStore(seed) {
  const shared=!!document.querySelector('meta[name="gp-store"]');
  const versions={};
  if(shared){
    const info=document.createElement('div');
    info.className='w mut sm';
    info.textContent='Kho chung PostgreSQL · Ai có đường dẫn cũng xem và sửa được. Không nhập dữ liệu mật.';
    document.querySelector('#top').after(info);
  }
  async function request(changes) {
    const body=JSON.stringify(shared?{changes,versions:Object.fromEntries(changes.map(([path])=>[path,versions[path]||0]))}:changes);
    const response=await fetch('/api/gpta-projects', {
      method:'POST', headers:{'X-BKL':'documents','Content-Type':'application/json'},
      body, keepalive:changes.length>0&&body.length<12000
    });
    if(response.status===409){
      const message='Dữ liệu đã được sửa ở cửa sổ khác. Chưa lưu thay đổi này. Tải lại trang để xem bản mới.';
      window.alert(message);throw Error(message);
    }
    if(!response.ok) throw Error('Không lưu được dữ liệu. Kiểm tra kết nối và nội dung.');
    const result=await response.json();
    if(!shared)return result;
    Object.assign(versions,result.versions);
    return result.data;
  }
  const docs=new Map(), subs=new Set();
  function merge(a,b) {
    if(!b||typeof b!=='object'||Array.isArray(b))return b;
    const out={...a};
    for(const [k,v] of Object.entries(b)) if(!['__proto__','constructor','prototype'].includes(k))out[k]=merge(out[k],v);
    return out;
  }
  function update(values) {
    for(const [path,v] of Object.entries(values)){
      if(v===null)docs.delete(path);
      else docs.set(path,merge(seed[path],v));
    }
    for(const s of subs) if(Object.keys(values).some(p=>s.path===p||s.path===p.slice(0,p.lastIndexOf('/'))))s.notify();
  }
  function snapshot(path) {
    const value=docs.get(path);
    return {id:path.split('/').pop(),exists:value!==undefined,data:()=>structuredClone(value)};
  }
  function subscribe(path,notify){
    const s={path,notify};subs.add(s);queueMicrotask(()=>{if(subs.has(s))notify()});
    return ()=>subs.delete(s);
  }
  for(const [key,v] of Object.entries(seed))docs.set(key,v);
  update(await request([]));
  let queue=[],scheduled=false;
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('gpta-skp-local-v1'):null;
  if(channel&&!shared)channel.onmessage=e=>update(e.data);
  async function flush(){
    const batch=queue;queue=[];scheduled=false;
    try {
      const data=await request(batch.map(r=>r.change));
      update(data);channel?.postMessage(data);
      batch.forEach(r=>r.resolve());
    } catch(e){batch.forEach(r=>r.reject(e))}
  }
  function save(path,patch) {
    return new Promise((resolve,reject)=>{
      queue.push({change:[path,patch],resolve,reject});
      if(!scheduled){scheduled=true;queueMicrotask(flush)}
    });
  }
  return {
    local:!shared,
    doc(path){return {set:v=>save(path,v),update:v=>save(path,v),delete:()=>save(path,null),
      onSnapshot:cb=>subscribe(path,()=>cb(snapshot(path)))}},
    collection(path){
      let field,dir,limit=Infinity;
      return {
        orderBy(f,d){field=f;dir=d;return this},
        limit(n){limit=n;return this},
        onSnapshot(cb){return subscribe(path,()=>{
          let rows=[...docs.keys()].filter(p=>p.slice(0,p.lastIndexOf('/'))===path);
          if(field)rows.sort((a,b)=>(docs.get(a)[field]-docs.get(b)[field])*(dir==='desc'?-1:1));
          cb({docs:rows.slice(0,limit).map(snapshot),metadata:{fromCache:false},empty:!rows.length});
        })}
      }
    }
  };
}
