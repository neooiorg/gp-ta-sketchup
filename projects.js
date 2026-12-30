window.Projects=(()=>{
  const $=q=>document.querySelector(q),M=Measure,uid=M.uid,dialog=$('#projectDialog'),view=$('#projectView'),sel=$('#chon-ct'),key='gp-ta.project';
  let db,g,projects={},pid=localStorage.getItem(key),mode='',expanded='',stage='',floor='',target='';
  const current=()=>projects[pid],esc=x=>g.esc(x),cash=x=>g.tien(x)+' đ',title=o=>o.ten+' '+(o.c.qc||'');
  const opt=(id,text,chosen)=>`<option value="${esc(id)}" ${chosen===id?'selected':''}>${esc(text)}</option>`;
  const zones=(p,chosen)=>p.kv.map(k=>opt(k.id,k.ten,chosen)).join('');
  const action=(a,txt,id='',cls='')=>`<button type="button" class="${cls}" data-action="${a}" data-row="${esc(id)}">${txt}</button>`;
  const notify=msg=>g.nhac(msg,5500);
  const deepLink=new URLSearchParams(location.search);
  let locate=deepLink.get('locate');
  function connect(store){
    db=store;
    let requested=new URLSearchParams(location.search).get('project');
    db.collection('projects').onSnapshot(s=>{
      projects=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
      if(requested&&Object.hasOwn(projects,requested)){
        pid=requested;
        localStorage.setItem(key,pid);
      }
      requested=null;
      if(!current())pid=Object.keys(projects)[0]||'';
      draw();
    });
  }
  function choose(id){
    pid=id;expanded=target=floor=stage='';localStorage.setItem(key,id);draw();
  }
  async function save(p,id=pid){
    if(!db||!id)throw Error('Kho công trình chưa kết nối.');
    await db.doc('projects/'+id).set(p);
  }
  let stopReview;
  function clearReview(){
    stopReview?.();stopReview=null;
    dialog.classList.remove('reviewDialog');
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)clearReview()});
  function form(head,body,ok,run,reviewRow=null){
    clearReview();
    dialog.innerHTML=`<form><h2>${esc(head)}</h2>${body}<p role="alert" class="warn"></p><div class="dau">${action('cancel','Hủy')}<button class="ch" type="submit">${esc(ok)}</button></div></form>`;
    const f=dialog.querySelector('form');
    if(reviewRow&&window.reviewSKP){
      dialog.classList.add('reviewDialog');
      const host=document.createElement('section'),fields=document.createElement('div');
      host.className='reviewPane';fields.className='reviewFields';
      fields.append(...Array.from(f.children).slice(1));
      f.append(host,fields);
      stopReview=window.reviewSKP(host,pid,current(),reviewRow);
    }
    f.onsubmit=async e=>{
      e.preventDefault();e.stopPropagation();
      const b=f.querySelector('[type=submit]');b.disabled=true;
      try{await run(new FormData(f));if(dialog.contains(f))dialog.close()}
      catch(err){f.querySelector('[role=alert]').textContent=err.message;b.disabled=false}
    };
    if(!dialog.open)dialog.showModal();
    (f.querySelector('[name=code]')||f.querySelector('input,select,textarea'))?.focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  const numeric=(name,label,x)=>`<label>${esc(label)}<input required inputmode="decimal" name="${name}" value="${esc(String(+x.toFixed(10)).replace('.',','))}"></label>`;
  function number(fd,k){
    const n=Number(String(fd.get(k)).trim().replace(',','.'));
    if(!Number.isFinite(n)||n<0||(!n&&!['x','cut'].includes(k))||k==='n'&&!Number.isInteger(n))throw Error('Kiểm tra lại '+M.labels[k].toLowerCase()+'.');
    return n;
  }
  function projectForm(edit=false,after){
    const p=edit?current():null,id=edit?pid:uid();
    form(edit?'Thông tin công trình':'Công trình mới',`<label>Tên công trình<input name="ten" required maxlength="150" value="${esc(p?.ten)}"></label><label>Tầng hoặc khu vực, mỗi dòng một tên<textarea name="zones" rows="4" required>${esc(p?p.kv.map(k=>k.ten).join('\n'):'Tầng trệt\nLầu 1')}</textarea></label>${edit?action('delete','Xóa công trình',id,'warn'):''}`,edit?'Lưu':'Tạo công trình',async fd=>{
      const ten=fd.get('ten').trim(),list=fd.get('zones').split('\n').map(x=>x.trim()).filter(Boolean);
      if(!ten||!list.length||new Set(list).size!==list.length)throw Error('Nhập tên công trình và các khu vực khác nhau.');
      const kv=list.map((t,i)=>({ten:t,id:p?.kv.find(x=>x.ten===t)?.id||(p?.kv[i]&&!list.includes(p.kv[i].ten)?p.kv[i].id:uid())}));
      if(p?.rows.some(r=>!kv.some(k=>k.id===r.zone)))throw Error('Hãy chuyển các dòng khối lượng sang khu vực khác trước khi bỏ tầng.');
      await save({...p,ten,kv,rows:p?.rows||[]},id);choose(id);
      if(after)after();else if(!edit)location.hash='mo-hinh';
    });
  }
  const stages=['Phần cọc','Phần thô','Hoàn thiện cơ bản'];
  const phase=(o,picked)=>`<label>Giai đoạn<select name="phase">${stages.map(k=>opt(k,k,picked||group(o))).join('')}</select></label>`;
  const inputs=(row,dv)=>M.fields[row.kind].map(k=>numeric(k,k==='cut'?'Phần trừ mỗi cái ('+dv+')':row.kind==='col'?({b:'Cạnh 1 (m)',h:'Cạnh 2 (m)',l:'Cao (m)'}[k]||M.labels[k]):M.labels[k],row.d[k])).join('');
  function readDims(fd,kind){
    const d=Object.fromEntries(M.fields[kind].map(k=>[k,number(fd,k)]));
    const q=M.calc({kind,d})[0];
    if(!(q>0&&Number.isFinite(q)))throw Error('Khối lượng sau khi trừ phải lớn hơn 0.');
    return d;
  }
  function add(code){
    if(!current())return projectForm(false,()=>add(code));
    const p=current(),o=g.KQ.get(code),id=pid,shape=M.defaults(o),dv=o.c.dv;
    form('Thêm vào '+p.ten,`<div><strong>${esc(title(o))}</strong><p class="mut">${esc(code)} · ${o.r.du?cash(o.ban.truoc)+'/'+esc(dv)+' trước VAT':'Chưa đủ đơn giá'}</p></div>
      <div class="dims"><label>Khu vực<select name="zone">${zones(p,target)}</select></label>${phase(o)}</div>
      ${shape&&shape.kind!=='count'?`<label>Cách đo bóc<select name="method"><option value="manual">Nhập khối lượng trực tiếp</option><option value="${shape.kind}">${esc(o.c.bt)}</option></select></label>`:''}
      <div class="dims" id="qtyFields"></div><p class="mut" id="previewQty"></p>`,'Thêm vào bảng bóc',async fd=>{
      const kind=fd.get('method')||(shape?.kind==='count'?'count':'manual');
      const row={id:uid(),code,zone:fd.get('zone'),phase:fd.get('phase'),kind,d:readDims(fd,kind),dv};
      await save({...p,rows:[...p.rows,row]},id);floor=stage='';expanded=row.id;location.hash='boc-khoi-luong';draw();
      requestAnimationFrame(()=>document.getElementById('r'+row.id)?.scrollIntoView({block:'center'}));
    });
    const formEl=dialog.querySelector('form'),method=formEl.elements.namedItem('method');
    const preview=()=>{
      const kind=method?.value||(shape?.kind==='count'?'count':'manual');
      try{
        const x=M.price({code,kind,d:readDims(new FormData(formEl),kind),dv},g);
        $('#previewQty').textContent=M.fmt(x.qty)+' '+dv+' · '+(x.total?cash(x.total.truoc)+' trước VAT':x.reason);
      }catch(err){$('#previewQty').textContent=err.message}
    };
    const show=()=>{
      $('#qtyFields').innerHTML=method?.value==='manual'||!shape?numeric('q','Khối lượng ('+dv+')',1):inputs(shape,dv);
      preview();
    };
    if(method)method.onchange=show;
    formEl.oninput=preview;show();
  }
  const canReview=(p,row)=>row.ids?.length&&/\.skp$/i.test(p.file);
  function editRow(row){
    const p=current(),id=pid;
    const options=[...g.KQ.values()].filter(o=>o.c.dv===row.dv&&(row.ids||row.kind==='manual'||M.defaults(o)?.kind===row.kind)).sort((a,b)=>Number(b.c.f===g.KQ.get(row.code)?.c.f)-Number(a.c.f===g.KQ.get(row.code)?.c.f));
    form(row.pending?'Đối chiếu và xác nhận mẫu':'Sửa khối lượng và mẫu tính giá',`<label>Mẫu GP–TA (${esc(row.dv)})<select name="code">${options.map(o=>opt(o.c.id,title(o)+' · '+o.c.id,row.code)).join('')}</select></label><label>Khu vực<select name="zone">${zones(p,row.zone)}</select></label>${phase(g.KQ.get(row.code),row.phase)}<div class="dims">${inputs(row,row.dv)}</div><p class="mut sm">${esc(row.note)} ${row.kind!=='manual'?'Số đo dòng này được ưu tiên khi tính theo mẫu.':''}</p>${row.pending?'<label><span><input type="checkbox" name="accept"> Xác nhận sử dụng mẫu đã chọn</span></label>':''}`,'Lưu thay đổi',async fd=>{
      const d=readDims(fd,row.kind);
      const next={...row,d,phase:fd.get('phase'),code:fd.get('code'),zone:fd.get('zone'),pending:!!row.pending&&!fd.has('accept'),edited:true};
      if(row.ids){
        next.name=M.rowName(next);
        next.sourceD=row.sourceD||row.d;
        next.manualZone=!!row.manualZone||row.zone!==next.zone;
      }
      if(floor)floor=next.zone;
      stage='';await save({...p,rows:p.rows.map(r=>r.id===row.id?next:r)},id);
    },canReview(p,row)?row:null);
  }
  async function importRows({rows,skip,kv,kept=0},file,scene,owner,prepare){
    if(owner!==pid)return;
    if(!rows.length)return notify('Chưa đo được cấu kiện phù hợp. Kiểm tra cảnh và thuộc tính mô hình.');
    const p=current(),old=p.rows.filter(r=>r.ids);
    const apply=async()=>{
      if(owner!==pid)throw Error('Công trình đã thay đổi.');
      floor=stage=expanded='';
      const next={...p,kv:kv||p.kv,rows:[...p.rows.filter(r=>!r.ids),...rows],file,scene,skip,modelHash:null,previewId:null};
      const commit=await prepare?.(owner,next);
      if(owner!==pid)throw Error('Công trình đã thay đổi.');
      await save(next,owner);
      commit?.();
      location.hash='boc-khoi-luong';notify('Đã ghi '+rows.length+' dòng từ '+file+'.');
    };
    if(!old.length)return apply();
    form('Cập nhật khối lượng mô hình',`<p>${esc(file)} có ${rows.length} dòng mới. Thay ${old.length} dòng mô hình hiện tại. Giữ được ${kept}/${old.filter(r=>r.edited).length} dòng đã sửa. Các chỉnh sửa không khớp sẽ bị thay thế. Các dòng thêm thủ công sẽ được giữ lại.</p>`,'Thay dòng mô hình',apply);
  }
  window.nhanAISu=async(meta,file,scene,prepare)=>{
    if(!current())return projectForm(false,()=>window.nhanAISu(meta,file,scene,prepare));
    const p=current();
    return importRows(M.aisu(meta,p.kv,g.KQ,{file,fallback:target,previous:p.file===file?p.rows:[]}),file,scene,pid,prepare);
  };
  window.tangAISu=(meta,file)=>M.levels(meta,current()?.kv,{file,fallback:target});
  window.canhDuAnAISu=()=>current()?.file==='Lau-1-AISu.skp'?current().scene:null;
  window.duAnSKP=()=>({pid,p:current()});
  function model(p){
    if(!$('#other3'))return;
    if(!$('#target'))$('#skp .spread').insertAdjacentHTML('afterend','<div class="row" id="target"></div>');
    $('#target').innerHTML=`<label for="skpKv">Tầng dự phòng</label><select id="skpKv"><option value="">Theo tên tệp</option>${zones(p,target)}</select><span class="mut sm">Tự tách tầng theo AISu và cao độ. Nếu thiếu cả hai và tên tệp không khớp, mặc định dùng ${esc(p.kv[0].ten)}.</span>`;
    $('#skpKv').onchange=e=>target=e.target.value;
    $('#other3').innerHTML='<details><summary>Nhập thêm định dạng IFC hoặc JSON SketchUp</summary><p>Kiểm tra lại tầng theo cao độ sau khi nhập. Chiều cao tầng mặc định 3,6 m.</p><input type="file" accept=".ifc,.json" id="otherFile"></details>';
    $('#otherFile').onchange=async e=>{
      const f=e.target.files[0],id=pid;if(!f)return;
      try{const m=MH.docTep(f.name,await f.text());await importRows(M.other(m,p.kv,g.KQ),f.name,null,id)}catch(err){notify(err.message)}
    };
    if(p.previewId)window.moCanhDaLuu?.();
    else {const scene=window.canhDuAnAISu();if(scene!=null)window.hienLauAISu?.(scene)}
  }
  function group(o){
    if(o?.g==='FND')return /^cọc |ép cọc|đóng cọc/i.test(o.ten)?'Phần cọc':'Phần thô';
    return ['STR','STL'].includes(o?.g)||/tường xây|xây tường|tường gạch/i.test(o?.ten)?'Phần thô':'Hoàn thiện cơ bản';
  }
  function bill(p){
    const all=p.rows.filter(r=>!floor||r.zone===floor).map(r=>M.price(r,g));
    const list=all.filter(x=>!stage||(x.row.phase||group(x.o))===stage);
    const ok=list.filter(x=>x.total),sum=g.L.ban(ok.reduce((v,x)=>v+x.qty*x.r.T,0),g.S.pg);
    return {all,list,sum,missing:list.length-ok.length};
  }
  function details(x){
    const {row,r,o,ban,qty,formula,reason}=x;
    const lines=r?.ct.filter(x=>!x.d.bo)||[];
    const visual=canReview(current(),row);
    return `<div class="breakdown"><div class="dau"><h3>Xem cách ra giá · ${esc(row.code)}</h3><div class="hang">${action('edit',visual?(row.pending?'Xem vị trí và xác nhận':'Xem vị trí và sửa'): 'Sửa khối lượng / mẫu',row.id,visual?'ch':'')}${action('remove','Xóa dòng',row.id,'warn')}</div></div>
      <p>${esc(formula)} = <b>${M.fmt(qty)} ${esc(row.dv)}</b> ${row.edited?'· Đã chỉnh sửa':''}</p>
      <p class="mut sm">${esc(row.pending?row.note:row.note?.replace('Mẫu gần nhất, cần xác nhận quy cách.', 'Đã xác nhận mẫu thay thế.'))} ${row.ids?'Thông số hình học lấy theo số đo của dòng.':''}</p>
      ${o?`<div class="hang"><a href="#ck-${encodeURIComponent(row.code)}">Mở mẫu ${esc(title(o))}</a>${action('show','Xem giá mẫu trong Tổng quan',row.id)}</div>`:''}
      ${reason?`<p class="warn">${esc(reason)}. Chưa cộng vào tổng.</p>`:''}
      ${r?`${ban?`<div class="may gpCalc">${g.thang({...o,r,ban,chac:g.L.gomNguonLuc(r).reduce((s,h)=>s+(['mua','xn','baogia'].includes(g.S.NL[h.id]?.tt)?h.tien:0),0)/r.T})}</div>`:''}<div class="work"><div><strong>Công tác cho 1 ${esc(row.dv)}</strong><b>Lượng</b><b>Trực tiếp</b></div>${lines.map(({d,r:t})=>`<div><span>${esc(d.o)} · ${esc(g.task(d))}</span><span>${M.fmt(t.q)} ${esc(g.unit(d))}</span><span>${t.loi||t.thieu.length?'Chưa đủ':cash(t.T)}</span></div>`).join('')}</div>
      <p class="sm">Vật liệu ${cash(r.VL)} · Nhân công ${cash(r.NC)} · Máy ${cash(r.M)} · Trọn gói ${cash(r.TG)}</p>
      ${ban?`<p>Trực tiếp ${cash(r.T)} + quản lý ${cash(ban.ql)} + dự phòng ${cash(ban.dp)} + lợi nhuận ${cash(ban.ln)} = <b>${cash(ban.truoc)}/${esc(row.dv)}</b> trước VAT</p><p class="mut">Cả dòng sau VAT · ${cash(x.total.sau)}</p>`:''}
      <div class="hang">${[...r.thieu].map(id=>action('rate','Nhập giá '+esc(g.S.NL[id]?.ten||id),id)).join('')}</div>`:''}</div>`;
  }
  function renderBill(p){
    const {all,list,sum,missing}=bill(p);
    const subtotal=rows=>rows.some(x=>x.total)?cash(rows.reduce((s,x)=>s+(x.total?.truoc||0),0)):'—';
    const item=x=>{
      const {row,qty,ban,total,o,reason}=x,show=row.id===expanded;
      const review=row.pending&&canReview(p,row);
      const line=`<button type="button" class="billLine" id="r${esc(row.id)}" data-action="expand" data-row="${esc(row.id)}" aria-expanded="${show}"><span><strong>${esc(row.name||o&&title(o)||row.code)}</strong><small>${esc(row.code)} · ${row.ids?row.ids.length+' đối tượng':'Thủ công'}${row.edited?' · Đã sửa':''}${row.note?.includes('Ước tính tầng')?' · Tầng theo cao độ':row.note?.includes('Thiếu nhãn tầng')?' · Tầng dự phòng':''}</small></span><span>${M.fmt(qty)} ${esc(row.dv)}</span><span>${ban?cash(ban.truoc):'<small class="warn">'+esc(reason)+'</small>'}</span><b>${review?'':total?cash(total.truoc):'—'}</b><span>${show?'−':'+'}</span></button>`;
      return (review?`<div class="pendingEntry">${line}${action('edit','Xem vị trí',row.id,'locateRow')}</div>`:line)+(show?details(x):'');
    };
    const has=list.some(x=>x.total);
    view.innerHTML=`<div class="dau"><div><h1>Bóc khối lượng</h1><p class="mut">${esc(p.ten)}${p.file?' · '+esc(p.file):''} · ${list.length} dòng</p></div><div class="hang"><a class="nut" href="#mo-hinh">Nhập mô hình</a><a class="nut" href="#cau-kien">Thêm từ Cấu kiện</a><a class="nut primary" href="#tong-quan">Xem cách ra giá</a></div></div>
      <div class="hang floorFilter"><label for="billFloor">Tầng / khu vực</label><select id="billFloor"><option value="">Tất cả các tầng</option>${zones(p,floor)}</select><span class="mut sm">Tổng tiền và Excel theo bộ lọc đang chọn</span></div>
      <div class="hang filters">${['',...stages].map(k=>action('stage',(k||(floor?'Mọi giai đoạn':'Cả công trình'))+'<b>'+subtotal(k?all.filter(x=>(x.row.phase||group(x.o))===k):all)+'</b>',k,k===stage?'ch':'')).join('')}</div>
      <div class="summary">${[['Trực tiếp',sum.T],['Giá vốn',sum.von],['Trước VAT',sum.truoc],['Sau VAT '+g.S.pg.vat+'%',sum.sau]].map(([t,x])=>`<div><span>${esc(t)}</span><strong>${has?cash(x):'—'}</strong></div>`).join('')}</div>
      <div><p class="${missing?'warn':'mut'}">${missing?`Tạm tính ${list.length-missing}/${list.length} dòng. Còn ${missing} dòng thiếu giá hoặc chờ kiểm tra. `:''}</p>
      ${has?`<p>Lợi nhuận ${cash(sum.ln)} · Biên lợi nhuận ${g.so(sum.ln/sum.truoc*100)}%</p>`:''}<p class="mut sm">Đơn giá bán trước VAT theo GP–TA, có thể gồm giá tham khảo. Bấm vào dòng để xem công thức, thay mẫu hoặc bổ sung giá.</p></div>
      ${p.skip?.length?`<details><summary class="warn">${p.skip.length} đối tượng chưa đo được trong toàn mô hình</summary>${esc(p.skip.join(' · '))}</details>`:''}
      ${p.kv.map(k=>{
        const rows=list.filter(x=>x.row.zone===k.id);if(!rows.length)return '';
        return `<div class="zone"><div class="dau"><h2>${esc(k.ten)}</h2><span>${rows.length} dòng · ${subtotal(rows)}</span></div><div class="billLine headings"><span>Cấu kiện</span><span>Khối lượng</span><span>Đơn giá</span><span>Thành tiền</span><span></span></div>${rows.map(item).join('')}</div>`;
      }).join('')}
      ${list.length?'':'<p>Chưa có dòng nào trong phần này. Nhập mô hình hoặc mở một mẫu GP–TA rồi chọn <b>Thêm vào công trình</b>.</p>'}`;
    $('#billFloor').onchange=e=>{floor=e.target.value;expanded='';draw()};
    if(locate&&pid===deepLink.get('project')&&window.reviewSKP){
      const row=p.rows.find(r=>r.id===locate);
      locate=null;
      if(row&&canReview(p,row)&&!dialog.open)editRow(row);
    }
  }
  window.addEventListener('load',()=>{if(locate)draw()},{once:true});
  function draw(){
    if(!g)return;
    const p=current();
    if(floor&&!p?.kv.some(k=>k.id===floor))floor='';
    sel.innerHTML=Object.entries(projects).map(([id,x])=>opt(id,x.ten,pid)).join('')||'<option>Chưa chọn công trình</option>';
    sel.disabled=$('#projectInfo').disabled=!p;
    $('#billExport').disabled=!p?.rows.length;
    window.doiDuAnSKP?.(pid);
    const show=mode==='mo-hinh'&&!!p;
    $('#skp').hidden=!show;view.hidden=mode!=='boc-khoi-luong'&&(mode!=='mo-hinh'||show);
    if(show)model(p);
    if(view.hidden)return;
    if(!p)view.innerHTML=`<h1>${mode==='mo-hinh'?'Mô hình 3D':'Bóc khối lượng'}</h1><p>Tạo công trình để nhập mô hình SketchUp hoặc thêm cấu kiện từ GP–TA.</p><div>${action('new','Tạo công trình','','ch')}</div>`;
    else renderBill(p);
  }
  function render(m,data){g=data;mode=m;draw()}
  window.themGP=add;
  $('#newProject').onclick=()=>projectForm();
  $('#projectInfo').onclick=()=>projectForm(true);
  sel.onchange=()=>choose(sel.value);
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');if(!el)return;
    const {action:a,row:id}=el.dataset,p=current(),row=p?.rows.find(r=>r.id===id),owner=pid;
    if(a==='add')add(id);
    if(a==='new')projectForm();
    if(a==='cancel')dialog.close();
    if(a==='stage'){stage=id;expanded='';draw()}
    if(a==='expand'){expanded=expanded===id?'':id;draw()}
    if(a==='edit')editRow(row);
    if(a==='show'){g.st.mau=row.code;location.hash='tong-quan'}
    if(a==='rate'){g.st.nl={q:id,t:'',k:''};location.hash='nguon-luc'}
    if(a==='remove')form('Xóa dòng khối lượng',`<p>${esc(row.name||row.code)} · ${esc(p.ten)}</p>`,'Xóa dòng',()=>save({...p,rows:p.rows.filter(r=>r.id!==id)},owner));
    if(a==='delete')form('Xóa công trình',`<p>Xóa ${esc(p.ten)} và toàn bộ ${p.rows.length} dòng khối lượng? Thư viện GP–TA vẫn được giữ.</p>`,'Xóa công trình',async()=>{await db.doc('projects/'+id).delete();window.discardReviewSKP?.(id);choose(pid)});
  });
  $('#billExport').onclick=async()=>{
    try{
      const p=current(),{list,sum,missing}=bill(p);if(!list.length)return notify('Chưa có khối lượng để xuất.');
      const scope=[p.kv.find(k=>k.id===floor)?.ten,stage].filter(Boolean).join(' · ')||'Cả công trình';
      if(!window.ExcelJS)await g.loadExcel();
      const wb=new ExcelJS.Workbook();
      function sheet(name,cols,widths){
        const w=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:1}]});w.addRow(cols).font={bold:true};
        widths.forEach((n,i)=>w.getColumn(i+1).width=n);
        return w;
      }
      const main=sheet('Bóc khối lượng',['Khu vực','Cấu kiện','Mã GP–TA','Quy cách mẫu','Phép tính','KL','ĐVT','Trực tiếp / ĐVT','Đơn giá bán','Trước VAT','Sau VAT','Kiểm tra'],[20,38,20,25,38,15,9,19,18,18,18,65]);
      const tasks=sheet('Công tác',['Dòng','Mã GP–TA','Mã định mức','Công tác','Lượng cả dòng','ĐVT','Chi phí trực tiếp','Thiếu giá','Khu vực'],[10,18,30,48,18,12,20,35,20]);
      const hp=sheet('Hao phí',['Dòng','Mã GP–TA','Mã nguồn lực','Tên','Lượng cả dòng','ĐVT','Giá','Thành tiền','Tình trạng','Khu vực'],[10,18,22,45,18,12,16,18,18,20]);
      for(const {row:r,o,r:cost,qty,formula,reason,ban,total} of list){
        const zone=p.kv.find(k=>k.id===r.zone)?.ten;
        const i=main.addRow([zone,r.name||o?.ten,r.code,o?.c.qc,formula,qty,r.dv,ban?.T,ban?.truoc,total?.truoc,total?.sau,[reason,r.note].filter(Boolean).join(' · ')]).number;
        if(!cost)continue;
        for(const {d,r:t} of cost.ct)if(!d.bo)tasks.addRow([i,r.code,d.o,g.task(d),qty*t.q,g.unit(d),t.thieu.length||t.loi?null:qty*t.T,t.loi||t.thieu.join(', '),zone]);
        for(const h of g.L.gomNguonLuc(cost)){const n=g.S.NL[h.id];hp.addRow([i,r.code,h.id,n?.ten,qty*h.q,n?.dv,h.g,h.g==null?null:h.tien*qty,n?.tt,zone])}
      }
      const valid=missing!==list.length;
      main.addRow([p.ten,scope,missing?'Tạm tính':'Tổng',null,null,null,null,valid?sum.T:null,null,valid?sum.truoc:null,valid?sum.sau:null,missing+' dòng chưa tính tiền. Giá GP–TA có thể gồm giá tham khảo.']).font={bold:true};
      for(const [w,cols] of [[main,[8,9,10,11]],[tasks,[7]],[hp,[7,8]]])for(const i of cols)w.getColumn(i).numFmt='#,##0';
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));a.download=p.ten+' - '+scope+' - Bóc khối lượng GP-TA.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch(err){notify('Lỗi xuất bảng. '+err.message)}
  };
  window.addEventListener('DOMContentLoaded',draw);
  return {connect,render};
})();
