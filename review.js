import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';

// Cache only the scene used for the bill. Viewing another scene must not change it.
let recent;
const keyOf=p=>JSON.stringify([p.file,p.scene,p.modelHash||null,...(p.previewId?[p.previewId]:[])]);
function cache(pid,value){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('gpta-skp-review',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('scenes');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('scenes',value?'readwrite':'readonly');
      const store=tx.objectStore('scenes'),request=value===null?store.delete(pid):value?store.put(value,pid):store.get(pid);
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}
export function discardReview(pid){
  if(recent?.pid===pid)recent=null;
  cache(pid,null).catch(()=>{});
}
function keep(pid,p,packet){
  recent={pid,key:keyOf(p),packet};
  cache(pid,{key:recent.key,data:packet.data}).catch(()=>{}); // Private windows / quota
}
async function fingerprint(file){
  const bytes=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function rememberReview(pid,p,packet,file){
  if(!packet)return;
  window.Measure.enrich(p.skip||[],packet);
  if(file)p.modelHash=await fingerprint(file);
  p.previewId=packet.previewId||null;
  return ()=>keep(pid,p,packet);
}
export async function restore(pid,p,online,signal){
  const key=keyOf(p);
  if(recent?.pid===pid&&recent.key===key)return recent.packet;
  const saved=await cache(pid).catch(()=>null);
  let data=saved?.key===key?saved.data:null;
  if(!data&&online&&p.previewId){
    const res=await fetch('/api/models/'+encodeURIComponent(p.previewId),{signal});
    if(res.ok)data=await res.arrayBuffer();
  }
  if(!data&&!online&&!p.modelHash){
    const res=await fetch('/api/project-preview',{method:'POST',headers:{'X-BKL':'preview','X-Project':pid},signal});
    if(res.ok)data=await res.arrayBuffer();
  }
  if(!data||signal.aborted)return;
  const len=new DataView(data).getUint32(0,true);
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,len)));
  const packet={data,len,meta,previewId:p.previewId};
  if(p.previewId)keep(pid,p,packet);
  return packet;
}

// Legacy rows have no file digest. Check original IDs, type and aggregate measurements,
// including rows where the user has since overridden a dimension.
export function validate(meta,p,row){
  const ids=new Set(meta.parts.map(v=>String(v[4])));
  if(row.ids.some(id=>!ids.has(String(id))))throw Error('Thiếu đối tượng của dòng này trong cảnh đã chọn.');
  if(p.modelHash)return;
  const parts=window.Measure.aisu(meta,p.kv,new Map(),{file:p.file}).rows;
  const lookup=new Map(parts.flatMap(r=>r.ids.map(id=>[String(id),r.kind])));
  for(const r of p.rows){
    if(!r.ids||r.issueKey)continue;
    const a=r.ids.map(id=>meta.bim[String(id)]);
    if(r.ids.some(id=>lookup.get(String(id))!==r.kind))throw Error('Mã đối tượng không khớp với bảng bóc.');
    const d=r.sourceD||r.d,near=(l,v)=>Math.abs(l-v)<1e-6;
    const sum=f=>a.reduce((s,b)=>s+f(b),0);
    let same=true;
    if(r.kind==='floor')same=near(d.a,sum(b=>b.area)/1e6)&&a.every(b=>near(d.t,b.thickness/1000));
    if(r.kind==='wall')same=near(d.l,sum(b=>b.length)/1000)&&a.every(b=>near(d.h,b.height/1000)&&near(d.t,b.thickness/1000));
    if(r.kind==='beam'||r.kind==='col')same=a.every(b=>near(d.b,b.b/1000)&&near(d.h,(r.kind==='beam'?(b.h??b.d??b.height):b.d)/1000)&&near(d.l,(r.kind==='beam'?b.length:b.height)/1000));
    if(r.kind==='stair')same=near(d.v,sum(b=>b.rc_vol)*.0254**3);
    if(['wood','al','win'].includes(r.kind))same=a.every(b=>near(d.b,(b.cg_w_phubi||b.cnk_w_phubi)/1000)&&near(d.h,(b.cg_h_phubi||b.cnk_h_phubi)/1000));
    if(!same)throw Error('Kích thước gốc đã thay đổi. Hãy chọn đúng phiên bản SKP của bảng bóc.');
  }
}
function floorParts({meta,len,data},p,row){
  const chosen=new Set(row.ids.map(String));
  const {byId}=window.Measure.levels(meta,p.kv,{file:p.file});
  const floors=new Set([...chosen].map(id=>byId.get(id)?.zone));
  let off=4+len;
  const items=new Map();
  for(const [name,tag,count,rgba,pid] of meta.parts){
    const id=String(pid),start=off;off+=count*12;
    if(!floors.has(byId.get(id)?.zone))continue;
    if(!items.has(id))items.set(id,{id,name,tag,floor:byId.get(id)?.ten,box:new T.Box3(),mesh:[],line:[]});
    const item=items.get(id),points=new Float32Array(data,start,count*3);
    item[rgba?'mesh':'line'].push(points);
    item.box.union(new T.Box3().setFromArray(points));
  }
  return items;
}
function combine(items,key){
  const sets=items.flatMap(x=>x[key]),pos=new Float32Array(sets.reduce((s,a)=>s+a.length,0));
  let i=0;
  for(const a of sets){pos.set(a,i);i+=a.length}
  return pos;
}
const makeBox=items=>items.reduce((box,it)=>box.union(it.box),new T.Box3());

