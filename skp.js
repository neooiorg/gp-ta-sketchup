import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {attachReview,rememberReview,discardReview,restore,validate} from './review.js';

const root=document.querySelector('#skp'), $=s=>root.querySelector(s);
root.innerHTML=`
<div class="row spread">
  <div><h2 id="filename">Mô hình SketchUp</h2><div class="mut" id="info">Đọc thuộc tính AISu và ghép mẫu GP–TA</div></div>
  <div class="row"><button id="bocAISu" hidden>Bóc từ AISu</button><button id="example">Mở lầu 1 AISu</button><button class="chinh" id="choose">Nhập tệp SKP</button>
  <input hidden id="fileSKP" type="file" accept=".skp"></div>
</div>
<div class="err" role="alert" hidden></div>
<div class="workspace">
  <div class="viewer">
    <div class="row tools" hidden>
      <button id="iso">Góc 3D</button><button id="topSKP">Từ trên</button><button id="fit">Vừa khung</button>
      <button id="edges" aria-pressed="true">Nét cạnh</button><button id="full">Toàn màn hình</button>
    </div>
    <div class="stage">
    <div class="panel" role="status">
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><path d="M32 4 57 18 57 46 32 60 7 46 7 18Z M7 18l25 14 25-14 M32 32v28 M19 11l26 14v14l-13 7-12-7V25l25-14"/></svg>
      <strong>Kéo thả tệp SketchUp vào đây</strong><p>Tệp .skp tối đa 200 MB</p>
      <button id="pick" class="chinh">Chọn tệp trên máy</button>
    </div>
    </div>
  </div>
  <aside class="side">
    <h3><label for="sceneSKP">Cảnh SketchUp</label></h3>
    <select id="sceneSKP" disabled><option>Chưa có mô hình</option></select>
    <div id="floorPanel" hidden><h3>Tầng hiển thị</h3><div class="floors"></div></div>
    <div class="row spread"><h3>Thẻ hiển thị</h3><button id="restore" disabled>Hiện tất cả</button></div>
    <div class="tags"><p class="mut">Các thẻ sẽ hiện khi mở tệp.</p></div>
    <div class="readout"><b id="part">Thông tin cấu kiện</b><p id="size">Chọn một đối tượng trên mô hình để xem kích thước bao.</p></div>
  </aside>
</div>
<div class="row spread hint"><span>Kéo để xoay · Cuộn để thu phóng · Kéo chuột phải để di chuyển</span><span>Nhập SKP có thuộc tính AISu để bóc khối lượng. Đổi cảnh chỉ thay đổi phần xem.</span></div>
<div id="other3"></div>`;

const stage=$('.stage'), panel=$('.panel'), pick=$('#fileSKP'), chooser=$('#sceneSKP');
const online=!!document.querySelector('meta[name="gp-store"]');
if(online){
  $('#example').hidden=true;
  panel.querySelector('p').textContent='Tệp .skp tối đa 64 MB';
  $('.workspace').insertAdjacentHTML('beforebegin','<p class="sm mut">Chọn tệp SKP (tối đa 64 MB) để máy chủ Gia Phú đọc trực tiếp. Máy chủ xóa tệp gốc sau khi đọc. Ai có địa chỉ web đều có thể xem cảnh 3D và sửa bảng bóc đã lưu. Chọn lại tệp gốc để đổi cảnh.</p>');
}
const original=panel.innerHTML;
let renderer,camera,controls,model,selection,source,index=-1,edges=true,busy=null;
const scene=new T.Scene(), bounds=new T.Box3(), pointer=new T.Vector2();
const vector=a=>new T.Vector3(a[0],a[2],-a[1]);
const format=n=>n.toLocaleString('vi-VN');
const render=()=>{if(renderer) renderer.render(scene,camera)};
const msg=s=>{ $('.err').hidden=!s; $('.err').textContent=s };
function init(){
  if(renderer) return;
  camera=new T.OrthographicCamera(-1,1,1,-1,.01,1000);
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!gl) throw Error('Không mở được WebGL 2. Hãy bật tăng tốc đồ họa trong trình duyệt.');
  renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  renderer.setClearColor(0xfafaf8);
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  stage.append(canvas);
  const sun=new T.DirectionalLight(0xffffff,1.8);
  sun.position.set(-4,9,5);
  scene.add(new T.HemisphereLight(0xffffff,0xdedbe0,2.05),sun);
  controls=new OrbitControls(camera,canvas);
  controls.zoomToCursor=true;
  controls.addEventListener('change',render);
  let start;
  canvas.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]});
  canvas.addEventListener('pointerup',e=>{
    if(!model||e.button!==0||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)return;
    const r=canvas.getBoundingClientRect();
    pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    const ray=new T.Raycaster();
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(model.children.filter(o=>o.visible&&o.isMesh),false)[0];
    const item=hit?.object.userData.ranges.find(i=>i.end>hit.faceIndex*3);
    showPart(item);
  });
  new ResizeObserver(()=>{if(stage.clientWidth&&stage.clientHeight) resize()}).observe(stage);
}
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  const half=camera.top;
  camera.left=-half*w/h; camera.right=-camera.left;
  camera.updateProjectionMatrix(); render();
}
function showPart(item){
  if(selection){scene.remove(selection);selection.geometry.dispose();selection.material.dispose();selection=null}
  $('#part').textContent=item?.name||'Thông tin cấu kiện';
  $('#size').textContent='Chọn một đối tượng trên mô hình để xem kích thước bao.';
  if(item){
    const size=item.box.getSize(new T.Vector3());
    $('#size').textContent='Bao theo trục X × Y × Z (mm)  '+[size.x,size.z,size.y].map(v=>format(Math.round(v*1000))).join(' × ');
    selection=new T.Box3Helper(item.box,0xd1391c);
    selection.material.depthTest=false;selection.renderOrder=10;
    scene.add(selection);
  }
  render();
}
function fit(direction){
  if(!model)return;
  const center=bounds.getCenter(new T.Vector3());
  const span=bounds.getSize(new T.Vector3()).length()||1;
  const d=direction||camera.position.clone().sub(controls.target);
  if(!d.lengthSq())d.set(1,1,1);
  d.normalize();
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(d,span*2);
  camera.near=span*.00001;camera.far=span*20;camera.zoom=1;
  camera.lookAt(center);controls.update();
  camera.updateMatrixWorld();
  const ext=bounds.clone().applyMatrix4(camera.matrixWorldInverse).getSize(new T.Vector3());
  camera.top=.56*Math.max(ext.y,ext.x*stage.clientHeight/Math.max(1,stage.clientWidth),span*.01);
  camera.bottom=-camera.top;
  resize();
}

