window.BoqUI=(()=>{
  const S=BoqSource,fmt=n=>Number.isFinite(n)?n.toLocaleString('vi-VN',{maximumFractionDigits:4}):'—';
  const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  const opt=(v,t,s)=>`<option value="${esc(v)}" ${s===v?'selected':''}>${esc(t)}</option>`;
  const btn=(k,t,v='',cl='')=>`<button type="button" class="${cl}" data-bq="${k}" data-v="${esc(v)}">${esc(t)}</button>`;
  const pill=(t,bad)=>`<span class="bqPill ${bad?'hot':t==='Đủ'||t==='Hợp lý'?'ok':''}">${esc(t)}</span>`;
  const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d');
  const cash=n=>Number.isFinite(n)?fmt(Math.round(n))+' đ':'—';
  const clean=(tab='items')=>({tab,filter:'',q:'',group:'',source:'',expanded:'',row:'',filters:false});
  const originTag=k=>`<span class="bqOrigin" data-origin-kind="${k}">${Boq.originNames[k]}</span>`;
  const labels={measured:'Đã có',estimated:'Tạm tính',empty:'Chưa có',skip:'Bỏ qua',excluded:'Ngoài phạm vi'};
  function quantityState(d,r,ct){
    if(r.choice==='skip')return 'skip';
    if(!S.canBoc(d,ct))return 'excluded';
    if(!(r.kl>0))return 'empty';
    return r.estimated&&!r.confirmed&&!r.fixed?'estimated':'measured';
  }
  let state=clean(),owner;
  const desktop=matchMedia('(min-width:851px)');
  desktop.addEventListener('change',()=>{
    for(const el of document.querySelectorAll('.bqFiles,.bqFilters')){
      el.open=desktop.matches||el.classList.contains('bqFilters')&&!!(state.q||state.filter||state.group||state.source);
    }
  });
  function banner(a,review=false){
    const {flow:f,matched:n}=a,unmapped=a.open.length;
    const done=S.DONG.filter(d=>a.records[d.id].choice!=='pending').length;
    const link=(tab,text,cl='')=>`<a class="${cl}" href="#soat-sot" data-action="startBoq" data-row="${tab}">${text}</a>`;
    const action=review?(f.taken.length?'<a class="nut primary" href="#klct">Xem KLCT →</a>':''):
      link('items','Rà soát BoQ →','nut primary bqStrip');
    return `<div class="bqPath ${review?'bqReview':''}" aria-label="Tiến độ cả công trình">
      <a href="#boc-khoi-luong" ${review?'':'aria-current="step"'}><i>1</i><span><b>KL Model</b><small>${a.p.rows.length} dòng nguồn</small></span></a>
      <a href="#soat-sot" data-action="startBoq" data-row="items" ${review?'aria-current="step"':''}><i>2</i><span><b>BoQ mẫu</b><small>${done}/${S.DONG.length} đã xử lý</small></span></a>
      <a href="#klct"><i>3</i><span><b>KLCT</b><small>${f.taken.length} đã ghi nhận</small></span></a>
      ${action}
      <div class="bqExplain">${review?
        '<span><b>Ghi nhận</b> đưa tổng khối lượng của đầu việc vào KLCT. <b>Bỏ qua</b> giữ nguyên số đo gốc.</span>':
        `<span>Cả công trình có <b>${n} đầu việc đã ghép</b> từ KL Model. Các dòng cùng mã được cộng theo từng đầu việc.</span>`}
        ${review?(f.missing.length?btn('filter',f.missing.length+' mục cần bổ sung','missing'):''):unmapped?link('links',unmapped+' công tác chờ ghép →'):''}
      </div></div>`;
  }
  function open(view,a,api){
    const {p,b,ct,records,t,open:pending,parts}=a;
    if(owner!==api.id){owner=api.id;state=clean()}
    const $=q=>view.querySelector(q),u=state;
    const flow=a.flow;
    let visible=[];
    const tabs=[['items','Bảng BoQ',S.DONG.length],['links','Chờ ghép',pending.length]];
    const more=[['extra','Phát sinh',flow.extras.length],['checks','Soát chéo',t.scTon],['scope','Phạm vi',t.kbTrong],['docs','Hồ sơ',t.hsThieu],['sum','Tổng hợp',null]];
    const needs=v=>S.CAN_XU_LY.includes(v.status);
    const sources=Object.entries(Boq.originNames).map(([id,label])=>({
      id,label,count:S.DONG.filter(d=>records[d.id].origin===id).length
    })).filter(s=>s.count||s.id===u.source);
    const states=new Map(S.DONG.map(d=>[d.id,quantityState(d,records[d.id],ct)]));
    const lines=new Map(flow.all.map(line=>[line.id,line]));
    // Keep all jobs within each trade together, even when only some have measurements.
    const activeGroups=new Set(S.DONG.filter(d=>records[d.id].kl>0).map(d=>d.nhom));
    const groups=[...S.NHOM].sort((x,y)=>Number(activeGroups.has(y.ma))-Number(activeGroups.has(x.ma)));
    const origin=p.rows.find(row=>row.id===u.row);
    const focus=origin&&records[u.target];
    const amount=focus?.src.filter(s=>s.row===origin).reduce((q,s)=>q+s.kl,0);
    const unit=Boq.byId.get(u.target)?.dvt;
    const summary=`<div class="dau bqHead"><div><h1>Rà soát BoQ</h1><p class="mut">${esc(p.ten)} · Mã và tên đầu việc theo mẫu BoQ</p></div>
      <details class="bqFiles" ${desktop.matches?'open':''}><summary>Nhập / Xuất</summary><div class="hang">${btn('import','Nhập JSON BoQ')}${btn('excel','Xuất Excel BoQ')}</div></details></div>
      ${banner(a,true)}
      <div class="bqTabs">${tabs.map(([k,name,n])=>btn('tab',name+' ('+n+')',k,k===u.tab?'ch':'')).join('')}
        <select aria-label="Phát sinh và kiểm tra"><option value="" disabled ${tabs.some(([k])=>k===u.tab)?'selected':''}>Phát sinh &amp; kiểm tra</option>${more.map(([k,t,n])=>opt(k,t+(n==null?'':' ('+n+')'),u.tab)).join('')}</select></div>
      ${u.target&&!origin?btn('tab','← Xem tất cả đầu việc',u.tab):''}
      ${origin?`<div class="bqContext"><span>${esc(p.kv.find(z=>z.id===origin.zone)?.ten)} · <b>${esc(origin.name||origin.code)}</b>${focus?`<small>${amount?'Dòng này góp '+fmt(amount)+' '+esc(unit):'Dòng này chỉ góp chi phí'} · Tổng nguồn ${esc(u.target)} của cả công trình <b>${fmt(focus.original)} ${esc(unit)}</b></small>`:''}</span>${btn('back','← Về dòng KL Model',origin.id)}${btn('tab','Xem tất cả',u.tab)}</div>`:''}
      ${a.conflicts.length?'<div class="hang warn">Phạm vi mâu thuẫn với khối lượng đã có. '+btn('filter','Kiểm tra '+a.conflicts.length+' đầu việc','KIỂM LẠI')+'</div>':''}
      ${!ct.kiemgia?'<div class="hang">Bản nhập đang tắt kiểm tra đơn giá. '+btn('price','Bật kiểm tra giá')+'</div>':''}
      <section class="bqPane"></section>`;
    view.innerHTML=summary;
    const pane=$('.bqPane');
    $('.bqTabs select').onchange=e=>{state=clean(e.target.value);open(view,a,api)};
    const source=s=>`<div class="bqSrc ${s.row===origin?'bqFocus':''}"><div>${originTag(s.origin)} <b>${esc(s.zone)} · ${esc(s.name)}</b><small>${esc(s.ma==='*'?s.row.code:s.ma+' · '+s.task)} · ${fmt(s.q)} ${esc(s.dv)}${s.kl&&s.dest.dvt!==s.dv?' → '+fmt(s.kl)+' '+esc(s.dest.dvt):''}${s.costOnly?' · Chỉ cộng tiền':''} · ${esc(s.reason||cash(s.amount))}</small>${s.outside?'<small>Ngoài mẫu · '+esc(s.outside)+'</small>':''}</div>
      <div class="hang">${btn('back',s.origin==='model'?'KL Model ↗':'Xem dòng gốc',s.row.id)}${s.row.boqId?'':btn('map','Ghép mã',parts.indexOf(s))}${btn('source',s.row.ids?.length?'Xem vị trí':'Sửa dòng',s.row.id)}</div></div>`;
    function sourceGroups(parts,unit){
      const groups=new Map();
      for(const s of parts){
        if(!groups.has(s.row.zone))groups.set(s.row.zone,[]);
        const group=groups.get(s.row.zone);
        if(s.row===origin)group.unshift(s);
        else group.push(s);
      }
      if(groups.size<2)return [...groups.values()].flat().map(source).join('');
      return [...groups.values()].sort((x,y)=>Number(y[0].row===origin)-Number(x[0].row===origin)).map(group=>{
        const qty=group.reduce((n,s)=>n+s.kl,0);
        return `<details class="bqFloor" ${group[0].row===origin?'open':''}>
          <summary>${esc(group[0].zone)} · ${group.length} nguồn <b>${qty?fmt(qty)+' '+esc(unit):'Chỉ cộng tiền'}</b></summary>
          ${group.map(source).join('')}</details>`;
      }).join('');
    }
    function item(d){
      const r=records[d.id],id=d.id,expanded=u.expanded===id;
      const issue=lines.get(id).error,key=states.get(id);
      const problem=r.choice!=='skip'&&((r.choice==='take'&&issue)||r.kl>0&&issue);
      const hint=problem==='Thiếu giá'?'Thiếu giá':problem==='Ngoài phạm vi'?'Kiểm tra phạm vi':problem==='Thiếu khối lượng'?'Cần bổ sung KL':'';
      const zones=[...new Set(r.src.map(s=>s.zone).filter(Boolean))];
      const from=r.src.length?[r.src.length+' dòng',zones.length>2?zones.length+' tầng / khu vực':zones.join(', ')].filter(Boolean).join(' · '):'';
      return `<article class="bqItem" data-choice="${r.choice}"><div class="bqLine"><button type="button" data-bq="toggle" data-v="${id}" aria-expanded="${expanded}">
        <span class="bqCode">${id}</span><span><b>${esc(d.ten)}</b><small>${[esc(from),!from&&d.cao?'Dễ sót':'',r.fixed?'Đã chốt riêng':r.confirmed?'Đã duyệt mẫu':r.estimated?'Theo định mức':'',esc(r.xl),hint?'<span class="warn">'+hint+'</span>':''].filter(Boolean).join(' · ')}</small></span>
        ${originTag(r.origin)}<span class="bqAmount">${fmt(r.kl)} ${d.dvt}</span><span class="bqPill bqQty" data-state="${key}">${labels[key]}</span><span>${expanded?'−':'+'}</span></button>
        <div class="bqDecide">${key==='empty'||issue==='Thiếu giá'&&key!=='skip'?btn('adjust','Bổ sung',id,'bqAdd'):''}${btn('take',r.choice==='take'?'Đã ghi nhận':'Ghi nhận',id,r.choice==='take'?'isTaken':'')}${btn('skip','Bỏ qua',id,r.choice==='skip'?'isSkipped':'')}</div></div>
        ${expanded?`<div class="bqMore"><div class="bqTrace">
          <b>BoQ mẫu · ${id}</b>
          <span>${r.sourceOrigin==='template'?'Chưa có khối lượng nguồn':Boq.originNames[r.sourceOrigin]+' · '+fmt(r.original)+' '+esc(d.dvt)}${r.estimated?' · Tính theo định mức':''}</span>
          ${r.fixed?`<b>Chốt tay · ${fmt(r.fixed)} ${esc(d.dvt)}</b>`:''}
          <span>${KLCT.states[r.choice]}</span></div>
          <p>${esc(d.cach)} · ${esc(d.sot)}</p>
          <small>${esc([d.gd,d.dm,d.ho,d.dk&&S.CAUHOI.find(q=>q.k===d.dk)?.ten,d.dk&&(ct.kb[d.dk]||'Chưa rõ')].filter(Boolean).join(' · '))}</small>
          ${r.gc||r.memo?`<p>${esc([r.gc,r.memo].filter(Boolean).join(' · '))}</p>`:''}
          ${r.estimated&&!r.confirmed&&!r.fixed?'<p class="warn">Tạm tính theo mẫu cấu kiện. Đối chiếu hồ sơ trước khi chốt.</p>':''}
          ${a.conflicts.includes(id)?'<p class="warn">Phạm vi đang loại trừ đầu việc này. Kiểm tra lại trước khi tính tiền.</p>':''}
          <div class="hang">${r.estimated&&!r.fixed&&r.status==='Đủ'?btn('confirm',r.confirmed?'Bỏ duyệt mẫu':'Duyệt tạm tính',id,'ch'):''}${btn('adjust','Chốt KL / đơn giá',id)}${btn('note','Ghi chú',id)}${r.choice!=='pending'?btn('pending','Đưa về chưa xử lý',id):''}${d.dk?btn('scope','Xem phạm vi',d.dk):''}<a class="nut" href="#cau-kien">Thêm từ cấu kiện</a></div>
          ${sourceGroups(r.src,d.dvt)}</div>`:''}</article>`;
    }
    function list(){
      const q=norm(u.q.trim()),rows=S.DONG.filter(d=>{
        const r=records[d.id];
        return (!u.source||r.origin===u.source)&&(!u.target||d.id===u.target)&&(!u.group||u.group===d.nhom)&&(!q||norm([d.id,d.ten,d.dm,d.ho,d.sot].join(' ')).includes(q))&&
          (!u.filter||u.filter===states.get(d.id)||u.filter===r.choice||u.filter==='missing'&&flow.missing.some(l=>l.id===d.id)||u.filter===r.status&&!(r.status==='Đủ'&&r.estimated&&!r.confirmed)||u.filter==='risk'&&d.cao&&r.status==='SÓT'||u.filter==='linked'&&r.src.length||u.filter==='need'&&needs(r));
      });
      visible=rows;
      const extra=u.target||u.source?[]:flow.extras.filter(l=>l.choice===u.filter||u.filter==='missing'&&l.choice==='take'&&l.error);
      $('.bqExtraLinks').innerHTML=extra.map(l=>btn('extra',l.id+' · '+l.d.ten+' · '+KLCT.states[l.choice],l.index)).join('');
      $('.bqList').innerHTML=groups.map(n=>{
        const group=rows.filter(d=>d.nhom===n.ma);
        const count=group.filter(d=>records[d.id].kl>0).length;
        return group.length?`<div class="bqGroup"><h3>${n.ma} · ${esc(n.ten)} <small>${count}/${group.length} có KL</small></h3><div class="hang">${group.length>1?btn('groupTake','Ghi nhận nhóm',n.ma)+btn('groupSkip','Bỏ qua nhóm',n.ma):''}</div></div><div class="bqColumns" aria-hidden="true"><span>Mã</span><span>Đầu việc theo mẫu BoQ</span><span>Nguồn khối lượng</span><span>Khối lượng</span><span>Trạng thái</span><span></span><span>Thao tác</span></div>${group.map(item).join('')}`:'';
      }).join('')||'<p>Không có đầu việc phù hợp.</p>';
      for(const el of pane.querySelectorAll('.bqDecide :is([data-bq=take],[data-bq=skip])'))el.setAttribute('aria-pressed',String(records[el.dataset.v].choice===el.dataset.bq));
      for(const el of pane.querySelectorAll('[data-bq=qty]'))el.setAttribute('aria-pressed',String(el.dataset.v===u.filter));
      const shown=rows.map(d=>records[d.id]);
      const ready=rows.filter(d=>records[d.id].src.length&&records[d.id].choice==='pending'&&S.canBoc(d,ct)).length;
      $('.bqCount').textContent=rows.length+' đầu việc · '+shown.filter(r=>r.choice==='take').length+' ghi nhận · '+shown.filter(r=>r.choice==='skip').length+' bỏ qua';
      const bulk=$('[data-bq=takeLinked]');
      bulk.hidden=ready<2||!!origin;bulk.textContent='Ghi nhận '+ready+' mục đã ghép';
      $('[data-bq=reset]').hidden=!(u.q||u.filter||u.group||u.source);
      if(!rows.length&&!extra.length){
        $('.bqList').innerHTML=`<div class="bqEmpty">${u.q||u.filter||u.group||u.source?'Không có kết quả trong bộ lọc này.':origin?'Dòng này không còn đầu việc đã ghép.':'Chưa có đầu việc nào được ghép.'} ${pending.length?btn('tab','Ghép công tác','links'):''} ${btn('tab','Xem toàn bộ mẫu','items')}</div>`;
      }
    }
    function render(){
      if(u.tab==='items'){
        const quantities=Object.entries(labels).map(([k,title])=>{
          const n=S.DONG.filter(d=>states.get(d.id)===k).length;
          return k==='excluded'&&!n?'':btn('qty',title+' '+n,k);
        }).join('');
        pane.innerHTML=`<div class="bqQuantities" role="group" aria-label="Khối lượng trong toàn bộ mẫu">${btn('qty','Tất cả','')}${quantities}</div>
          <details class="bqFilters" ${desktop.matches||u.filters||u.filter||u.q||u.group||u.source?'open':''}><summary>Tìm và lọc đầu việc</summary><div class="bqTools"><input aria-label="Tìm đầu việc" placeholder="Tìm tên, mã BoQ, định mức…" value="${esc(u.q)}">
          <select aria-label="Nhóm công việc">${opt('','Tất cả 20 nhóm',u.group)+S.NHOM.map(n=>opt(n.ma,n.ma+' · '+n.ten,u.group)).join('')}</select>
          <select aria-label="Nguồn khối lượng">${opt('','Tất cả nguồn KL',u.source)+sources.map(s=>opt(s.id,s.label+' ('+s.count+')',u.source)).join('')}</select>
          <select aria-label="Trạng thái">${[['','Tất cả trạng thái'],['pending','Chưa xử lý'],['take','Ghi nhận'],['linked','Đã ghép'],...Object.entries(labels),['missing','Cần bổ sung'],['need','Cần xử lý'],['risk','Dễ sót chưa bóc'],...[...S.CAN_XU_LY,'Đủ','Đã xử lý','Không áp dụng'].map(x=>[x,x])].map(([k,v])=>opt(k,v,u.filter)).join('')}</select></div></details>
          <div class="dau"><p class="mut sm bqCount"></p><div class="hang">${btn('reset','Xóa bộ lọc')}${btn('takeLinked','Ghi nhận')}</div></div><div class="bqExtraLinks hang"></div><div class="bqList"></div>`;
        if(u.target){
          $('.bqQuantities').hidden=true;
          $('.bqFilters').hidden=true;
          $('.bqCount').parentElement.hidden=true;
        }
        $('.bqFilters').ontoggle=e=>{if(!desktop.matches)u.filters=e.target.open};
        $('.bqTools input').oninput=e=>{u.q=e.target.value;list()};
        const [group,sourceSelect,filter]=pane.querySelectorAll('select');
        sourceSelect.onchange=e=>{u.source=e.target.value;list()};
        group.onchange=e=>{u.group=e.target.value;list()};
        filter.onchange=e=>{u.filter=e.target.value;list()};
        list();
      }
      if(u.tab==='extra')pane.innerHTML=`<div class="dau"><p>Phát sinh dùng đơn giá bán trước VAT. Chỉ các mục ghi nhận mới vào KLCT.</p>${btn('extra','Thêm phát sinh','-1','ch')}</div>${flow.extras.map(l=>`<div class="bqSrc"><div><b>${esc(l.d.ten)}</b><small>${fmt(l.qty)} ${esc(l.d.dvt)} · ${cash(l.unit)} · ${KLCT.states[l.choice]}</small></div>${btn('extra','Sửa / chọn trạng thái',l.index)}</div>`).join('')}`;
      if(u.tab==='links'){
        const unresolved=pending.filter(s=>!origin||s.row===origin),outside=a.outside.filter(s=>!origin||s.row===origin);
        const last=u.lastLinked;
        const justLinked=last&&records[last.id]?.src.some(x=>x.row.id===last.row);
        pane.innerHTML=`${justLinked?`<div class="bqContext"><span>Đã ghép <b>${esc(last.id)} · ${esc(Boq.byId.get(last.id).ten)}</b></span>${btn('mapped','Xem đầu việc →')}</div>`:''}<p>${unresolved.length?'Mỗi dòng dưới đây là một công tác. Chọn “Ghép mã” rồi mở đầu việc đã ghép để ghi nhận.':'Không còn công tác chờ ghép trong phần này.'}</p>
          ${unresolved.map(source).join('')}${outside.length?'<h3>Ngoài mẫu BoQ · '+outside.length+'</h3><p>Giữ trong KL Model, loại khỏi KLCT và báo giá.</p>'+outside.map(source).join(''):''}
          ${btn('tab','Về bảng BoQ →','items','ch')}`;
      }
      if(u.tab==='checks')pane.innerHTML=`<div class="dau"><p>31 tỷ lệ tham khảo tính trên nguồn và số chốt, kể cả mục chưa xử lý. Mục bỏ qua được loại khỏi phép tính.</p>${btn('inputs','Số liệu đối chiếu')}</div>
        ${[...t.soat].sort((x,y)=>Number(y.ton)-Number(x.ton)).map(c=>`<div class="bqSrc"><div><b>${esc(c.ten)}</b>
        <small>${fmt(c.a)} ÷ ${fmt(c.b)} = ${fmt(c.tl)} · Ngưỡng ${fmt(c.lo)} – ${fmt(c.hi)}</small>
        <small>${esc(c.y)}</small>${c.ld?'<p>'+esc(c.ld)+'</p>':''}</div><div class="hang">${pill(c.kq,c.ton)}${btn('check','Đối chiếu',c.k)}</div></div>`).join('')}`;
      if(u.tab==='scope')pane.innerHTML=`<div class="dau"><p>Chỉ chọn “Không” khi đã xác định ngoài phạm vi. Để trống sẽ dùng gợi ý nếu có.</p>${btn('inputs','Số liệu đối chiếu')}</div>
        ${S.CAUHOI.map(q=>`<div class="bqSrc" id="kb-${q.k}"><div><b>${q.ma} · ${esc(q.ten)}</b><small>${esc(q.doc)}${a.auto[q.k]?' · Mô hình gợi ý Có':''}</small></div>${btn('kb',b.kb?.[q.k]||(a.auto[q.k]?'Có · Tự động':'Chưa rõ'),q.k)}</div>`).join('')}`;
      if(u.tab==='docs')pane.innerHTML=`<p>17 loại hồ sơ theo mẫu BoQ · ${t.hsThieu} mục cần bổ sung hoặc xác nhận</p>${S.HOSO.map(h=>`<div class="bqSrc"><div><b>${esc(h.ten)}</b><small>Nhóm ${esc(h.nhom)} · ${esc(b.hs?.[h.k]?.gc)}</small></div>${btn('doc',b.hs?.[h.k]?.tt||'Chưa rõ',h.k)}</div>`).join('')}`;
      if(u.tab==='sum'){
        const block=(k,name,rows)=>{
          const n=rows.filter(l=>l.choice==='take').length,skip=rows.filter(l=>l.choice==='skip').length;
          const sum=flow.valid.filter(l=>rows.some(x=>x.id===l.id)).reduce((s,l)=>s+l.amount,0);
          return `<div class="bqSrc"><div><b>${esc(name)}</b><small>${n} ghi nhận · ${skip} bỏ qua · ${rows.length-n-skip} chưa xử lý</small></div><div class="hang"><b>${cash(sum)}</b>${k?btn('group','Xem nhóm',k):''}</div></div>`;
        };
        pane.innerHTML=`<h2>${cash(flow.net)} · KLCT trước VAT</h2>
          <p class="mut">${flow.valid.length} đầu việc đã tính · ${flow.missing.length} cần bổ sung · <a href="#klct">Xem khối lượng công trình</a></p>
          <h3>Giai đoạn</h3>${[...new Set(flow.all.map(l=>l.phase))].map(k=>block('',k,flow.all.filter(l=>l.phase===k))).join('')}
          <h3>Nhóm công việc</h3>${S.NHOM.map(n=>block(n.ma,n.ma+' · '+n.ten,flow.all.filter(l=>l.d.nhom===n.ma))).join('')}
          ${flow.extras.length?block('','Phát sinh',flow.extras):''}`;
      }
    }
    render();
    if(api.unlinked){
      const hint=document.createElement('p');
      hint.className='mut sm';
      hint.innerHTML=`<a href="#boc-khoi-luong">${api.unlinked} đối tượng 3D chưa ghi vào KL Model</a>`;
      view.append(hint);
    }
    const dialog=api.form,save=patch=>api.save({...p,boq:{...b,...patch}});
    const field=(name,label,value='',hint='')=>`<label>${esc(label)}<input name="${name}" value="${esc(value)}" placeholder="${esc(hint)}"></label>`;
    const select=(name,label,items,value)=>`<label>${esc(label)}<select name="${name}">${items.map(([k,v])=>opt(k,v,value)).join('')}</select></label>`;
    const decimal=v=>String(v??'').replace('.',',');
    const num=(v,empty=null)=>{
      if(!v.trim())return empty;
      const n=S.docSo(v).v;
      if(!Number.isFinite(n)||n<0)throw Error('Kiểm tra số liệu. Dùng dấu phẩy cho phần thập phân.');
      return n;
    };
    function inputs(){
      dialog('Số liệu đối chiếu',`<p>Để trống để dùng gợi ý khi có. Diện tích tự tính là tổng diện tích sàn đã đo, trừ tầng mái. Hãy kiểm tra nếu mô hình thiếu sàn.</p>${S.SOLIEU.map(k=>field(k.k,k.ten+' ('+k.dv+')',decimal(b.so?.[k.k]),a.suggest[k.k]?'Tự động · '+fmt(a.suggest[k.k]):'')).join('')}`,'Lưu số liệu',fd=>save({so:Object.fromEntries(S.SOLIEU.map(k=>[k.k,num(fd.get(k.k))]))}));
    }
    function choice(kind,k){
      const scope=kind==='kb',q=(scope?S.CAUHOI:S.HOSO).find(x=>x.k===k);
      const choices=scope?['Có','Không','Chưa rõ']:['Đủ','Thiếu','Không cần'];
      dialog(q.ten,select('v','Trạng thái',[['',scope?'Tự động':'Chưa rõ'],...choices.map(x=>[x,x])],scope?b.kb?.[k]:b.hs?.[k]?.tt)+(scope?`<p>${esc(q.doc)}. Mục đã có khối lượng sẽ được đánh dấu kiểm lại nếu chọn “Không”.</p>`:field('gc','Số, ngày bản vẽ hoặc ghi chú',b.hs?.[k]?.gc)),'Lưu',fd=>save(scope?{kb:{...b.kb,[k]:fd.get('v')}}:{hs:{...b.hs,[k]:{tt:fd.get('v'),gc:fd.get('gc')}}}));
    }
    function mapPart(s){
      const choices=S.DONG.filter(d=>Boq.toUnit(s,d.dvt)>0).map(d=>[d.id,d.id+' · '+d.ten+' ('+fmt(Boq.toUnit(s,d.dvt))+' '+d.dvt+')']);
      dialog('Ghép công tác vào BoQ',`<p>${esc(s.zone)} · ${esc(s.name)} · ${esc(s.task)} · ${fmt(s.q)} ${esc(s.dv)}</p>`+select('dest','Đầu việc cùng đơn vị hoặc có số đo quy đổi',[['','Tự động'+(s.auto?' · '+s.auto:'')],...choices,['-','Ngoài mẫu BoQ · không tính vào KLCT']],s.row.boqMap?.[s.key])+field('reason','Lý do nếu nằm ngoài mẫu',s.outside),'Lưu ghép mã',async fd=>{
        const dest=fd.get('dest'),reason=fd.get('reason').trim();
        if(dest==='-'&&!reason)throw Error('Ghi lý do để giữ công tác này ngoài mẫu.');
        const row={...s.row,edited:true,boqMap:{...s.row.boqMap,[s.key]:dest},boqReason:{...s.row.boqReason,[s.key]:dest==='-'?reason:''}};
        const next={...p,rows:p.rows.map(r=>r===s.row?row:r)};
        const result=Boq.analyze(next,api.g),id=dest||s.auto;
        const linked=id&&result.records[id]?.src.some(x=>x.row===row&&x.key===s.key);
        // The store redraws synchronously on save. Keep an explicit route to the newly mapped item.
        const previous=u.lastLinked;
        u.lastLinked=linked?{id,row:row.id}:null;
        try{await api.save(next)}catch(err){u.lastLinked=previous;throw err}
        if(linked){
          gNotice('Đã ghép vào '+id+' · '+Boq.byId.get(id).ten);
        }else gNotice(dest==='-'?'Đã giữ công tác ngoài mẫu':'Công tác vẫn chờ ghép. Kiểm tra mã và đơn vị.');

      });
    }
    function note(id){
      const r=records[id];
      dialog(id+' · '+Boq.byId.get(id).ten,field('gc','Ghi chú hoặc lý do bỏ qua',r.gc),'Lưu',fd=>save({notes:{...b.notes,[id]:{xl:r.xl||'',gc:fd.get('gc').trim()}}}));
    }
    async function apply(ids,choice){
      try{
        if(!ids.length)return gNotice('Không có đầu việc phù hợp trong phần đang hiển thị.');
        await api.save(KLCT.decide(a,ids,choice));
        const id=ids[0],issue=flow.all.find(l=>l.id===id)?.error;
        gNotice(id+' · '+(choice==='take'?'Đã đưa vào KLCT'+(issue?' · '+issue:''):choice==='skip'?'Đã bỏ qua, giữ nguyên số đo':'Đã đưa về chưa xử lý'));
      }catch(err){gNotice(err.message)}
    }
    const gNotice=msg=>api.g.nhac(msg,5000);
    function batch(k,v){
      const choice=k==='groupSkip'?'skip':'take';
      const group=visible.filter(d=>k==='takeLinked'?records[d.id].src.length&&records[d.id].choice==='pending':d.nhom===v);
      const ids=group.filter(d=>records[d.id].choice!==choice&&(choice==='skip'||S.canBoc(d,ct))).map(d=>d.id);
      if(!ids.length)return gNotice('Không có mục mới đủ điều kiện. Kiểm tra bộ lọc và phạm vi.');
      const empty=ids.filter(id=>!records[id].kl).length;
      const changed=ids.filter(id=>records[id].choice!=='pending').length;
      dialog(KLCT.states[choice]+' '+ids.length+' đầu việc',
        `<p>${k==='takeLinked'?'Các mã đã ghép và chưa xử lý':'Nhóm '+v} trong bộ lọc đang xem. ${changed?'Thay đổi '+changed+' quyết định trước đó.':''} ${choice==='take'&&empty?empty+' mục thiếu khối lượng sẽ chờ bổ sung.':''}</p><p class="mut sm">${ids.join(', ')}</p>`,
        KLCT.states[choice],()=>api.save(KLCT.decide(a,ids,choice)));
    }
    function check(k){
      const c=t.soat.find(x=>x.k===k),keys=(c.tren+' '+c.duoi).match(/[a-z0-9_]+/gi)||[];
      const related=S.DONG.filter(d=>d.khoa&&keys.includes(d.khoa));
      dialog(c.ten,`<p>${esc(c.y)} · ${fmt(c.a)} ÷ ${fmt(c.b)} = ${fmt(c.tl)}</p>
        <div>${related.map(d=>btn('jump',d.id+' · '+d.ten+' · '+fmt(records[d.id].kl)+' '+d.dvt,d.id)).join(' ')}</div>
        <div class="dims">${field('lo','Ngưỡng dưới',decimal(c.lo))}${field('hi','Ngưỡng trên',decimal(c.hi))}</div>
        ${field('text','Lý do chấp nhận tỷ lệ hiện tại',c.ld)}
        <p class="mut sm">Cảnh báo tự mở lại nếu số liệu thay đổi.</p>`,'Lưu đối chiếu',fd=>{
        const lo=num(fd.get('lo')),hi=num(fd.get('hi'));
        if(lo===null||hi===null||lo>hi)throw Error('Kiểm tra khoảng ngưỡng.');
        return save({ng:{...b.ng,[k]:{lo,hi}},sc:{...b.sc,[k]:{key:JSON.stringify([c.a,c.b,lo,hi]),text:fd.get('text').trim()}}});
      });
      document.querySelectorAll('#projectDialog [data-bq="jump"]').forEach(el=>el.onclick=()=>{
        document.querySelector('#projectDialog').close();
        state={...clean(),expanded:el.dataset.v,q:el.dataset.v};open(view,a,api);
      });
    }
    const handle=async e=>{
      const el=e.target.closest('[data-bq]');if(!el)return;
      const {bq:k,v}=el.dataset;
      if(k==='back')return api.back(v);
      if(k==='mapped'){
        const {id,row}=u.lastLinked;
        state={...clean(),row,target:id,expanded:id};
        open(view,a,api);return;
      }
      if(k==='qty'){
        u.filter=u.filter===v?'':v;
        $('.bqTools select[aria-label="Trạng thái"]').value=u.filter;
        list();return;
      }
      if(k==='reset'){state={...clean(u.tab),row:u.row,target:u.target};open(view,a,api);return}
      if(k==='tab'||k==='filter'||k==='group'||k==='scope'){
        if(k==='tab')state=clean(v);
        else if(k==='scope')state=clean('scope');
        else state={...clean(),[k]:v};
        open(view,a,api);
        if(k==='scope')$('#kb-'+v)?.scrollIntoView({block:'center'});
      }
      if(k==='toggle'){u.expanded=u.expanded===v?'':v;list();$('.bqItem [data-v="'+v+'"]')?.focus({preventScroll:true})}
      if(k==='source')api.edit(p.rows.find(r=>r.id===v));
      if(k==='map')mapPart(parts[+v]);
      if(k==='note')note(v);
      if(k==='confirm'){
        const r=records[v];
        dialog(v+' · '+Boq.byId.get(v).ten,`<p>${fmt(r.kl)} ${Boq.byId.get(v).dvt} · ${cash(r.amount)} trực tiếp. ${r.confirmed?'Đưa mục này về trạng thái tạm tính?':'Xác nhận dùng khối lượng theo mẫu cho toàn bộ nguồn bên dưới. Khi số liệu thay đổi, hệ thống tự yêu cầu duyệt lại.'}</p>`,r.confirmed?'Bỏ duyệt':'Xác nhận',()=>save({approved:{...b.approved,[v]:r.confirmed?null:r.key}}));
      }
      if(k==='adjust')KLCT.edit(a,api,v);
      if(k==='extra')KLCT.extra(a,api,+v);
      if(k==='take'||k==='skip'||k==='pending'){
        if(el.disabled)return;
        if(records[v].choice===k||view.hasAttribute('aria-busy'))return;
        view.setAttribute('aria-busy','true');
        el.disabled=true;
        try{await apply([v],k)}
        finally{el.disabled=false;view.removeAttribute('aria-busy')}
      }
      if(['groupTake','groupSkip','takeLinked'].includes(k))batch(k,v);
      if(k==='inputs')inputs();
      if(k==='doc'||k==='kb')choice(k,v);
      if(k==='check')check(v);
      if(!desktop.matches&&(k==='import'||k==='excel'))$('.bqFiles').open=false;
      if(k==='import')api.importBackup();
      if(k==='price')dialog('Bật kiểm tra giá','<p>Những mục đã có khối lượng nhưng chưa có giá sẽ được đánh dấu thiếu giá.</p>','Bật kiểm tra',()=>save({kiemgia:true}));
      if(k==='excel'){
        el.disabled=true;
        try{await excel(a,api.g)}catch(err){api.g.nhac('Không xuất được BoQ. '+err.message)}finally{el.disabled=false}
      }
    };
    for(const child of view.children)child.onclick=handle;

  }
  async function excel(a,g){
    if(!window.ExcelJS)await g.loadExcel();
    const wb=new ExcelJS.Workbook(),{p,records,t,parts,ct}=a;
    function sheet(name,titles,widths,rows){
      const w=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:1}]});
      w.addRow(titles);w.addRows(rows);
      w.columns.forEach((c,i)=>{c.width=widths[i];c.alignment={vertical:'middle',wrapText:true}});
      w.getRow(1).eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1D354E'}}});
      w.autoFilter={from:{row:1,column:1},to:{row:1,column:titles.length}};
      return w;
    }
    const main=sheet('BoQ',['Mã','Đầu việc','ĐVT','KL nguồn','Quyết định','KLCT','Đơn giá bán','Trước VAT','Kiểm tra','Ghi chú','Giai đoạn','Định mức gợi ý','Dễ sót','Cách bóc','Nguồn khối lượng'],[9,45,12,16,19,16,20,20,22,40,20,20,12,50,22],
      a.flow.all.map(l=>{
        const line=a.flow.rows.find(v=>v.id===l.id),d=l.d;
        return [d.id,d.ten,d.dvt,l.source,KLCT.states[l.choice],line?.qty,line?.unit,line?.amount,line?.error||'',l.r?.memo||l.r?.gc,l.phase,d.dm,d.cao?'Có':'',d.cach,l.r?Boq.originNames[l.r.origin]:'Phát sinh'];
      }));
    for(const col of [7,8])main.getColumn(col).numFmt='#,##0';
    sheet('Soát chéo',['Kiểm','Vế trên','Vế dưới','Tỷ lệ','Từ','Đến','Kết quả','Lý do chấp nhận','Cách hiểu'],[43,15,15,14,12,12,22,35,55],t.soat.map(c=>[c.ten,c.a,c.b,c.tl,c.lo,c.hi,c.kq,c.ld,c.y]));
    sheet('Tổng hợp',['Nhóm','Tên nhóm','Ghi nhận','Bỏ qua','Chưa xử lý','Trước VAT'],[9,45,15,15,15,25],[...S.NHOM,{ma:'PS',ten:'Phát sinh'}].map(n=>{
      const rows=a.flow.all.filter(l=>l.d.nhom===n.ma);
      return [n.ma,n.ten,...['take','skip','pending'].map(c=>rows.filter(l=>l.choice===c).length),a.flow.valid.filter(l=>l.d.nhom===n.ma).reduce((s,l)=>s+l.amount,0)];
    }));
    sheet('Phạm vi',['Mã','Đầu việc','Xử lý','Lý do'],[10,50,28,50],a.flow.skipped.map(l=>[l.id,l.d.ten,'Bỏ qua',l.r?.gc]));
    sheet('Nguồn',['Mã BoQ','Tầng','Tên dòng','Mã nguồn','Công tác','Lượng gốc','ĐVT','KL BoQ','Chi phí trực tiếp','Kiểm tra','Nguồn dòng'],[15,20,40,20,35,14,12,14,20,35,22],parts.map(s=>[s.outside?'Ngoài mẫu':a.open.includes(s)?'Chưa ghép':s.dest.id,s.zone,s.name,s.ma,s.task,s.q,s.dv,s.kl,s.amount,s.outside||s.reason,Boq.originNames[s.origin]]));
    sheet('Hồ sơ',['Tên hồ sơ','Trạng thái','Ghi chú'],[55,20,45],S.HOSO.map(h=>[h.ten,ct.hs?.[h.k]?.tt,ct.hs?.[h.k]?.gc]));
    sheet('Khai báo',['Thông tin','Giá trị','Tham chiếu'],[55,22,40],[...S.CAUHOI.map(q=>[q.ten,ct.kb[q.k],q.doc]),...S.SOLIEU.map(k=>[k.ten,ct.so[k.k],k.dv])]);
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));link.download=p.ten+' - BoQ rà soát.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function start(ownerId,tab){
    owner=ownerId;
    state=clean(tab);
  }
  function jump(id,ownerId,row){
    owner=ownerId;
    state=id?{...clean(),row,target:id,expanded:id}:{...clean('links'),row};
    location.hash='soat-sot';
  }
  function inline(a,row){
    const ids=a.mapped.get(row.id)||[];
    const links=[...ids].map(id=>{
      const r=a.records[id],label=KLCT.states[r.choice];
      return `<button data-action="boq" data-row="${id}">${id} · ${esc(Boq.byId.get(id).ten)} · ${label}</button>`;
    });
    if(a.outside.some(s=>s.row===row))links.push('<button data-action="boq" data-row="">Ngoài mẫu BoQ</button>');
    if(a.open.some(s=>s.row===row))links.push('<button data-action="boq" data-row="">Chọn mã BoQ</button>');
    return `<div class="bqInline" data-origin="${esc(row.id)}"><b>BoQ mẫu</b>${links.join('')}</div>`;
  }
  function showExtras(id){owner=id;state={...clean(),tab:'extra'}}
  return {open,banner,start,jump,inline,showExtras};
})();