// Independent scene so an inspection never changes the main viewer's filters or camera.
function viewport(host,items,ids,onPick){
  const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{antialias:true});
  host.append(canvas);
  const renderer=gl?new T.WebGLRenderer({canvas,context:gl,antialias:true}):null;
  const ctx=gl?null:canvas.getContext('2d');
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.001,1000);
  cam.up.set(0,0,1);
  cam.position.set(0,-.001,10);
  const controls=new OrbitControls(cam,canvas);
  controls.screenSpacePanning=true;controls.maxZoom=100;controls.minZoom=.3;
  const sun=new T.DirectionalLight(0xffffff,1.75);
  sun.position.set(-3,-4,8);
  scene.add(new T.HemisphereLight(0xffffff,0xe6eef7,2.1),sun);
  for(const light of scene.children)light.layers.enable(1);
  renderer?.setClearColor(0xf3f6f8);
  const all=[...items.values()],full=makeBox(all),span=full.getSize(new T.Vector3()).length()||1;
  const layers=[];
  let focus=full,angle=false,alone=false,zoom=false,ready=false,pins=[];
  function labels(picked){
    pins.forEach(pin=>pin.el.remove());
    pins=[];
    if(picked.length>10)return;
    for(const item of picked){
      const el=document.createElement('button'),number=ids.indexOf(item.id)+1;
      const mark=item.name.match(/^[A-ZĐ]{1,4}\d+(?:-\d+)?(?=\s|$)/)?.[0];
      el.type='button';el.className='rvPin';
      el.textContent=mark||('#'+number);
      el.title=item.name+' · ID '+item.id;
      el.setAttribute('aria-label','Xem '+el.title);
      el.onclick=()=>onPick(item.id);
      host.append(el);
      pins.push({el,point:item.box.getCenter(new T.Vector3())});
    }
  }
  function projectLabels(){
    const used=[],w=host.clientWidth,h=host.clientHeight;
    for(const {point,el} of pins){
      const v=point.clone().project(cam),x=(v.x+1)*w/2,y=(1-v.y)*h/2;
      const mid=y<50||(y>=h/2&&y<h-50)?y+36:y-36;
      el.hidden=alone||x<24||x>w-24||y<0||y>h||mid<13||mid>h-13||
        used.some(([u,t])=>Math.abs(u-x)<52&&Math.abs(mid-t)<28);
      if(el.hidden)continue;
      el.style.left=x+'px';el.style.top=mid+'px';
      el.classList.toggle('rvBelow',mid>y);
      used.push([x,mid]);
    }
  }
  function clear(){
    for(const o of layers){scene.remove(o);o.geometry.dispose();o.material.dispose()}
    layers.length=0;
  }
  function add(set,line,active){
    const pos=combine(set,line?'line':'mesh');
    if(!pos.length)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    const color=active?(line?0x922e07:0xff671a):(line?0x748797:0xcad5df);
    let obj;
    if(line)obj=new T.LineSegments(geo,new T.LineBasicMaterial({color}));
    else{
      geo.computeVertexNormals();
      obj=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
    }
    obj.userData.active=active;
    // Draw the selected geometry over its surroundings even below a slab or behind a wall.
    obj.renderOrder=(active?2:0)+(line?1:0);
    obj.visible=active||!alone;
    layers.push(obj);scene.add(obj);
  }
  function render(){
    if(!ready)return;
    cam.updateMatrixWorld();
    projectLabels();
    if(renderer){
      cam.layers.set(0);renderer.autoClear=true;renderer.render(scene,cam);
      renderer.autoClear=false;renderer.clearDepth();cam.layers.set(1);renderer.render(scene,cam);
      return;
    }
    // Software plan view on computers without WebGL 2.
    const w=canvas.width,h=canvas.height,v=new T.Vector3();
    ctx.fillStyle='#f3f6f8';ctx.fillRect(0,0,w,h);
    cam.updateMatrixWorld();
    for(const o of layers){
      if(!o.visible)continue;
      const a=o.geometry.attributes.position.array,line=o.isLineSegments,step=line?2:3;
      ctx.strokeStyle=ctx.fillStyle='#'+o.material.color.getHexString();
      ctx.lineWidth=(o.userData.active?1.4:.65)*w/host.clientWidth;
      ctx.beginPath();
      for(let i=0;i<a.length;i+=3){
        v.fromArray(a,i).project(cam);
        const x=(1+v.x)*w/2,y=(1-v.y)*h/2;
        if(i/3%step===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        if(!line&&i%9===6){ctx.closePath();ctx.fill();ctx.beginPath()}
      }
      if(line)ctx.stroke();
    }
  }
  function fit(){
    const box=alone||zoom?focus:full,center=box.getCenter(new T.Vector3());
    const dir=angle?new T.Vector3(.46,-1,.96):new T.Vector3(0,-.00001,1);
    ready=false;cam.position.copy(center).addScaledVector(dir.normalize(),span*2);
    cam.near=span*.00001;cam.far=span*5;cam.zoom=1;
    controls.enableRotate=angle;controls.target.copy(center);cam.lookAt(center);
    controls.update();cam.updateMatrixWorld();
    const ext=box.clone().applyMatrix4(cam.matrixWorldInverse).getSize(new T.Vector3());
    const ratio=host.clientWidth/Math.max(1,host.clientHeight)||1;
    const half=Math.max(ext.x/ratio,ext.y,span*.001)*(zoom && !alone ? .84 : .59);
    cam.top=half;cam.bottom=-half;cam.right=half*ratio;cam.left=-cam.right;
    cam.updateProjectionMatrix();ready=true;render();
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight,k=Math.min(2,devicePixelRatio||1);
    if(!w||!h)return;
    if(renderer){renderer.setPixelRatio(k);renderer.setSize(w,h,false)}
    else{canvas.width=w*k;canvas.height=h*k}
    fit();
  }
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(host);
  controls.addEventListener('change',render);
  return {
    has3D:!!renderer,
    select(ids){
      clear();
      const picked=all.filter(x=>ids.has(x.id)),others=all.filter(x=>!ids.has(x.id));
      focus=makeBox(picked);
      labels(picked);
      for(const active of [false,true])for(const line of [false,true])add(active?picked:others,line,active);
      for(const obj of layers)if(obj.userData.active)obj.layers.set(1);
      resize();
    },
    view(mode){angle=mode==='iso';fit()},
    mode(mode){
      alone=mode==='solo';zoom=mode==='near';
      for(const o of layers)o.visible=o.userData.active||!alone;
      fit();
    },
    dispose(){ready=false;resizeObserver.disconnect();controls.dispose();clear();renderer?.dispose();renderer?.forceContextLoss();canvas.remove()}
  };
}

