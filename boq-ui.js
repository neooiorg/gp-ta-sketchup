window.BoqUI=(()=>{
  const S=BoqSource,fmt=n=>Number.isFinite(n)?n.toLocaleString('vi-VN',{maximumFractionDigits:4}):'—';
  const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  const opt=(v,t,s)=>`<option value="${esc(v)}" ${s===v?'selected':''}>${esc(t)}</option>`;
  const btn=(k,t,v='',cl='')=>`<button type="button" class="${cl}" data-bq="${k}" data-v="${esc(v)}">${esc(t)}</button>`;
  const pill=(t,bad)=>`<span class="bqPill ${bad?'hot':t==='Đủ'||t==='Hợp lý'?'ok':''}">${esc(t)}</span>`;
  const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d');
  const cash=n=>Number.isFinite(n)?fmt(Math.round(n))+' đ':'—';
  const clean=()=>({tab:'items',filter:'',q:'',group:'',expanded:''});
  let state=clean(),owner;
  function banner(a){
    return `<a href="#soat-sot" class="bqStrip"><b>BoQ mẫu</b><span>${a.matched}/265 đã ghép</span><span>${a.flow.taken.length} ghi nhận</span><span>${a.flow.skipped.length} bỏ qua</span><span>${a.flow.pending} chưa xử lý</span><strong>Chọn đầu việc →</strong></a>`;
  }
  function open(view,a,api){
    const {p,b,ct,records,t,open:pending,parts}=a;
    if(owner!==api.id){owner=api.id;state=clean()}
    const $=q=>view.querySelector(q),u=state;
    const flow=a.flow;
    let visible=[];
    const tabs=[['items','Đầu việc',S.DONG.length],['extra','Phát sinh',flow.extras.length],['links','Chưa ghép',pending.length],['checks','Soát chéo',t.scTon],['scope','Phạm vi',t.kbTrong],['docs','Hồ sơ',t.hsThieu],['sum','Tổng hợp','']];
    const needs=v=>S.CAN_XU_LY.includes(v.status);
    const summary=`<div class="dau"><div><h1>BoQ mẫu</h1><p class="mut">${esc(p.ten)} · ${p.rows.length} dòng nguồn · ${a.matched}/265 mã đã ghép</p></div>
      <div class="hang">${btn('import','Nhập JSON BoQ')}${btn('excel','Xuất Excel BoQ')}<a class="nut primary" href="#klct">Xem KLCT →</a></div></div>
      <div class="bqStats">${[['Chưa xử lý',flow.pending,'pending'],['Đã ghi nhận',flow.taken.length,'take'],['Bỏ qua',flow.skipped.length,'skip'],['Cần bổ sung',flow.missing.length,'missing']].map(([title,num,key])=>`<button data-bq="filter" data-v="${key}"><small>${title}</small><b>${num}</b></button>`).join('')}</div>
      <div class="bqTabs">${tabs.map(([k,name,n])=>btn('tab',name+(n!==''?' ('+n+')':''),k,k===u.tab?'ch':'')).join('')}</div>
      <p class="mut sm bqHint">Chỉ mục ghi nhận vào KLCT mới được tính giá. Bỏ qua giữ nguyên số đo nguồn. ${api.unlinked?' <a href="#boc-khoi-luong">Còn '+api.unlinked+' đối tượng 3D chưa ghi vào KL Model.</a>':''}</p>
      ${a.conflicts.length?'<div class="hang warn">Phạm vi mâu thuẫn với khối lượng đã có. '+btn('filter','Kiểm tra '+a.conflicts.length+' đầu việc','KIỂM LẠI')+'</div>':''}
      ${!ct.kiemgia?'<div class="hang">Bản nhập đang tắt kiểm tra đơn giá. '+btn('price','Bật kiểm tra giá')+'</div>':''}
      <section class="bqPane"></section>`;
    view.innerHTML=summary;
    const pane=$('.bqPane');
    const source=s=>`<div class="bqSrc"><div><b>${esc(s.zone)} · ${esc(s.name)}</b><small>${esc(s.ma==='*'?s.row.code:s.ma+' · '+s.task)} · ${fmt(s.q)} ${esc(s.dv)}${s.kl&&s.dest.dvt!==s.dv?' → '+fmt(s.kl)+' '+esc(s.dest.dvt):''}${s.costOnly?' · Chỉ cộng tiền':''} · ${esc(s.reason||cash(s.amount))}</small>${s.outside?'<small>Ngoài mẫu · '+esc(s.outside)+'</small>':''}</div>
      <div class="hang">${s.row.boqId?'':btn('map','Ghép mã',parts.indexOf(s))}${btn('source',s.row.ids?.length?'Xem vị trí':'Sửa dòng',s.row.id)}</div></div>`;
    function item(d){
      const r=records[d.id],id=d.id,expanded=u.expanded===id;
      const issue=flow.all.find(l=>l.id===id).error;
      return `<article class="bqItem" data-choice="${r.choice}"><div class="bqLine"><button type="button" data-bq="toggle" data-v="${id}" aria-expanded="${expanded}">
        <span class="bqCode">${id}</span><span><b>${esc(d.ten)}</b><small>${[d.cao?'Dễ sót':'',r.src.length?r.src.length+' nguồn':'',r.confirmed?'Đã duyệt mẫu':r.estimated?'Theo định mức':'',esc(r.xl)].filter(Boolean).join(' · ')}</small></span>
        <span>${fmt(r.kl)} ${d.dvt}</span>${pill(r.choice==='skip'?'Bỏ qua':r.choice==='take'?issue||'Đã ghi nhận':r.fixed?'Đã chỉnh':r.estimated&&!r.confirmed?'Tạm tính':r.src.length?'Có nguồn':'Chưa xử lý',r.choice==='take'&&!!issue)}<span>${expanded?'−':'+'}</span></button>
        <div class="bqDecide">${btn('take','Ghi nhận',id,r.choice==='take'?'isTaken':'')}${btn('skip','Bỏ qua',id,r.choice==='skip'?'isSkipped':'')}</div></div>
        ${expanded?`<div class="bqMore"><p>${esc(d.cach)} · ${esc(d.sot)}</p>
          <small>${esc([d.gd,d.dm,d.ho,d.dk&&S.CAUHOI.find(q=>q.k===d.dk)?.ten,d.dk&&(ct.kb[d.dk]||'Chưa rõ')].filter(Boolean).join(' · '))}</small>
          <p>KL nguồn · ${fmt(r.original)} ${d.dvt} · ${KLCT.states[r.choice]}${r.fixed?' · Đã chốt riêng':''}</p>
          ${r.gc||r.memo?`<p>${esc([r.gc,r.memo].filter(Boolean).join(' · '))}</p>`:''}
          ${r.estimated&&!r.confirmed&&!r.fixed?'<p class="warn">Tạm tính theo mẫu cấu kiện. Đối chiếu hồ sơ trước khi chốt.</p>':''}
          ${a.conflicts.includes(id)?'<p class="warn">Phạm vi đang loại trừ đầu việc này. Kiểm tra lại trước khi tính tiền.</p>':''}
          <div class="hang">${r.estimated&&!r.fixed&&r.status==='Đủ'?btn('confirm',r.confirmed?'Bỏ duyệt mẫu':'Duyệt tạm tính',id,'ch'):''}${btn('adjust','Chốt KL / đơn giá',id)}${btn('note','Ghi chú',id)}${r.choice!=='pending'?btn('pending','Đưa về chưa xử lý',id):''}${d.dk?btn('scope','Xem phạm vi',d.dk):''}<a class="nut" href="#cau-kien">Thêm từ cấu kiện</a></div>
          ${r.src.map(source).join('')}</div>`:''}</article>`;
    }
    function list(){
      const q=norm(u.q.trim()),rows=S.DONG.filter(d=>{
        const r=records[d.id];
        return (!u.group||u.group===d.nhom)&&(!q||norm([d.id,d.ten,d.dm,d.ho,d.sot].join(' ')).includes(q))&&
          (!u.filter||u.filter===r.choice||u.filter==='missing'&&flow.missing.some(l=>l.id===d.id)||u.filter===r.status&&!(r.status==='Đủ'&&r.estimated&&!r.confirmed)||u.filter==='risk'&&d.cao&&r.status==='SÓT'||u.filter==='linked'&&r.src.length||u.filter==='need'&&needs(r)||u.filter==='estimate'&&r.estimated&&!r.confirmed&&r.status==='Đủ');
      });
      visible=rows;
      const extra=flow.extras.filter(l=>l.choice===u.filter||u.filter==='missing'&&l.choice==='take'&&l.error);
      $('.bqExtraLinks').innerHTML=extra.map(l=>btn('extra',l.id+' · '+l.d.ten+' · '+KLCT.states[l.choice],l.index)).join('');
      $('.bqList').innerHTML=S.NHOM.map(n=>{
        const group=rows.filter(d=>d.nhom===n.ma);
        return group.length?`<div class="bqGroup"><h3>${n.ma} · ${esc(n.ten)} <small>${group.length}</small></h3><div class="hang">${btn('groupTake','Ghi nhận nhóm',n.ma)}${btn('groupSkip','Bỏ qua nhóm',n.ma)}</div></div>${group.map(item).join('')}`:'';
      }).join('')||'<p>Không có đầu việc phù hợp.</p>';
      for(const el of pane.querySelectorAll('.bqDecide button'))el.setAttribute('aria-pressed',String(records[el.dataset.v].choice===el.dataset.bq));
      $('.bqCount').textContent=rows.length+' đầu việc · Thao tác nhóm chỉ áp dụng cho các dòng đang hiển thị.';
    }
    function render(){
      if(u.tab==='items'){
        pane.innerHTML=`<div class="bqTools"><input aria-label="Tìm đầu việc" placeholder="Tìm tên, mã BoQ, định mức…" value="${esc(u.q)}">
          <select aria-label="Nhóm công việc">${opt('','Tất cả 20 nhóm',u.group)+S.NHOM.map(n=>opt(n.ma,n.ma+' · '+n.ten,u.group)).join('')}</select>
          <select aria-label="Trạng thái">${[['','Tất cả trạng thái'],['pending','Chưa xử lý'],['take','Ghi nhận'],['skip','Bỏ qua'],['missing','Cần bổ sung'],['need','Cần xử lý'],['risk','Dễ sót chưa bóc'],['linked','Đã ghép'],['estimate','Tạm tính cần duyệt'],...[...S.CAN_XU_LY,'Đủ','Đã xử lý','Không áp dụng'].map(x=>[x,x])].map(([k,v])=>opt(k,v,u.filter)).join('')}</select></div>
          <div class="dau"><p class="mut sm bqCount"></p><div class="hang">${btn('filter','Đã ghép ('+a.matched+')','linked')}${btn('takeLinked','Ghi nhận các mục đã ghép')}</div></div><div class="bqExtraLinks hang"></div><div class="bqList"></div>`;
        $('.bqTools input').oninput=e=>{u.q=e.target.value;list()};
        const [group,filter]=pane.querySelectorAll('select');
        group.onchange=e=>{u.group=e.target.value;list()};
        filter.onchange=e=>{u.filter=e.target.value;list()};
        list();
      }
      if(u.tab==='extra')pane.innerHTML=`<div class="dau"><p>Phát sinh dùng đơn giá bán trước VAT. Chỉ các mục ghi nhận mới vào KLCT.</p>${btn('extra','Thêm phát sinh','-1','ch')}</div>${flow.extras.map(l=>`<div class="bqSrc"><div><b>${esc(l.d.ten)}</b><small>${fmt(l.qty)} ${esc(l.d.dvt)} · ${cash(l.unit)} · ${KLCT.states[l.choice]}</small></div>${btn('extra','Sửa / chọn trạng thái',l.index)}</div>`).join('')}`;
      if(u.tab==='links')pane.innerHTML=`<p>${pending.length?'Chọn mã BoQ cho công tác chưa rõ loại hoặc quy cách. Sau khi ghép, kiểm tra lựa chọn của đầu việc đích. Mục đã ghi nhận sẽ cập nhật KLCT tự động.':'Không còn công tác chờ ghép.'}</p>${pending.map(source).join('')}
        ${a.outside.length?'<h3>Ngoài mẫu BoQ · '+a.outside.length+'</h3><p>Giữ trong KL Model, loại khỏi KLCT và báo giá.</p>'+a.outside.map(source).join(''):''}`;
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
      dialog('Ghép công tác vào BoQ',`<p>${esc(s.zone)} · ${esc(s.name)} · ${esc(s.task)} · ${fmt(s.q)} ${esc(s.dv)}</p>`+select('dest','Đầu việc cùng đơn vị hoặc có số đo quy đổi',[['','Tự động'+(s.auto?' · '+s.auto:'')],...choices,['-','Ngoài mẫu BoQ · không tính vào KLCT']],s.row.boqMap?.[s.key])+field('reason','Lý do nếu nằm ngoài mẫu',s.outside),'Lưu ghép mã',fd=>{
        const dest=fd.get('dest'),reason=fd.get('reason').trim();
        if(dest==='-'&&!reason)throw Error('Ghi lý do để giữ công tác này ngoài mẫu.');
        const row={...s.row,edited:true,boqMap:{...s.row.boqMap,[s.key]:dest},boqReason:{...s.row.boqReason,[s.key]:dest==='-'?reason:''}};
        return api.save({...p,rows:p.rows.map(r=>r===s.row?row:r)});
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
      if(k==='tab'||k==='filter'||k==='group'||k==='scope'){
        if(k==='tab')u.tab=v;
        else if(k==='scope')u.tab='scope';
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
    const main=sheet('BoQ',['Mã','Đầu việc','ĐVT','KL nguồn','Quyết định','KLCT','Đơn giá bán','Trước VAT','Kiểm tra','Ghi chú','Giai đoạn','Định mức gợi ý','Dễ sót','Cách bóc'],[9,45,12,16,19,16,20,20,22,40,20,20,12,50],
      a.flow.all.map(l=>{
        const line=a.flow.rows.find(v=>v.id===l.id),d=l.d;
        return [d.id,d.ten,d.dvt,l.source,KLCT.states[l.choice],line?.qty,line?.unit,line?.amount,line?.error||'',l.r?.memo||l.r?.gc,l.phase,d.dm,d.cao?'Có':'',d.cach];
      }));
    for(const col of [7,8])main.getColumn(col).numFmt='#,##0';
    sheet('Soát chéo',['Kiểm','Vế trên','Vế dưới','Tỷ lệ','Từ','Đến','Kết quả','Lý do chấp nhận','Cách hiểu'],[43,15,15,14,12,12,22,35,55],t.soat.map(c=>[c.ten,c.a,c.b,c.tl,c.lo,c.hi,c.kq,c.ld,c.y]));
    sheet('Tổng hợp',['Nhóm','Tên nhóm','Ghi nhận','Bỏ qua','Chưa xử lý','Trước VAT'],[9,45,15,15,15,25],[...S.NHOM,{ma:'PS',ten:'Phát sinh'}].map(n=>{
      const rows=a.flow.all.filter(l=>l.d.nhom===n.ma);
      return [n.ma,n.ten,...['take','skip','pending'].map(c=>rows.filter(l=>l.choice===c).length),a.flow.valid.filter(l=>l.d.nhom===n.ma).reduce((s,l)=>s+l.amount,0)];
    }));
    sheet('Phạm vi',['Mã','Đầu việc','Xử lý','Lý do'],[10,50,28,50],a.flow.skipped.map(l=>[l.id,l.d.ten,'Bỏ qua',l.r?.gc]));
    sheet('Nguồn',['Mã BoQ','Tầng','Tên dòng','Mã nguồn','Công tác','Lượng gốc','ĐVT','KL BoQ','Chi phí trực tiếp','Kiểm tra'],[15,20,40,20,35,14,12,14,20,35],parts.map(s=>[s.outside?'Ngoài mẫu':a.open.includes(s)?'Chưa ghép':s.dest.id,s.zone,s.name,s.ma,s.task,s.q,s.dv,s.kl,s.amount,s.outside||s.reason]));
    sheet('Hồ sơ',['Tên hồ sơ','Trạng thái','Ghi chú'],[55,20,45],S.HOSO.map(h=>[h.ten,ct.hs?.[h.k]?.tt,ct.hs?.[h.k]?.gc]));
    sheet('Khai báo',['Thông tin','Giá trị','Tham chiếu'],[55,22,40],[...S.CAUHOI.map(q=>[q.ten,ct.kb[q.k],q.doc]),...S.SOLIEU.map(k=>[k.ten,ct.so[k.k],k.dv])]);
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));link.download=p.ten+' - BoQ rà soát.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function jump(id,ownerId){
    owner=ownerId;
    state=id?{...clean(),q:id,expanded:id}:{...clean(),tab:'links'};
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
    return '<div class="bqInline"><b>BoQ mẫu</b>'+links.join('')+'</div>';
  }
  function showExtras(id){owner=id;state={...clean(),tab:'extra'}}
  return {open,banner,jump,inline,showExtras};
})();