// Batch meshes by tag and floor. Keep ranges to identify the original root object on click.
function decode({data,len,meta},file){
  const {kv,byId}=window.tangAISu(meta,file);
  const tags=new Set(),floors=new Set();
  const sections=new Map(),objects=new Map(),group=new T.Group();
  let off=4+len;
  for(const [name,tag,n,rgba,id] of meta.parts){
    const floor=byId.get(String(id))?.ten||'Chưa xác định';
    const layer=tag||'Layer0',key=JSON.stringify([layer,floor]);
    tags.add(layer);floors.add(floor);
    if(!sections.has(key))sections.set(key,{tag:layer,floor,sets:{tri:[],line:[]}});
    if(!objects.has(id))objects.set(id,{name:floor+' · '+name,box:new T.Box3()});
    const src=new Float32Array(data,off,n*3);off+=src.byteLength;
    sections.get(key).sets[rgba?'tri':'line'].push({src,rgba,item:objects.get(id)});
  }
  for(const {tag,floor,sets} of sections.values()){
    for(const [type,list] of Object.entries(sets)){
      if(!list.length)continue;
      const line=type==='line',len=list.reduce((s,x)=>s+x.src.length,0);
      const pos=new Float32Array(len),colors=line?null:new Float32Array(len);
      const ranges=[],point=new T.Vector3();
      let i=0;
      for(const {src,rgba,item} of list){
        const c=rgba&&new T.Color().setRGB(rgba[0]/255,rgba[1]/255,rgba[2]/255,T.SRGBColorSpace);
        for(let j=0;j<src.length;j+=3){
          point.set(src[j],src[j+2],-src[j+1]);point.toArray(pos,i);
          item.box.expandByPoint(point);
          if(c)c.toArray(colors,i);
          i+=3;
        }
        ranges.push({...item,end:i/3});
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(pos,3));
      let obj;
      if(line)obj=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x383838}));
      else{
        geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals();
        obj=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
      }
      obj.userData={tag,floor,ranges};obj.visible=!line||edges;group.add(obj);
    }
  }
  const names=kv.map(k=>k.ten).filter(t=>floors.has(t));
  return {group,tags:[...tags],floors:names};
}
function refreshTags(){
  if(!model)return;
  const tags=new Set([...root.querySelectorAll('.tags input:checked')].map(el=>el.value));
  const floors=new Set([...root.querySelectorAll('.floors input:checked')].map(el=>el.value));
  for(const o of model.children)o.visible=(floors.has(o.userData.floor)||$('#floorPanel').hidden)&&tags.has(o.userData.tag)&&(!o.isLineSegments||edges);
  showPart(null);
}
let measured,requested=false,project,packetForReview;
function releaseModel(){
  $('#floorPanel').hidden=true;
  $('.floors').replaceChildren();
  if(model){
    scene.remove(model);
    model.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});
    model=null;
  }
  showPart(null);
}
window.doiDuAnSKP=pid=>{
  if(project===pid)return;
  project=pid;
  busy?.abort();busy=null;requested=false;
  measured=source=packetForReview=null;index=-1;
  releaseModel();
  msg('');panel.hidden=false;panel.innerHTML=original;
  $('#filename').textContent='Mô hình SketchUp';
  $('#info').textContent='Đọc thuộc tính AISu và ghép mẫu GP–TA';
  $('#bocAISu').hidden=$('.tools').hidden=true;
  chooser.replaceChildren(new Option('Chưa có mô hình','-1'));
  chooser.disabled=$('#restore').disabled=true;
  $('#choose').disabled=$('#example').disabled=false;
  $('.tags').replaceChildren();
};
async function readScene(file,i,signal){
  const res=await fetch(file?'/api/skp':'/api/lau-1',{method:'POST',headers:{'X-BKL':'skp','X-Scene':String(i)},body:file||null,signal});
  if(!res.ok)throw Error(res.headers.get('Content-Type')?.startsWith('text/plain')?await res.text():online?'Không đọc được tệp SKP trên máy chủ.':'Mở ứng dụng bằng start.cmd để xem SKP trên máy.');
  const data=await res.arrayBuffer(),len=new DataView(data).getUint32(0,true);
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,len)));
  return {data,len,meta,previewId:res.headers.get('X-Model')};
}
window.discardReviewSKP=discardReview;
window.linkSceneSKP=async(pid,p,file)=>{
  if(file&&file.name!==p.file)throw Error('Chọn đúng tệp '+p.file+'.');
  if(file&&(!file.size||file.size>(online?64000000:200000000)))throw Error('Tệp trống hoặc quá giới hạn '+(online?64:200)+' MB.');
  const packet=file?await readScene(file,p.scene??-1):await restore(pid,p,online,new AbortController().signal);
  if(!packet)return;
  const next={...p,skip:[]};
  const commit=await rememberReview(pid,next,packet,file);
  if(file&&p.modelHash&&p.modelHash!==next.modelHash)throw Error('Phiên bản SKP không khớp.');
  if(!file)next.modelHash=p.modelHash;
  validate(packet.meta,p,{ids:p.rows.flatMap(r=>r.ids||[])});
  next.skip=Measure.matchIssues(p,packet);
  return {next,commit};
};
window.reviewSKP=(host,pid,p,row)=>attachReview(host,pid,p,row,readScene,online);
function takeoff(){
  const packet=packetForReview,file=source;
  return window.nhanAISu(measured,file?.name||'Lau-1-AISu.skp',index,
    (pid,p)=>rememberReview(pid,p,packet,file));
}
$('#bocAISu').onclick=takeoff;
async function load(file,sceneIndex=-1,auto=false,saved=null){
  if(busy)return;
  if(online&&file?.size>64000000)return msg('Bản web nhận tệp SKP tối đa 64 MB.');
  if(file&&(!/\.skp$/i.test(file.name)||!file.size||file.size>200000000))return msg('Chọn một tệp .skp có dữ liệu, tối đa '+(online?64:200)+' MB.');
  if(location.protocol==='file:')return msg('Mở start.cmd trong thư mục ứng dụng để đọc tệp SKP.');
  const name=saved?.p.file||file?.name||'Lau-1-AISu.skp';
  const job=busy=new AbortController();
  msg('');$('#bocAISu').hidden=true;
  window.boAISu?.();panel.hidden=false;
  panel.innerHTML='<strong>Đang đọc mô hình…</strong><p></p>';
  panel.querySelector('p').textContent=name;
  chooser.disabled=$('#choose').disabled=$('#example').disabled=true;
  try{
    let packet=saved?await restore(saved.pid,saved.p,true,job.signal):await readScene(file,online&&auto?-2:sceneIndex,job.signal);
    if(busy!==job)return;
    if(!packet)throw Error('Chưa tải được cảnh đã lưu. Chọn lại tệp SKP để mở.');
    if(online&&auto)sceneIndex=packet.meta.selected;
    if(!online&&auto&&sceneIndex===-1){
      // The saved view may be a 2D plan with door heads and stairs hidden.
      const full=packet.meta.scenes.findIndex(s=>/^\s*0?2\W*mo\s+hinh\s+3d\s*$/i.test(s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')));
      if(full>=0){
        panel.querySelector('p').textContent=name+' · '+packet.meta.scenes[full];
        packet=await readScene(file,full,job.signal);
        if(busy!==job)return;
        sceneIndex=full;
      }
    }
    const {meta}=packet;
    releaseModel();
    source=file;index=sceneIndex;
    measured=meta;packetForReview=packet;
    $('#filename').textContent=name;
    const count=new Set(meta.parts.map(p=>p[4])).size;
    $('#info').textContent=format(count)+' đối tượng · '+meta.scenes.length+' cảnh đã lưu';
    chooser.replaceChildren(new Option('Góc nhìn khi lưu','-1'),...meta.scenes.map((s,i)=>new Option(s||'Cảnh '+(i+1),String(i))));
    chooser.value=String(index);
    try{
      init();
      const {group,tags,floors}=decode(packet,name);
      model=group;scene.add(group);bounds.setFromObject(group);
      $('#info').textContent=format(count)+' đối tượng hiển thị · '+tags.length+' thẻ · '+meta.scenes.length+' cảnh đã lưu';
      const checkbox=t=>{
        const label=document.createElement('label'),box=document.createElement('input');
        box.type='checkbox';box.checked=true;box.value=t;box.onchange=refreshTags;
        label.append(box,document.createTextNode(t));return label;
      };
      $('.tags').replaceChildren(...tags.sort().map(checkbox));
      $('.floors').replaceChildren(...floors.map(checkbox));
      $('#floorPanel').hidden=!floors.length;
      $('.tools').hidden=false;$('#restore').disabled=false;
      fit(meta.camera?vector(meta.camera[0]).sub(vector(meta.camera[1])):new T.Vector3(1,1,1));
    }catch(err){
      console.warn(err);
      releaseModel();
      $('.tags').replaceChildren();
      $('.tools').hidden=$('#restore').disabled=true;
    }
    if(!Object.keys(meta.bim||{}).length)msg('Cảnh này thiếu thuộc tính AISu. Chọn cảnh 3D có cấu kiện AISu hoặc nhập JSON, IFC để bóc khối lượng.');
    else if(auto){
      try{await takeoff()}
      catch(err){
        if(busy===job)msg('Đã đọc mô hình nhưng chưa ghi được khối lượng. Hãy thử lại bằng nút Bóc từ AISu.');
        console.warn(err);
      }
    }
  }catch(err){
    if(busy!==job)return;
    msg(err instanceof TypeError?(online?'Không kết nối được máy chủ đọc SKP. Vui lòng thử lại.':'Không kết nối được trình đọc. Hãy chạy lại start.cmd.'):err.message);
    console.warn(err);
  }finally{
    if(busy!==job)return;
    busy=null;panel.hidden=!!model;
    if(!model){
      panel.innerHTML=original;
      if(measured){
        panel.querySelector('strong').textContent='Đã đọc tệp, chưa thể hiển thị 3D';
        panel.querySelector('p').textContent='Bật WebGL 2 để xem mô hình. Vẫn có thể bóc dữ liệu AISu.';
      }
    }
    $('#bocAISu').hidden=(online&&!source)||!Object.keys(measured?.bim||{}).length;
    chooser.disabled=(online&&!source)||!measured||chooser.options.length<=1;chooser.value=String(index);
    $('#choose').disabled=$('#example').disabled=false;
  }
}
window.openSKP=f=>load(f,-1,true);
$('#choose').onclick=()=>pick.click();
panel.onclick=e=>{if(e.target.id==='pick')pick.click()};
pick.onchange=()=>{const f=pick.files[0];pick.value='';if(f)window.openSKP(f)};
$('#example').onclick=()=>load(null,1,true);
chooser.onchange=()=>load(source,Number(chooser.value));
$('#topSKP').onclick=()=>fit(new T.Vector3(0,1,.00001));
$('#iso').onclick=()=>fit(new T.Vector3(.5,1.3,1));
$('#fit').onclick=()=>fit();
$('#edges').onclick=e=>{edges=!edges;e.currentTarget.setAttribute('aria-pressed',edges);refreshTags()};
$('#restore').onclick=()=>{root.querySelectorAll('.tags input,.floors input').forEach(x=>x.checked=true);refreshTags()};
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('.workspace').requestFullscreen();
document.addEventListener('fullscreenchange',()=>$('#full').textContent=document.fullscreenElement?'Thu nhỏ':'Toàn màn hình');
for(const evt of ['dragover','dragleave','drop'])root.addEventListener(evt,e=>{
  e.preventDefault();root.classList.toggle('drag',evt==='dragover');
  if(evt==='drop'&&e.dataTransfer.files.length)window.openSKP(e.dataTransfer.files[0]);
});
window.hienLauAISu=i=>{
  if(!online&&!requested&&!busy&&!measured){requested=true;load(null,i??1)}
};
window.moCanhDaLuu=()=>{
  const saved=window.duAnSKP?.();
  if(!online||!saved?.p?.previewId||busy||measured)return;
  window.doiDuAnSKP(saved.pid);
  load(null,saved.p.scene,false,saved);
};
if(online&&!root.hidden)window.moCanhDaLuu();
else if(new URLSearchParams(location.search).has('lau1'))window.hienLauAISu(1);
else if(!root.hidden&&window.canhDuAnAISu?.()!=null)window.hienLauAISu(window.canhDuAnAISu());