export function attachReview(host,pid,p,row,readScene,online){
  const job=new AbortController(),signal=job.signal;
  const ids=row.ids.map(String),many=ids.length>1;
  let vp;
  const $=sel=>host.querySelector(sel);
  host.innerHTML=`<div class="rvHead"><strong></strong><span></span></div>
    <div class="rvEmpty" role="status"><p>Đang tìm cấu kiện trong mô hình…</p>
      <button type="button" hidden>Chọn lại tệp SKP</button><input type="file" accept=".skp" hidden></div>
    <div class="rvReady" hidden>
      <div class="rvTools">
        <div><button type="button" data-angle="plan" aria-pressed="true">Mặt bằng</button><button type="button" data-angle="iso" aria-pressed="false">3D</button></div>
        <div><button type="button" data-mode="all" aria-pressed="true">Toàn tầng</button><button type="button" data-mode="near" aria-pressed="false">Phóng gần</button><button type="button" data-mode="solo" aria-pressed="false">Tách riêng</button></div>
      </div>
      <div class="rvStage"></div>
      <div class="rvLegend"><span></span><small></small></div>
      <div class="rvPager"><button type="button" aria-label="Đối tượng trước">‹</button><select aria-label="Đối tượng trong dòng"></select><button type="button" aria-label="Đối tượng tiếp theo">›</button></div>
      <div class="rvInfo" aria-live="polite"></div>
    </div>`;
  $('.rvHead strong').textContent=row.name;
  $('.rvHead span').textContent=(p.kv.find(k=>k.id===row.zone)?.ten||'')+' · '+ids.length+' đối tượng';
  const picker=$('input'),retry=$('.rvEmpty button'),status=$('.rvEmpty p');
  const fail=message=>{
    if(signal.aborted)return;
    status.textContent=message+' Chọn “'+p.file+'” để xem vị trí. Bảng bóc sẽ được giữ nguyên.';
    retry.hidden=false;
  };
  function open(packet){
    if(signal.aborted)return;
    validate(packet.meta,p,row);
    const items=floorParts(packet,p,row);
    if(ids.some(id=>!items.has(id)||items.get(id).box.isEmpty()))throw Error('Thiếu hình học.');
    const select=$('select');
    vp=viewport($('.rvStage'),items,ids,id=>{select.value=id;change()});
    if(many)select.add(new Option('Tất cả '+ids.length+' đối tượng trong dòng',''));
    ids.forEach((id,i)=>select.add(new Option((i+1)+' / '+ids.length+' · '+items.get(id).name+' · ID '+id,id)));
    $('.rvPager').hidden=!many;
    const iso=$('[data-angle="iso"]');
    iso.disabled=!vp.has3D;
    if(!vp.has3D)iso.title='Cần WebGL 2 để xoay 3D';
    const hint=()=>$('.rvLegend small').textContent=iso.getAttribute('aria-pressed')==='true'?'Kéo để xoay · Cuộn để thu phóng':'Cuộn để thu phóng · Kéo chuột phải để di chuyển';
    const change=()=>{
      const id=select.value,item=items.get(id);
      vp.select(new Set(item?[id]:ids));
      $('.rvLegend span').textContent=item?'Đối tượng '+(ids.indexOf(id)+1)+' / '+ids.length:'Đang chọn cả '+ids.length+' đối tượng';
      const info=$('.rvInfo');
      if(item){
        const size=item.box.getSize(new T.Vector3()).toArray().map(x=>Math.round(x*1000).toLocaleString('vi-VN'));
        info.textContent=item.name+' · ID '+id+' · '+item.tag+' · Kích thước bao X × Y × Z (mm) '+size.join(' × ')+'.';
      }else info.textContent='Màu cam đánh dấu các đối tượng trong dòng. Dùng mũi tên để xem từng đối tượng.';
      if(many)info.textContent+=' Xác nhận áp dụng cho cả dòng.';
    };
    select.onchange=change;
    host.querySelectorAll('.rvPager button').forEach((b,i)=>b.onclick=()=>{
      const index=select.selectedIndex;
      select.selectedIndex=i?(index%ids.length)+1:(index<=1?ids.length:index-1);
      change();
    });
    for(const key of ['angle','mode']){
      const group=host.querySelectorAll('[data-'+key+']');
      group.forEach(b=>b.onclick=()=>{
        group.forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
        if(key==='angle')vp.view(b.dataset.angle);else vp.mode(b.dataset.mode);
        hint();
      });
    }
    $('.rvEmpty').hidden=true;$('.rvReady').hidden=false;
    hint();change();
    if(row.iso&&vp.has3D){iso.click();host.querySelector('[data-mode="near"]').click()}
    recent={pid,key:keyOf(p),packet};
  }
  retry.onclick=()=>picker.click();
  picker.onchange=async()=>{
    const f=picker.files[0];picker.value='';
    if(!f)return;
    if(f.name!==p.file||!f.size||f.size>200000000)return fail('Sai tên hoặc dung lượng tệp.');
    retry.hidden=true;status.textContent='Đang đối chiếu tệp và mã đối tượng…';
    try{
      if(p.modelHash&&await fingerprint(f)!==p.modelHash)return fail('Phiên bản tệp không khớp.');
      const packet=await readScene(f,p.scene??-1,signal);
      if(signal.aborted)return;
      open(packet);keep(pid,p,packet);
    }catch(e){fail(e instanceof TypeError&&online?'Kiểm tra kết nối đến máy chủ đọc SKP.':e.message)}
  };
  restore(pid,p,online,signal).then(packet=>packet?open(packet):fail('Chưa có mô hình trên máy này.')).catch(e=>fail(e.message));
  return ()=>{job.abort();vp?.dispose();host.replaceChildren()};
}
