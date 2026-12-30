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
    form(edit?'Thông tin công trình':'Công trình mới',`<label>Tên công trình<input name="ten" required maxlength="150" value="${esc(p?.ten)}"></label>${edit?action('delete','Xóa công trình',id,'warn'):''}`,edit?'Lưu':'Tạo công trình',async fd=>{
      const ten=fd.get('ten').trim();
      if(!ten)throw Error('Nhập tên công trình.');
      const kv=p?.kv||[{id:uid(),ten:'Chưa phân tầng',temporary:true}];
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
  function boqManual(id,old){
    const p=current(),owner=pid,d=Boq.byId.get(id);
    const qty=String(old?.d.q??'').replace('.',','),rate=String(old?.unitCost??'').replace('.',',');
    form(id+' · '+d.ten,`<p>${esc(d.cach)}. Dòng nguồn sẽ cập nhật KLCT khi mã này đã ghi nhận và chưa chốt khối lượng riêng.</p>
      <label>Khu vực<select name="zone">${zones(p,old?.zone)}</select></label>
      <label>Khối lượng (${esc(d.dvt)})<input name="q" required placeholder="Ví dụ 3,5 × 4" value="${esc(qty)}"></label>
      <label>Đơn giá trực tiếp (đ/${esc(d.dvt)})<input name="rate" value="${esc(rate)}" placeholder="Để trống nếu chưa có giá"></label>
      <label>Diễn giải<input name="note" value="${esc(old?.note)}"></label>`,old?'Lưu thay đổi':'Thêm vào bảng bóc',async fd=>{
      const q=BoqSource.docSo(fd.get('q')).v,price=fd.get('rate').trim(),rate=price?BoqSource.docSo(price).v:null;
      if(price&&!rate)throw Error('Kiểm tra đơn giá trực tiếp.');
      const row=Boq.manual(id,q,rate,fd.get('zone'),fd.get('note'));
      if(p!==current())throw Error('Công trình đã thay đổi. Mở lại đầu việc.');
      if(old&&old.d.q===q&&Boq.rowOrigin(old,p)==='imported')row.boqOrigin='json';
      const rows=old?p.rows.map(r=>r===old?{...row,id:r.id}:r):[...p.rows,row];
      await save({...p,rows},owner);
    });
  }
  function importBoq(){
    const input=document.createElement('input');input.type='file';input.accept='.json';
    input.onchange=async()=>{
      try{
        const file=input.files[0];if(!file)return;
        if(file.size>5000000)throw Error('Tệp BoQ quá lớn.');
        const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
        if(!Array.isArray(data.congtrinh)||!data.congtrinh.length||data.webapp!=='BoQ mẫu rà soát')throw Error('Chọn du-lieu-cong-trinh.json trong gói BoQ.');
        form('Nhập bản sao BoQ',`<label>Công trình<select name="pick">${data.congtrinh.map((x,i)=>opt(i,x.thongtin.ten+' · '+Object.keys(x.dong).length+' dòng')).join('')}</select></label>
        <p>Chỉ nhập dữ liệu rà soát và các dòng khối lượng vào một công trình mới. Không thay thế dự án đang mở.${db.local?'':' Công trình mới sẽ được chia sẻ với người dùng website.'}</p>`,'Tạo bản sao',async fd=>{
          const p=Boq.restore(data.congtrinh[Number(fd.get('pick'))]),id=uid();
          await save(p,id);choose(id);draw();
        });
      }catch(err){notify(err.message)}
    };
    input.click();
  }
  function editRow(row){
    if(row.boqId)return boqManual(row.boqId,row);
    const p=current(),id=pid;
    if(row.issueKey){
      const record=issueList(issueSource(p)).find(x=>x.row?.id===row.id);
      if(record)return resolveIssue(record.i);
    }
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
    if(!rows.length&&!skip?.length)return notify('Chưa đo được cấu kiện phù hợp. Kiểm tra cảnh và thuộc tính mô hình.');
    const p=current(),old=p.rows.filter(r=>r.ids||r.issueKey);
    const apply=async()=>{
      if(owner!==pid)throw Error('Công trình đã thay đổi.');
      floor=stage=expanded='';
      const next={...p,kv:kv||p.kv,rows:[...p.rows.filter(r=>!r.ids&&!r.issueKey),...rows],file,scene,skip,modelHash:null,previewId:null};
      if(next.kv.length>1){
        const used=new Set([...next.rows,...skip].map(item=>item.zone));
        next.kv=next.kv.filter(k=>!k.temporary||used.has(k.id));
      }
      const commit=await prepare?.(owner,next);
      if(next.modelHash&&next.modelHash===p.modelHash&&next.scene===p.scene){
        const keys=new Set(skip.map(issueKey));
        for(const r of old)if(r.issueKey&&keys.has(r.issueKey))next.rows.push(r);
      }
      if(owner!==pid)throw Error('Công trình đã thay đổi.');
      await save(next,owner);
      commit?.();
      issuePage=0;issueFilter='';
      location.hash='boc-khoi-luong';notify('Đã ghi '+rows.length+' dòng từ '+file+'.'+(skip.length?' Xem mục Đối tượng cần xử lý.':''));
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
    if(row.direct&&(row.issueKey||row.boqId))return `<div class="breakdown"><div class="dau"><h3>Đơn giá riêng của công trình</h3>
      <div class="hang">${action('edit',ban?'Xem lại và sửa':'Nhập giá',row.id,'ch')}${action('remove','Xóa dòng',row.id,'warn')}</div></div>
      <p>${esc(formula)} ${esc(row.dv)}${ban?' × '+cash(r.T)+' = '+cash(r.T*qty)+' trực tiếp · '+cash(x.total.truoc)+' trước VAT':' · Chưa có đơn giá, chưa cộng vào tổng.'}</p>
      <p class="mut sm">Giá riêng không có phân tích hao phí theo định mức GP–TA.</p></div>`;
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
  const issueStates={qty:'Thiếu khối lượng',check:'Cần kiểm tra',template:'Chưa chọn mẫu',price:'Thiếu giá',done:'Đã xử lý'};
  const issueActions={qty:'Nhập số đo',check:'Kiểm tra',template:'Chọn mẫu',price:'Nhập giá',done:'Xem lại'};
  const issueKey=(k,i)=>k.id!=null?'skp:'+k.id:'legacy:'+i;
  let issueFilter='',issuePage=0,issueProject,issueDraft,linkBusy=false,folded=false;
  const issueSource=p=>issueDraft?.p===p?issueDraft.next:p;
  const quantityText=(q,dv)=>q?Number(q.toFixed(4)).toLocaleString('vi-VN',{maximumFractionDigits:4})+' '+dv:'—';
  function issueList(p){
    const rows=new Map(p.rows.filter(r=>r.issueKey).map(r=>[r.issueKey,r]));
    return M.issues(p).map((k,i)=>{
      const key=issueKey(k,i),row=rows.get(key)||rows.get('legacy:'+i),price=row&&M.price(row,g);
      const status=row?(price.total?'done':row.pending?'check':'price'):
        !k.q?'qty':k.type==='ramp'?'check':k.type==='ngoi_mai'?'price':'template';
      return {k,i,key,row,status,price};
    });
  }
  function issuePanel(p){
    if(!p.skip?.length)return '';
    if(issueProject!==pid){issueFilter='';issuePage=0;issueProject=pid;folded=false}
    const source=issueSource(p),all=issueList(source),open=all.filter(x=>x.status!=='done');
    const linked=all.every(x=>x.k.id!=null);
    const skp=/\.skp$/i.test(p.file);
    const needFile=skp&&(!linked||all.some(x=>x.k.type==='lam_chan_nang'&&!x.k.q));
    const visible=all.filter(({k,row})=>!floor||(row?.zone||k.zone)===floor||(!row&&!k.zone));
    const count=s=>visible.filter(x=>s?x.status===s:x.status!=='done').length;
    const filters=['',...Object.keys(issueStates)].filter(s=>!s||count(s)||issueFilter===s);
    const list=visible.filter(x=>issueFilter?x.status===issueFilter:x.status!=='done');
    const limit=8,pages=Math.max(1,Math.ceil(list.length/limit));
    issuePage=Math.min(issuePage,pages-1);
    const tile=({k,i,row,status,price})=>{
      const zone=p.kv.find(z=>z.id===(row?.zone||k.zone))?.ten;
      const q=price?.qty??k.q,dv=row?.dv||k.dv;
      const info=row?row.direct?'Đơn giá riêng':row.code:k.detail;
      return `<div class="issueLine" role="row">
        <div role="cell"><strong>${esc(k.name)}</strong><small>${esc(zone||'Chưa rõ tầng')}${k.id!=null?' · ID '+esc(k.id):' · #'+(i+1)}</small></div>
        <div role="cell" class="issueNumber">${esc(quantityText(q,dv))}${info?'<small>'+esc(info)+'</small>':''}</div>
        <div role="cell"><span class="issueBadge ${status}">${issueStates[status]}</span></div>
        <div role="cell" class="issueAct">${k.id!=null&&skp?action('issue3d','Xem 3D',i):''}${action('issue',issueActions[status],i,'issueMain')}</div>
      </div>`;
    };
    return `<section id="issuePanel" aria-label="Đối tượng cần xử lý">
      <div class="dau"><div><h2>Đối tượng cần xử lý <span>${open.length}</span></h2>
        <p class="mut sm">${all.length-open.length}/${all.length} đã xử lý trong mô hình · Chỉ cộng vào tổng khi đã xác nhận và đủ giá.</p></div>
        <div class="hang">${needFile?'<button type="button" data-action="linkScene" '+(linkBusy?'disabled':'')+'>'+(linkBusy?'Đang đối chiếu…':'Ghép tệp SKP')+'</button>':''}
        <button type="button" data-action="collapseIssues" aria-expanded="${!folded}" aria-controls="issueBody">${folded?'Mở bảng':'Thu gọn'}</button></div></div>
      <div id="issueBody" ${folded?'hidden':''}>
      ${needFile?`<p class="linkHint">Ghép <b>${esc(p.file)}</b> để xem vị trí và bổ sung số đo. Giữ nguyên các dòng đã bóc.${db.local?'':' Cảnh 3D sẽ được lưu trên web dùng chung.'}</p>`:''}
      <div class="issueTabs" aria-label="Lọc trạng thái">${filters.map(s=>`<button type="button" data-action="issueFilter" data-row="${s}" aria-pressed="${s===issueFilter}">${issueStates[s]||'Cần xử lý'} <b>${count(s)}</b></button>`).join('')}</div>
      ${list.length?`<div class="issueTable" role="table" aria-label="Đối tượng theo trạng thái">
        <div class="issueLine issueHead" role="row"><span role="columnheader">Cấu kiện / Khu vực</span><span role="columnheader">Khối lượng</span><span role="columnheader">Trạng thái</span><span role="columnheader">Thao tác</span></div>
        ${list.slice(issuePage*limit,(issuePage+1)*limit).map(tile).join('')}</div>`:
        '<p class="issueNone">Không còn đối tượng trong bộ lọc này.</p>'}
      ${pages>1?`<div class="issuePager"><span>${issuePage*limit+1}–${Math.min(list.length,(issuePage+1)*limit)} / ${list.length} đối tượng</span>
        <button type="button" data-action="issuePrev" ${issuePage?'':'disabled'}>Trước</button><button type="button" data-action="issueNext" ${issuePage+1<pages?'':'disabled'}>Sau</button></div>`:''}
      </div>
    </section>`;
  }
  function refreshIssues(){
    const panel=$('#issuePanel');
    if(panel)panel.outerHTML=issuePanel(current());
  }
  async function linkScene(file){
    const p=current(),owner=pid;
    if(!window.linkSceneSKP||linkBusy)return;
    linkBusy=true;
    refreshIssues();
    try{
      const found=await window.linkSceneSKP(owner,p,file);
      if(!found||current()!==p||owner!==pid)return;
      const {next,commit}=found;
      next.rows=next.rows.map(row=>{
        if(!row.issueKey?.startsWith('legacy:'))return row;
        const i=Number(row.issueKey.slice(7)),k=next.skip[i];
        return k?{...row,issueKey:issueKey(k,i),ids:[k.id]}:row;
      });
      if(file){
        await save(next,owner);
        commit();
        notify('Đã ghép cảnh 3D. Giữ nguyên '+p.rows.length+' dòng hiện có.');
      }else issueDraft={p,next};
    }catch(e){if(file)notify(e.message||'Không ghép được tệp SKP.')}
    finally{linkBusy=false;refreshIssues()}
  }
  function pickScene(){
    const file=document.createElement('input'),owner=current();
    file.type='file';file.accept='.skp';
    file.onchange=()=>{if(file.files[0]&&current()===owner)linkScene(file.files[0])};
    file.click();
  }
  function resolveIssue(index,iso=false){
    const original=current(),p=issueSource(original),owner=pid;
    const record=issueList(p)[index];if(!record)return;
    const {k,key,row}=record;
    const units=[...new Set([row?.dv,k.dv,'m³','m²','m','viên','cái','kg','bộ',...[...g.KQ.values()].map(o=>o.c.dv)].filter(Boolean))];
    const qty=row?.d.q??k.q;
    const viewRow=k.id!=null&&/\.skp$/i.test(p.file)?{ids:[k.id],zone:k.zone,name:k.name,iso}:null;
    const defaultPhase=['ramp','stair'].includes(k.type)?'Phần thô':'Hoàn thiện cơ bản';
    const money=x=>x?String(+x.toFixed(6)).replace('.',','):'';
    const direct='@direct';
    form('Đối chiếu cấu kiện',`<div class="issueTitle"><strong>${esc(k.name)}</strong><p class="mut sm">${esc([k.detail,k.q?'Gợi ý '+quantityText(k.q,k.dv):'Chưa có số đo'].filter(Boolean).join(' · '))}</p></div>
      <p class="sm">${esc(k.note)}</p>
      <div class="dims"><label>Khu vực<select name="zone">${zones(p,row?.zone||k.zone)}</select></label>${phase(null,row?.phase||defaultPhase)}</div>
      <div class="dims"><label>Khối lượng<input required name="q" inputmode="decimal" placeholder="Nhập số đo" value="${money(qty)}"></label>
      <label>Đơn vị<select name="dv">${units.map(u=>opt(u,u,row?.dv||k.dv)).join('')}</select></label></div>
      <label>Cách tính giá<select name="code" required></select></label>
      <label id="issueRate"><span></span><input name="rate" inputmode="decimal" placeholder="Để trống nếu chưa có giá" value="${money(row?.unitCost)}"></label>
      <p class="mut sm" id="issuePreview" aria-live="polite"></p>
      <label class="issueConfirm"><span><input type="checkbox" required name="accept"> Tôi đã kiểm tra khối lượng, đơn vị và phạm vi tính giá.</span></label>`,
      row?'Lưu thay đổi':'Ghi vào bảng bóc',async fd=>{
        if(owner!==pid||current()!==original)throw Error('Dữ liệu đã thay đổi. Hãy mở lại dòng này.');
        const next=makeRow(fd);
        if(!fd.has('accept'))throw Error('Hãy xác nhận các thông số.');
        if(next.ids&&p.rows.some(r=>r.id!==next.id&&r.ids?.some(id=>String(id)===k.id)))throw Error('Đối tượng đã có trong bảng bóc.');
        const rows=row?p.rows.map(r=>r.id===row.id?next:r):[...p.rows,next];
        const priced=M.price(next,g);
        issueFilter='';expanded='';stage='';
        if(floor)floor=next.zone;
        await save({...p,rows},owner);
        notify(priced.total?'Đã tính vào bảng bóc.':'Đã lưu khối lượng. Chưa cộng tiền vì còn thiếu giá.');
      },viewRow);
    const f=dialog.querySelector('form'),el=f.elements,code=el.namedItem('code'),unit=el.namedItem('dv');
    const rate=el.namedItem('rate'),input=el.namedItem('q');
    const id=row?.id||uid();
    function makeRow(fd){
      const selected=fd.get('code'),isDirect=selected===direct,dv=fd.get('dv');
      const q=number(fd,'q');
      if(['viên','cái','bộ'].includes(dv)&&!Number.isSafeInteger(q))throw Error('Số lượng phải là số nguyên.');
      const unitCost=isDirect&&fd.get('rate')?.trim()?Number(fd.get('rate').trim().replace(',','.')):null;
      if(unitCost!=null&&(!Number.isFinite(unitCost)||unitCost<=0||!Number.isFinite(unitCost*q)))throw Error('Đơn giá phải là số dương.');
      if(!isDirect&&g.KQ.get(selected)?.c.dv!==dv)throw Error('Chọn mẫu cùng đơn vị đo.');
      return {id,issueKey:key,...(k.id!=null?{ids:[k.id]}:{}),zone:fd.get('zone'),name:k.name,phase:fd.get('phase'),
        kind:'manual',d:{q},dv,direct:isDirect,unitCost,code:isDirect?'GIÁ RIÊNG':selected,edited:true,
        note:'Đã xác nhận khối lượng. '+(isDirect?'Đơn giá trực tiếp riêng của công trình.':'Theo mẫu GP–TA.')};
    }
    function preview(){
      const own=code.value===direct;
      $('#issueRate').hidden=!own;rate.disabled=!own;
      try{
        const x=M.price(makeRow(new FormData(f)),g);
        $('#issuePreview').textContent=x.total?cash(x.total.truoc)+' trước VAT · Đã tính các khoản cộng theo cấu hình.':
          (own?'Chưa có giá. Có thể lưu khối lượng trước và nhập giá sau.':x.reason);
      }catch(err){$('#issuePreview').textContent=err.message}
    }
    function list(reset){
      const dv=unit.value;
      const rank=o=>/lam/i.test(o.ten)&&k.type==='lam_chan_nang'||/cầu thang/i.test(o.ten)&&k.type==='stair'||/lợp mái/i.test(o.ten)&&k.type==='roof';
      const options=[...g.KQ.values()].filter(o=>o.c.dv===dv).sort((a,b)=>Number(rank(b))-Number(rank(a)));
      const chosen=reset||!row||row.direct?direct:row.code;
      code.innerHTML=opt(direct,'Nhập giá riêng cho công trình',chosen)+options.map(o=>opt(o.c.id,title(o)+' · '+o.c.id,chosen)).join('');
      if(reset){input.value=dv===k.dv?money(k.q):'';rate.value=''}
      $('#issueRate span').textContent='Đơn giá trực tiếp (đ/'+dv+')';
      preview();
    }
    unit.onchange=()=>list(true);code.onchange=preview;f.oninput=preview;list(false);
  }
  let returnRow='';
  function backToModel(id){
    const row=current()?.rows.find(r=>r.id===id);
    if(!row)return;
    if(!bill(current()).list.some(x=>x.row.id===id))floor=stage='';
    returnRow=expanded=id;
    location.hash='boc-khoi-luong';
  }
  function renderBill(p,audit){
    const {all,list,sum,missing}=bill(p);
    const subtotal=rows=>rows.some(x=>x.total)?cash(rows.reduce((s,x)=>s+(x.total?.truoc||0),0)):'—';
    const item=x=>{
      const {row,qty,ban,total,o,reason}=x,show=row.id===expanded;
      const review=row.pending&&canReview(p,row);
      const line=`<button type="button" class="billLine" id="r${esc(row.id)}" data-action="expand" data-row="${esc(row.id)}" aria-expanded="${show}"><span><strong>${esc(row.name||o&&title(o)||row.code)}</strong><small>${esc(row.code)} · ${row.boqId&&audit?Boq.originNames[Boq.rowOrigin(row,p)]:row.ids?row.ids.length+' đối tượng':'Thủ công'}${row.edited?' · Đã sửa':''}${audit?' · BoQ '+([...(audit.mapped.get(row.id)||[])].join(', ')||(audit.outside.some(s=>s.row===row)?'ngoài mẫu':'chưa ghép')):''}${row.note?.includes('Ước tính tầng')?' · Tầng theo cao độ':row.note?.includes('Thiếu nhãn tầng')?' · Tầng dự phòng':''}</small></span><span>${M.fmt(qty)} ${esc(row.dv)}</span><span>${ban?cash(ban.truoc):'<small class="warn">'+esc(reason)+'</small>'}</span><b>${review?'':total?cash(total.truoc):'—'}</b><span>${show?'−':'+'}</span></button>`;
      return (review?`<div class="pendingEntry">${line}${action('edit','Xem vị trí',row.id,'locateRow')}</div>`:line)+(show?(audit?BoqUI.inline(audit,row):'')+details(x):'');
    };
    const has=list.some(x=>x.total);
    view.innerHTML=`<div class="dau"><div><h1>KL Model</h1><p class="mut">${esc(p.ten)}${p.file?' · '+esc(p.file):''} · ${list.length} dòng</p></div><div class="hang"><a class="nut" href="#mo-hinh">Nhập mô hình</a><a class="nut" href="#cau-kien">Thêm từ Cấu kiện</a><a class="nut" href="#tong-quan">Xem cách ra giá</a></div></div>
      ${audit?.flow?BoqUI.banner(audit):''}
      <div class="hang floorFilter"><label for="billFloor">Tầng / khu vực</label><select id="billFloor"><option value="">Tất cả các tầng</option>${zones(p,floor)}</select><span class="mut sm">Giá nguồn để đối chiếu · Báo giá chỉ lấy từ KLCT</span></div>
      <div class="hang filters">${['',...stages].map(k=>action('stage',(k||(floor?'Mọi giai đoạn':'Cả công trình'))+'<b>'+subtotal(k?all.filter(x=>(x.row.phase||group(x.o))===k):all)+'</b>',k,k===stage?'ch':'')).join('')}</div>
      <div class="summary">${[['Trực tiếp',sum.T],['Giá vốn',sum.von],['Trước VAT',sum.truoc],['Sau VAT '+g.S.pg.vat+'%',sum.sau]].map(([t,x])=>`<div><span>${esc(t)}</span><strong>${has?cash(x):'—'}</strong></div>`).join('')}</div>
      <div><p class="${missing?'warn':'mut'}">${missing?`Tạm tính ${list.length-missing}/${list.length} dòng. Còn ${missing} dòng thiếu giá hoặc chờ kiểm tra. `:''}</p>
      ${has?`<p>Lợi nhuận ${cash(sum.ln)} · Biên lợi nhuận ${g.so(sum.ln/sum.truoc*100)}%</p>`:''}<p class="mut sm">Giá tham chiếu của nguồn trước VAT theo GP–TA, có thể gồm giá tham khảo. Bấm vào dòng để xem công thức, thay mẫu hoặc bổ sung giá.</p></div>
      ${issuePanel(p)}
      ${p.kv.map(k=>{
        const rows=list.filter(x=>x.row.zone===k.id);if(!rows.length)return '';
        return `<div class="zone"><div class="dau"><h2>${esc(k.ten)}</h2><span>${rows.length} dòng · ${subtotal(rows)}</span></div><div class="billLine headings"><span>Cấu kiện</span><span>Khối lượng</span><span>Đơn giá</span><span>Thành tiền</span><span></span></div>${rows.map(item).join('')}</div>`;
      }).join('')}
      ${list.length?'':'<p>Chưa có dòng nào trong phần này. Nhập mô hình hoặc mở một mẫu GP–TA rồi chọn <b>Thêm vào công trình</b>.</p>'}`;
    if(returnRow){
      const target=document.getElementById('r'+returnRow);
      returnRow='';
      requestAnimationFrame(()=>{
        if(!target?.isConnected)return;
        target.scrollIntoView({block:'center'});target.focus({preventScroll:true});
      });
    }
    $('#billFloor').onchange=e=>{floor=e.target.value;expanded='';draw()};
    if(p.skip?.length&&typeof p.skip[0]==='string'&&issueDraft?.p!==p&&window.linkSceneSKP&&
        (db.local||p.previewId)&&/\.skp$/i.test(p.file))linkScene();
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
    $('#skp').hidden=!show;view.hidden=mode!=='klct'&&mode!=='soat-sot'&&mode!=='bao-gia'&&mode!=='boc-khoi-luong'&&(mode!=='mo-hinh'||show);
    window.Quote?.close();
    const audit=p&&window.Boq&&window.BoqSource&&window.BoqUI?Boq.analyze(p,g):null;
    if(audit&&window.KLCT)audit.flow=KLCT.build(audit,g);
    if(p&&['soat-sot','klct','bao-gia'].includes(mode)&&!audit?.flow){
      const fallback=location.origin==='http://127.0.0.1:8768';
      view.innerHTML='<p>Chưa tải được dữ liệu BoQ.</p>'+(fallback?
        '<p>Mở start.cmd để chạy phiên bản mới, sau đó chọn liên kết bên dưới.</p><a class="nut" id="boqLocal">Mở BoQ và KLCT trên máy này</a>':'<p>Hãy tải lại trang.</p>');
      if(fallback)$('#boqLocal').href='http://127.0.0.1:8771/?project='+encodeURIComponent(pid)+'#'+mode;
      return;
    }
    if(mode==='soat-sot'||mode==='klct'){
      if(!p){
        view.innerHTML='<h1>BoQ mẫu</h1><p>Tạo công trình hoặc chọn bản sao lưu BoQ.</p>'+action('new','Tạo công trình','','ch')+' <button id="restoreBoq">Nhập JSON BoQ</button>';
        $('#restoreBoq').onclick=importBoq;
      }else if(!audit)view.innerHTML='<p>Chưa tải được mẫu BoQ. Khởi động lại máy chủ cục bộ và tải lại trang.</p>';
      else{
        const owner=pid;
        const open=mode==='klct'?KLCT.open:BoqUI.open;
        open(view,audit,{id:owner,g,form,back:backToModel,unlinked:issueList(p).filter(x=>!x.row).length,edit:editRow,manual:boqManual,importBackup:importBoq,save:async next=>{
          if(owner!==pid||current()!==p)throw Error('Công trình đã thay đổi. Mở lại rà soát.');
          await save(next,owner);
        }});
      }
      return;
    }
    if(mode==='bao-gia'){
      if(!window.Quote){view.innerHTML='<h1>Báo giá</h1><p>Chưa tải được mẫu báo giá. Hãy tải lại trang hoặc khởi động lại ứng dụng cục bộ.</p>';return}
      if(!p)view.innerHTML=`<h1>Báo giá</h1><p>Tạo công trình và nhập khối lượng để lập báo giá.</p><div>${action('new','Tạo công trình','','ch')}</div>`;
      else{
        const owner=pid;
        Quote.open(view,owner,p,g,group,issueList(p).filter(x=>!x.row).length,async quote=>{
          if(pid!==owner||current()!==p)throw Error('Công trình đã thay đổi. Mở lại báo giá.');
          await save({...p,quote},owner);
        },audit);
      }
      return;
    }
    if(show)model(p);
    if(view.hidden)return;
    if(!p)view.innerHTML=`<h1>${mode==='mo-hinh'?'Mô hình 3D':'KL Model'}</h1><p>Tạo công trình để nhập mô hình SketchUp hoặc thêm cấu kiện từ GP–TA.</p><div>${action('new','Tạo công trình','','ch')}</div>`;
    else renderBill(p,audit);
  }
  function render(m,data){
    if(m==='boc-khoi-luong'&&mode!==m&&current()&&window.BoqUI)BoqUI.start(null);
    g=data;mode=m;draw();
  }
  window.themGP=add;
  $('#newProject').onclick=()=>projectForm();
  $('#projectInfo').onclick=()=>projectForm(true);
  sel.onchange=()=>choose(sel.value);
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');if(!el)return;
    const {action:a,row:id}=el.dataset,p=current(),row=p?.rows.find(r=>r.id===id),owner=pid;
    if(a==='startBoq'&&p&&window.BoqUI){
      BoqUI.start(pid,id);
      if(mode==='soat-sot'){e.preventDefault();draw();scrollTo(0,0)}
    }
    if(a==='boq')BoqUI.jump(id,pid,el.closest('[data-origin]')?.dataset.origin);
    if(a==='add')add(id);
    if(a==='new')projectForm();
    if(a==='cancel')dialog.close();
    if(a==='issue'||a==='issue3d')resolveIssue(Number(id),a==='issue3d');
    if(a==='linkScene')pickScene();
    if(a==='collapseIssues'){folded=!folded;refreshIssues();$('#issuePanel [data-action=collapseIssues]')?.focus({preventScroll:true})}
    if(a==='issueFilter'){issueFilter=id;issuePage=0;refreshIssues()}
    if(a==='issueNext'||a==='issuePrev'){
      issuePage+=a==='issueNext'?1:-1;refreshIssues();
      $('#issuePanel')?.scrollIntoView({block:'start'});
    }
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
        if(!cost||r.direct)continue;
        for(const {d,r:t} of cost.ct)if(!d.bo)tasks.addRow([i,r.code,d.o,g.task(d),qty*t.q,g.unit(d),t.thieu.length||t.loi?null:qty*t.T,t.loi||t.thieu.join(', '),zone]);
        for(const h of g.L.gomNguonLuc(cost)){const n=g.S.NL[h.id];hp.addRow([i,r.code,h.id,n?.ten,qty*h.q,n?.dv,h.g,h.g==null?null:h.tien*qty,n?.tt,zone])}
      }
      const valid=missing!==list.length;
      main.addRow([p.ten,scope,missing?'Tạm tính':'Tổng',null,null,null,null,valid?sum.T:null,null,valid?sum.truoc:null,valid?sum.sau:null,missing+' dòng chưa tính tiền. Giá GP–TA có thể gồm giá tham khảo.']).font={bold:true};
      for(const [w,cols] of [[main,[8,9,10,11]],[tasks,[7]],[hp,[7,8]]])for(const i of cols)w.getColumn(i).numFmt='#,##0';
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));a.download=p.ten+' - '+scope+' - KL Model GP-TA.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch(err){notify('Lỗi xuất bảng. '+err.message)}
  };
  window.addEventListener('DOMContentLoaded',draw);
  return {connect,render};
})();
