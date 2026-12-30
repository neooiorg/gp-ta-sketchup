// KLCT is a projection, never another copy of the SketchUp rows.
window.KLCT=(()=>{
  const S=BoqSource;
  const fmt=v=>Number.isFinite(v)?v.toLocaleString('vi-VN',{maximumFractionDigits:5}):'—';
  const money=v=>Number.isFinite(v)?fmt(Math.round(v))+' đ':'—';
  const states={take:'Ghi nhận',skip:'Bỏ qua',pending:'Chưa xử lý'};
  const stages=['Chung','Phần cọc','Phần thô','Hoàn thiện cơ bản'];
  const positive=v=>Number.isFinite(v)&&v>0;
  function build(a,g){
    const all=S.DONG.map(d=>{
      const r=a.records[d.id],qty=r.kl,rate=r.dg;
      const conflict=!S.canBoc(d,a.ct);
      const error=conflict?'Ngoài phạm vi':!positive(qty)?'Thiếu khối lượng':!positive(rate)?'Thiếu giá':'';
      const unit=error?null:g.L.ban(rate,g.S.pg).truoc;
      const raw=error?null:g.L.ban(qty*rate,g.S.pg).truoc;
      const phase=stages[S.GIAIDOAN.indexOf(d.gd)]||d.gd;
      const parts=r.fixed?[{q:qty,formula:r.memo||'Khối lượng nhập tại BoQ'}]:
        r.src.filter(s=>s.kl>0).map(s=>({q:s.kl,formula:[s.zone,s.name,s.ma==='*'?s.row.note:s.ma].filter(Boolean).join(' · ')}));
      return {id:d.id,d,r,phase,choice:r.choice,qty,rate,unit,raw,error,parts,source:r.original};
    });
    const saved=a.b.extra??a.p.quote?.extra;
    const extras=(Array.isArray(saved)?saved:[]).map((x,i)=>{
      const qty=Number(String(x?.q??'').replace(',','.')),unit=Number(x?.rate);
      const d={id:'PS'+(i+1),ten:String(x?.name||''),dvt:String(x?.unit||''),nhom:'PS'};
      const error=!d.ten.trim()||!d.dvt.trim()?'Thiếu thông tin':!positive(qty)?'Thiếu khối lượng':!positive(unit)?'Thiếu giá':'';
      const choice=['take','skip'].includes(x?.choice)?x.choice:'pending';
      return {id:d.id,d,index:i,choice,qty,unit,error,raw:error?null:unit*qty,phase:'Phát sinh',parts:[{q:qty,formula:d.ten}]};
    });
    all.push(...extras);
    const taken=all.filter(l=>l.choice==='take'),skipped=all.filter(l=>l.choice==='skip');
    const pending=all.length-taken.length-skipped.length;
    for(const l of taken){
      if(!l.error&&(!Number.isSafeInteger(Math.round(l.raw))||l.raw<.5)){l.error='Kiểm tra đơn giá';l.raw=null}
    }
    // Round once and distribute fractional đồng to keep the screen, Excel and PDF in sync.
    function totals(scope=''){
      const rows=taken.filter(l=>!scope||l.phase===scope).map(l=>({...l}));
      const valid=rows.filter(l=>!l.error);
      const net=Math.round(valid.reduce((sum,l)=>sum+l.raw,0));
      const delta=net-valid.reduce((sum,l)=>sum+Math.floor(l.raw),0);
      [...valid].sort((x,y)=>y.raw%1-x.raw%1).forEach((l,i)=>l.amount=Math.floor(l.raw)+(i<delta?1:0));
      return {rows,net,valid,missing:rows.filter(l=>l.error)};
    }
    return {all,taken,skipped,pending,extras,totals,...totals()};
  }
  function decide(a,ids,choice){
    if(!Object.hasOwn(states,choice))throw Error('Trạng thái không hợp lệ.');
    const choices={...a.b.choices};
    for(const id of ids){
      const d=Boq.byId.get(id);
      if(!d)throw Error('Mã BoQ không hợp lệ.');
      if(choice==='take'&&!S.canBoc(d,a.ct))throw Error('Mở Phạm vi và kiểm tra '+id+' trước khi ghi nhận.');
      choices[id]=choice;
    }
    return {...a.p,boq:{...a.b,choices}};
  }
  function input(v){
    if(!v.trim())return null;
    const n=S.docSo(v).v;
    if(!positive(n))throw Error('Nhập số dương, dùng dấu phẩy cho phần thập phân hoặc để trống.');
    return n;
  }
  function edit(a,api,id){
    const {g,form,save}=api,esc=g.esc,d=Boq.byId.get(id),r=a.records[id];
    const val=n=>String(n??'').replace('.',',');
    form(id+' · '+d.ten,`<p>KL nguồn · ${fmt(r.original)} ${esc(d.dvt)}. Giá trực tiếp từ nguồn · ${money(r.originalRate)}/${esc(d.dvt)}.</p>
      <label>Khối lượng chốt (${esc(d.dvt)})<input name="qty" value="${val(r.fixed)}" placeholder="${esc(r.original?'Tự động · '+fmt(r.original):'Nhập khối lượng')}"></label>
      <p class="sm mut">Nhập tổng mới để thay cho khối lượng nguồn, ví dụ ${esc(val(r.original)||'10')} + 2. Để trống để tự cập nhật theo nguồn. Dùng dấu phẩy cho số thập phân.</p>
      <label>Đơn giá trực tiếp (đ/${esc(d.dvt)})<input name="rate" value="${val(r.rate)}" placeholder="${r.originalRate?'Tự động · '+money(r.originalRate):'Chưa có giá'}"></label>
      <p class="sm mut">Giá nhập áp dụng riêng cho đầu việc này. Phần quản lý, dự phòng và lợi nhuận tính theo Quy tắc giá.</p>
      <label>Diễn giải<input name="memo" maxlength="240" value="${esc(r.memo)}"></label>`,'Ghi nhận vào KLCT',async fd=>{
        const qty=input(fd.get('qty')),rate=input(fd.get('rate')),memo=fd.get('memo').trim();
        const next=decide(a,[id],'take');
        next.boq.adjust={...a.b.adjust,[id]:{qty,rate,memo}};
        await save(next);
      });
  }
  function extra(a,api,i=-1){
    const l=a.flow.extras[i],esc=api.g.esc;
    const values=()=>a.flow.extras.map(x=>({name:x.d.ten,unit:x.d.dvt,q:x.qty,rate:x.unit,choice:x.choice}));
    api.form(l?'Sửa phát sinh':'Thêm phát sinh',`<label>Công việc<input name="name" maxlength="140" value="${esc(l?.d.ten)}" required></label>
      <div class="dims"><label>Đơn vị<input name="unit" required value="${esc(l?.d.dvt||'gói')}"></label><label>Khối lượng<input name="q" required value="${String(l?.qty||1).replace('.',',')}"></label></div>
      <label>Đơn giá bán trước VAT (đ)<input name="rate" value="${String(l?.unit||'').replace('.',',')}"></label>
      <label>Quyết định<select name="choice">${Object.entries(states).map(([k,v])=>`<option value="${k}" ${k===(l?.choice||'pending')?'selected':''}>${v}</option>`).join('')}${l?'<option value="remove">Xóa phát sinh</option>':''}</select></label>`,'Lưu phát sinh',fd=>{
        const list=values(),choice=fd.get('choice');
        if(choice==='remove'&&l)list.splice(i,1);
        else{
          const name=fd.get('name').trim(),unit=fd.get('unit').trim(),q=input(fd.get('q')),rate=input(fd.get('rate'));
          if(!name||!unit||!q)throw Error('Kiểm tra tên, đơn vị và khối lượng.');
          list[l?i:list.length]={name,unit,q,rate,choice};
        }
        return api.save({...a.p,boq:{...a.b,extra:list}});
      });
  }
  async function exportSheet(a,g){
    if(!window.ExcelJS)await g.loadExcel();
    const wb=new ExcelJS.Workbook(),w=wb.addWorksheet('KLCT',{views:[{state:'frozen',ySplit:1}]});
    const head=['Mã','Đầu việc ghi nhận','Giai đoạn','ĐVT','KL nguồn','Điều chỉnh','KLCT','Đơn giá trực tiếp','Đơn giá bán','Trước VAT','Kiểm tra','Diễn giải','Nguồn khối lượng'];
    w.addRow(head).font={bold:true};
    for(const l of a.flow.rows)w.addRow([l.id,l.d.ten,l.phase,l.d.dvt,l.source,l.r?.fixed?l.qty-(l.source||0):null,l.qty,l.rate,l.unit,l.amount,l.error||'Đủ',l.r?.memo,l.r?Boq.originNames[l.r.origin]:'Phát sinh']);
    w.addRow(['','Tổng trước VAT','','','','','','','',a.flow.net]).font={bold:true};
    [11,44,24,10,16,16,16,20,20,23,22,40,22].forEach((width,i)=>w.getColumn(i+1).width=width);
    for(const k of [8,9,10])w.getColumn(k).numFmt='#,##0';
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));
    link.download=a.p.ten+' - KLCT.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function open(view,a,api){
    const f=a.flow,esc=api.g.esc;
    view.innerHTML=`<div class="dau"><div><h1>Khối lượng công trình</h1><p class="mut">${esc(a.p.ten)} · Chỉ gồm đầu việc đã ghi nhận</p></div>
      <div class="hang"><a class="nut" href="#soat-sot">BoQ mẫu</a><button id="klExport" ${!f.rows.length?'disabled':''}>Xuất Excel KLCT</button><a class="nut primary" href="#bao-gia">Báo giá →</a></div></div>
      <div class="summary">${[['Ghi nhận',f.rows.length],['Đã tính tiền',f.valid.length],['Cần bổ sung',f.missing.length],['Trước VAT',money(f.net)]].map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>
      <p class="mut sm">${f.pending} chưa xử lý · ${f.skipped.length} bỏ qua · ${a.open.length} công tác chưa ghép. ${f.missing.length?'Các dòng cảnh báo chưa được cộng tiền. ':''}Chọn đầu việc để sửa khối lượng hoặc đơn giá. KL Model giữ nguyên.</p>
      <div class="klRows">${f.rows.length?`<div class="klRow klHead"><span>Đầu việc</span><span>KL nguồn</span><span>Điều chỉnh</span><span>KLCT</span><span>Đơn giá bán</span><span>Trước VAT</span></div>`:`<div class="to"><h2>Chưa ghi nhận đầu việc</h2><p>Mở <a href="#soat-sot">BoQ mẫu</a> để ghi nhận từng mục hoặc cả nhóm. Dòng chưa đủ khối lượng hoặc đơn giá sẽ hiện ở đây để bổ sung.</p></div>`}
      ${f.rows.map(l=>`<button class="klRow" data-kl="${l.id}"><span><b>${l.id} · ${esc(l.d.ten)}</b><small>${esc(l.phase)} · ${esc(l.d.dvt)}${l.r?.rate?' · Giá riêng':''}${l.r?' · '+Boq.originNames[l.r.origin]:''}</small></span><span data-title="Nguồn">${fmt(l.source)}</span><span data-title="Điều chỉnh">${l.r?.fixed?fmt(l.qty-(l.source||0)):'—'}</span><b data-title="KLCT">${fmt(l.qty)}</b><span data-title="Giá bán">${money(l.unit)}</span><b data-title="Trước VAT" class="${l.error?'warn':''}">${l.error||money(l.amount)}</b></button>`).join('')}</div>`;
    view.querySelector('.klRows').onclick=e=>{
      const id=e.target.closest('[data-kl]')?.dataset.kl;
      if(!id)return;
      const line=f.rows.find(l=>l.id===id);
      if(line.index!=null)extra(a,api,line.index);
      else if(line.error==='Ngoài phạm vi')BoqUI.jump(id,api.id);
      else edit(a,api,id);
    };
    view.querySelector('#klExport').onclick=()=>exportSheet(a,api.g).catch(err=>api.g.nhac(err.message));
  }
  return {build,decide,edit,extra,open,states};
})();
