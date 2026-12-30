// Client-facing values only. The bill remains the source of quantities and rates.
window.Quote=(()=>{
  const money=n=>Math.round(n).toLocaleString('en-US');
  const qty=n=>n.toLocaleString('en-US',{minimumFractionDigits:4,maximumFractionDigits:n>0&&n<.0001?8:4});
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const digits='không một hai ba bốn năm sáu bảy tám chín'.split(' ');
  function words(amount){
    const groups=[];
    for(let n=Math.round(amount);n>0;n=Math.floor(n/1000))groups.push(n%1000);
    const result=[];
    for(let i=groups.length-1;i>=0;i--){
      if(!groups[i])continue;
      const a=Math.floor(groups[i]/100),b=Math.floor(groups[i]/10)%10,c=groups[i]%10;
      const text=[];
      if(a||result.length)text.push(digits[a],'trăm');
      if(b>1)text.push(digits[b],'mươi');
      else if(b)text.push('mười');
      else if(c&&text.length)text.push('lẻ');
      if(c)text.push(c===1&&b>1?'mốt':c===5&&b?'lăm':digits[c]);
      if(i%3)text.push(['','nghìn','triệu'][i%3]);
      for(let k=3;k<=i;k+=3)text.push('tỷ');
      result.push(text.join(' '));
    }
    const s=result.join(', ')||'không';
    return s[0].toUpperCase()+s.slice(1)+' đồng./.';
  }
  const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n]||n;
  const letters=n=>n<26?String.fromCharCode(65+n):letters(Math.floor(n/26)-1)+letters(n%26);
  function defaults(p){
    const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    return {ref:'',date,title:'BẢNG BÁO GIÁ THI CÔNG HẠNG MỤC NHÂN CÔNG, VẬT TƯ',name:p.ten,
      scale:p.kv.filter(k=>!k.temporary).map(k=>k.ten).join(' - '),address:'',owner:'',city:'An Giang',signer:'',
      scope:'',work:'Thi công theo bảng khối lượng đính kèm',note:'Nhân công và vật tư',
      terms:'',vat:false,round:'1000',detail:true,appendix:true,extra:[]};
  }
  function summarize(p,g,phase,c,unlinked){
    const sections=new Map(),missing=[];
    let used=0,count=0;
    function add(key,heading,kind,code,label,unit,q,amount,formula){
      if(!sections.has(key))sections.set(key,{heading,blocks:new Map(),amount:0});
      const section=sections.get(key);
      if(!section.blocks.has(kind))section.blocks.set(kind,new Map());
      const tasks=section.blocks.get(kind),id=JSON.stringify([code,label,unit,Math.round(amount/q*100)]);
      if(!tasks.has(id))tasks.set(id,{code,label,unit,q:0,raw:0,parts:[]});
      const task=tasks.get(id);
      task.q+=q;task.raw+=amount;task.parts.push({formula,q});
    }
    for(const z of p.kv)for(const row of p.rows){
      if(row.zone!==z.id)continue;
      const x=Measure.price(row,g),stage=row.phase||phase(x.o);
      if(c.scope&&c.scope!==stage)continue;
      count++;
      const name=row.name||[x.o?.ten,x.o?.c.qc].filter(Boolean).join(' ')||row.code;
      if(!x.total){missing.push(name);continue}
      used++;
      const title=x.o?.ten||'Công tác khác',lines=x.r.ct?.filter(t=>!t.d.bo&&t.r.q>0)||[];
      if(!lines.length){
        add(z.id,z.ten,title,'TT',name,row.dv,x.qty,x.total.truoc,x.formula);
        continue;
      }
      for(const {d,r} of lines){
        const code=r.ma.startsWith('X.')?'TT':r.ma;
        const standard=g.S.DM[r.ma];
        const label=[standard?.ten||g.task(d),g.S.NL[r.vt||standard?.mac]?.ten].filter(Boolean).join(' · ');
        const q=x.qty*r.q;
        const formula=name+' · ('+x.formula+')'+(r.q===1?'':' × '+Measure.fmt(r.q));
        add(z.id,z.ten,title,code,label,g.unit(d)||row.dv,q,g.L.ban(x.qty*r.T,g.S.pg).truoc,formula);
      }
    }
    const groups=[...sections.values()];
    const items=groups.flatMap(s=>[...s.blocks.values()].flatMap(t=>[...t.values()]));
    // Allocate fractional đồng by largest remainder so detail, subtotals and cover reconcile.
    const base=Math.round(items.reduce((n,t)=>n+t.raw,0));
    const delta=base-items.reduce((n,t)=>n+Math.floor(t.raw),0);
    [...items].sort((a,b)=>b.raw%1-a.raw%1).forEach((t,i)=>t.amount=Math.floor(t.raw)+(i<delta?1:0));
    let invalid=false;
    const extra=c.extra.flatMap(e=>{
      const q=Number(String(e.q).replace(',','.')),rate=Number(e.rate),amount=Math.round(q*rate);
      if(!e.name.trim()||!e.unit.trim()||!(q>0&&rate>0&&Number.isSafeInteger(amount)&&amount>0)){invalid=true;return []}
      return [{label:e.name,unit:e.unit,code:'TT',q,raw:q*rate,amount,parts:[{q,formula:e.name+' · '+Measure.fmt(q)}]}];
    });
    if(extra.length)groups.push({heading:'Phát sinh',blocks:new Map([['Công việc phát sinh',new Map(extra.map((e,i)=>[i,e]))]])});
    let n=0;
    for(const s of groups){
      s.amount=0;
      for(const block of s.blocks.values())for(const task of block.values()){
        task.no=++n;s.amount+=task.amount;
      }
    }
    const plus=extra.reduce((a,b)=>a+b.amount,0),net=base+plus,vat=Number(g.S.pg.vat);
    const tax=c.vat?Math.round(net*vat/100):0,step=Number(c.round)||1,total=Math.round((net+tax)/step)*step;
    if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(net))invalid=true;
    return {groups,net,base,plus,vat,tax,total,count,used,missing,unlinked,invalid,n};
  }
  function cover(c,b){
    const [year,month,day]=c.date.split('-');
    const items=[];
    if(b.used||!b.plus)items.push([c.work,b.base,c.note]);
    if(b.plus)items.push(['Công việc phát sinh theo bảng chi tiết',b.plus,'Phát sinh']);
    const pending=[b.missing.length?b.missing.length+' dòng chưa đủ giá hoặc chưa duyệt':'',b.unlinked?b.unlinked+' đối tượng chưa ghi vào bảng bóc toàn công trình':''].filter(Boolean);
    const terms=c.terms.split('\n').map(l=>l.trim()).filter(Boolean);
    const project=[["Dự án",c.name],["Quy mô",c.scale],["Địa chỉ",c.address],["Chủ đầu tư",c.owner]];
    return `<div class="qBrand"><div><img alt="Gia Phú Corp" src="/vendor/gia-phu.jpg"><div class="${c.ref.length>16?'qLongRef':''}">Số: ${esc(c.ref||'…/BGXD/GPC')}</div></div>
      <div><strong>CÔNG TY TƯ VẤN THIẾT KẾ THƯƠNG MẠI DỊCH VỤ</strong><b>GIA PHÚ</b></div></div>
      <h1>${esc(c.title)}</h1>
      <div class="qClient">${project.map(([title,val])=>`<b>${title}:</b><i>: ${esc(val||'……………………………………')}</i>`).join('')}</div>
      <p class="qDear">Công ty Gia Phú trân trọng gửi Quý khách bảng báo giá các hạng mục sau:</p>
      <table class="qSummary"><colgroup><col style="width:9%"><col style="width:53%"><col style="width:21.5%"><col style="width:16.5%"></colgroup>
      <thead><tr><th>STT</th><th>HẠNG MỤC THI CÔNG</th><th>THÀNH TIỀN</th><th>GHI CHÚ</th></tr></thead>
      <tbody>${items.map(([name,value,note],i)=>`<tr class="qPackage"><td class="qc">${roman(i+1)}</td><td>Hạng mục ${i+1}: ${esc(name)}</td><td class="qr"><b>${money(value)}</b></td><td class="qc">${esc(note)}</td></tr>`).join('')}
      <tr class="qSub"><td colspan="2">Tổng giá trị (Chưa bao gồm VAT)</td><td class="qr">${money(b.net)}</td><td></td></tr>
      <tr class="qSub"><td colspan="2">Thuế giá trị gia tăng (VAT ${b.vat}%)</td><td class="qr">${c.vat?money(b.tax):'Chưa bao gồm'}</td><td></td></tr>
      <tr class="qSub"><td colspan="2">Giá trị làm tròn</td><td class="qr">${money(b.total)}</td><td></td></tr>
      <tr class="qFinal"><td colspan="2" class="qc">${pending.length||b.draft?'Tổng giá trị tạm tính':'Tổng giá trị hợp đồng'}</td><td class="qr">${money(b.total)}</td><td>Đồng</td></tr>
      <tr class="qWords"><td colspan="4"><b>Bằng chữ:</b> ${words(b.total)}</td></tr></tbody></table>
      <div class="qNotes">
      ${pending.length?`<p><b>Tạm tính.</b> Chưa bao gồm ${esc(pending.join(' và '))}.</p>`:''}
      ${terms.map(l=>`<p class="${l.startsWith('-')?'':'qBold'}">${esc(l)}</p>`).join('')}
      <p><i>Chúng tôi hy vọng báo giá trên phù hợp với nhu cầu của Quý khách hàng.<br>Trân trọng cảm ơn!</i></p></div>
      <div class="qSign"><div><br><b>CHỦ ĐẦU TƯ</b><br><i>(Ký tên và ghi rõ họ tên)</i></div>
      <div>${esc(c.city)}${c.city?', ':''}ngày ${esc(day||'…')} tháng ${esc(month||'…')} năm ${esc(year||'…')}<br><b>GIÁM ĐỐC</b><br><i>(Ký tên và ghi rõ họ tên)</i><strong>${esc(c.signer)}</strong></div></div>`;
  }
  function tableHeader(c,appendix,first){
    const names=appendix?['STT','MSCV','Tên công việc','ĐV Tính','KL phụ','Khối lượng']:['STT','Mã CV','Tên công việc','Đơn vị','Khối lượng','Đơn giá','Tổng tiền'];
    const widths=appendix?[4.5,9,53.5,8,12,13]:[4.5,9,41.5,8,11,12,14];
    return (first?`<div class="qHeading"><b>${appendix?'BẢNG PHỤ LỤC KHỐI LƯỢNG HẠNG MỤC CÔNG TRÌNH':'BẢNG ĐƠN GIÁ TỔNG HỢP'}</b>
      <div>CÔNG TRÌNH: ${esc(c.name)}${c.owner?' ('+esc(c.owner)+')':''}</div>
      <div>HẠNG MỤC: ${esc(c.work)}</div></div>`:'')+
      `<table class="qLines"><colgroup>${widths.map(w=>'<col style="width:'+w+'%">').join('')}</colgroup><thead><tr>${names.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody></tbody></table>`;
  }
  function rowsFor(c,b,ap){
    const rows=[],cols=ap?6:7;
    const header=(text,cls,id='',sum='')=>`<tr class="${cls}"><td class="qc">${esc(id)}</td><td></td><td>${esc(text)}</td><td colspan="${cols-4}"></td><td class="qr">${sum}</td></tr>`;
    const push=(html,keep=false)=>rows.push({html,keep});
    if(ap)push(`<tr class="qTotals"><td></td><td>HM</td><td>${esc(c.work.toUpperCase())}</td><td colspan="3"></td></tr>`,true);
    push(header('II/ '+c.work,'qBlock'),true);
    b.groups.forEach((s,i)=>{
      push(header('II.'+(i+1)+'/ '+s.heading,'qGroup',letters(i),ap?'':money(s.amount)),true);
      let j=0;
      for(const [title,block] of s.blocks){
        push(header('II.'+(i+1)+'.'+(++j)+'/ '+title+':','qBlock'),true);
        for(const t of block.values()){
          const left=`<td class="qc">${t.no}</td><td>${esc(t.code)}</td><td>${esc(t.label)}</td><td class="qc">${esc(t.unit)}</td>`;
          push(ap?`<tr>${left}<td></td><td class="qr qBlue">${qty(t.q)}</td></tr>`:
            `<tr>${left}<td class="qr">${qty(t.q)}</td><td class="qr">${money(t.raw/t.q)}</td><td class="qr">${money(t.amount)}</td></tr>`,ap);
          if(ap)for(const part of t.parts){
            push(`<tr class="qFormula"><td></td><td></td><td>${esc(part.formula)} = ${qty(part.q)}</td><td></td><td class="qr">${qty(part.q)}</td><td></td></tr>`);
          }
        }
      }
    });
    if(!ap){
      push(header('TỔNG CỘNG ('+b.groups.map((_,i)=>letters(i)).join('+')+')','qTotals','',money(b.net)),true);
      if(c.vat)push(header('VAT '+b.vat+'%','qTotals','',money(b.tax)),true);
      push(header('LÀM TRÒN','qTotals','',money(b.total)));
    }
    return rows;
  }
  function pages(box,c,b){
    const sheets=[];
    box.replaceChildren();
    function page(type){
      const node=document.createElement('article');
      node.className='qPage';node.dataset.section=type;
      box.append(node);sheets.push(node);return node;
    }
    const front=page('Báo giá');
    front.classList.add('qCover');
    front.innerHTML='<div class="qPaper">'+cover(c,b)+'</div>';
    const paper=front.firstElementChild;
    for(let i=0;i<5&&paper.scrollHeight>paper.clientHeight+1;i++)paper.style.fontSize=(10.5-i*.5)+'pt';
    for(const ap of [false,true]){
      if(ap?!c.appendix:!c.detail)continue;
      const rows=rowsFor(c,b,ap);
      if(!b.n)continue;
      const head=tableHeader(c,ap,true),rest=tableHeader(c,ap,false);
      const section=ap?'Phụ lục khối lượng':'Đơn giá tổng hợp';
      const frame=page(section);
      frame.innerHTML='<div class="qPaper">'+head+'</div>';
      const tbody=frame.querySelector('tbody');
      tbody.innerHTML=rows.map(x=>x.html).join('');
      const tr=[...tbody.rows],sizes=tr.map(el=>el.getBoundingClientRect().height);
      const available=frame.firstElementChild.getBoundingClientRect().bottom-tbody.getBoundingClientRect().top-4;
      const next=available+frame.querySelector('.qHeading').getBoundingClientRect().height+13;
      let start=0,no=0;
      while(start<rows.length){
        const cap=no===0?available:next;
        let end=start,h=0;
        while(end<rows.length&&h+sizes[end]<=cap)h+=sizes[end++];
        // Avoid a nearly empty final page. Move complete work items with their calculations.
        if(end<rows.length&&rows.length-end<12){
          let split=end,tail=sizes.slice(end).reduce((sum,v)=>sum+v,0);
          while(split>start+1&&tail<next*.32){
            tail+=sizes[--split];
            if(!rows[split].html.includes('qFormula')&&tail<next*.8)end=split;
          }
        }
        if(end===start)end++;
        const hard=end;
        while(end>start&&rows[end-1].keep)end--;
        if(end===start)end=hard;
        const node=no?page(section):frame;
        if(no)node.innerHTML='<div class="qPaper">'+rest+'</div>';
        node.querySelector('tbody').replaceChildren(...tr.slice(start,end));
        node.insertAdjacentHTML('beforeend','<footer>Trang '+(++no)+'</footer>');
        start=end;
      }
    }
    return sheets;
  }
  const drafts=new Map();
  let unmount;
  function close(){
    unmount?.();unmount=null;
  }
  function open(view,id,p,g,phase,unlinked,save,audit){
    const $=s=>view.querySelector(s);
    const saved=drafts.get(id)||p.quote||{},c=defaults(p);
    for(const k of Object.keys(c)){
      if(k==='extra')continue;
      if(typeof saved[k]===typeof c[k])c[k]=saved[k];
    }
    if(Array.isArray(saved.extra))c.extra=saved.extra.map(e=>Object.fromEntries(['name','unit','q','rate'].map(k=>[k,String(e?.[k]??'')])));
    if(!['1','1000','10000','100000'].includes(c.round))c.round='1000';
    const field=(k,l,n=110,type='text')=>`<label>${l}<input type="${type}" name="${k}" maxlength="${n}" value="${esc(c[k])}"></label>`;
    const check=(k,label)=>`<label class="qCheck"><input type="checkbox" name="${k}" ${c[k]?'checked':''}>${label}</label>`;
    const select=(k,label,options)=>`<label>${label}<select name="${k}">${options.map(([val,t])=>`<option value="${esc(val)}" ${c[k]===val?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
    const text=(k,label,rows,len)=>`<label>${label}<textarea name="${k}" rows="${rows}" maxlength="${len}">${esc(c[k])}</textarea></label>`;
    const phases=[...new Set(p.rows.map(r=>r.phase||phase(g.KQ.get(r.code))))];
    if(c.scope&&!phases.includes(c.scope))phases.push(c.scope);
    view.classList.add('quoting');
    view.innerHTML=`<div class="dau qTop"><div><h1>Báo giá</h1><p class="mut sm">${esc(p.ten)} · Gia Phú Corp · A4</p></div>
      <div class="hang"><span class="mut sm" role="status" id="qStatus">${drafts.has(id)?'Chưa lưu':p.quote?'Đã lưu':'Bản nháp'}</span>
      <button id="qSave">Lưu báo giá</button><button class="ch" id="qPrint">In / Lưu PDF</button></div></div>
      <div class="qLayout"><aside class="qEditor"><div class="qAmounts"></div>
        ${audit?`<a class="bqNotice" href="#soat-sot">Rà soát BoQ · ${audit.count} mục cần xử lý toàn công trình · ${audit.waiting} đầu việc theo định mức →</a>`:''}
      <details open><summary>Thông tin báo giá</summary><div>
        <div class="qPair">${field('ref','Số báo giá',30)}${field('date','Ngày báo giá',10,'date')}</div>
        ${field('name','Dự án',150)}${field('owner','Chủ đầu tư')}${field('address','Địa chỉ',175)}${field('scale','Quy mô',170)}
        <div class="qPair">${field('city','Nơi lập',38)}${field('signer','Người ký',70)}</div></div></details>
      <details open><summary>Hạng mục và giá</summary><div>
        ${select('scope','Lấy khối lượng từ',[['','Cả công trình'],...phases.map(s=>[s,s])])}
        ${text('title','Tiêu đề',2,145)}${text('work','Hạng mục thi công',2,230)}${field('note','Ghi chú',78)}
        ${select('round','Làm tròn đến',[['1','1 đồng'],['1000','1.000 đồng'],['10000','10.000 đồng'],['100000','100.000 đồng']])}
        ${check('vat','Cộng VAT '+Number(g.S.pg.vat)+'% vào báo giá')}</div></details>
      <details><summary>Chi phí phát sinh</summary><div><p class="mut sm">Nhập đơn giá bán trước VAT. Khoản này chỉ tính trong báo giá.</p>
      <div id="qExtras"></div><button id="qAdd">+ Thêm phát sinh</button></div></details>
      <details><summary>Điều khoản và phụ lục</summary><div>
        ${text('terms','Điều khoản, mỗi dòng một ý',7,1150)}
        ${check('detail','Bảng đơn giá tổng hợp')}${check('appendix','Phụ lục khối lượng')}</div></details></aside>
      <div class="qViewer"><div class="qControls">
        <select id="qSection" aria-label="Phần báo giá"></select>
        <div><button id="qPrev" aria-label="Trang trước">‹</button><span id="qIndex"></span><button id="qNext" aria-label="Trang sau">›</button></div></div>
        ${audit?.conflicts.length?'<p class="warn bqConflict">Phạm vi BoQ mâu thuẫn với bảng bóc. Tổng vẫn bao gồm các mã '+esc(audit.conflicts.join(', '))+'. Kiểm tra trước khi gửi.</p>':''}
        <div id="qAlert" role="alert" hidden></div><div class="qDesk"><div class="qFrame"><div class="qStack"></div></div></div>
      </div></div>`;
    const editor=$('.qEditor'),box=$('.qStack'),frame=$('.qFrame'),desk=$('.qDesk'),section=$('#qSection');
    let sheets=[],index=0,timer,invalid=false,disposed=false;
    const extras=()=>{
      $('#qExtras').innerHTML=c.extra.map((x,i)=>`<div class="qExtra"><div class="dau"><b>Phát sinh ${i+1}</b><button data-remove="${i}">Xóa</button></div>
        ${[['name','Tên công việc'],['unit','Đơn vị'],['q','Khối lượng'],['rate','Đơn giá bán (đ)']].map(([k,t])=>`<label>${t}<input data-index="${i}" data-key="${k}" maxlength="${k==='name'?160:16}" value="${esc(x[k])}" ${['q','rate'].includes(k)?'inputmode="decimal"':''}></label>`).join('')}</div>`).join('');
    };
    extras();
    function scale(){
      if(!sheets.length||!desk.clientWidth)return;
      const width=sheets[index].offsetWidth;
      const zoom=Math.min(1,(desk.clientWidth-20)/width);
      box.style.transform='scale('+zoom+')';
      frame.style.width=width*zoom+'px';
      frame.style.height=Math.ceil(sheets[index].offsetHeight*zoom)+'px';
    }
    function show(to){
      if(index!==to)desk.scrollTop=0;
      index=Math.min(Math.max(to,0),sheets.length-1);
      sheets.forEach((node,i)=>node.classList.toggle('qCurrent',i===index));
      $('#qIndex').textContent=(index+1)+' / '+sheets.length;
      $('#qPrev').disabled=!index;
      $('#qNext').disabled=index===sheets.length-1;
      section.value=sheets[index].dataset.section;
      scale();
    }
    function preview(){
      clearTimeout(timer);
      if(disposed)return;
      const b=summarize(p,g,phase,c,unlinked);
      b.draft=!!audit?.count;
      $('.qAmounts').innerHTML=`<div class="dau"><span>Trước VAT</span><b>${money(b.net)} đ</b></div>
        <div class="dau"><span>Tổng báo giá</span><strong>${money(b.total)} đ</strong></div>
        <a href="#boc-khoi-luong">${b.used}/${b.count} dòng đã tính · ${b.n} công việc</a>
        <p class="mut sm">Đơn giá và khối lượng cập nhật theo bảng bóc. Giá hiển thị làm tròn đến đồng.</p>
        ${b.missing.length||unlinked?`<p class="warn">${[b.missing.length?b.missing.length+' dòng chưa tính':'',unlinked?unlinked+' đối tượng chưa ghi vào bảng bóc':''].filter(Boolean).join(' · ')}</p>`:''}`;
      box.classList.add('qMeasuring');box.style.transform='none';
      sheets=pages(box,c,b);
      const over=sheets.findIndex(s=>s.firstElementChild.scrollHeight>s.firstElementChild.clientHeight+1);
      box.classList.remove('qMeasuring');
      const sections=[...new Set(sheets.map(s=>s.dataset.section))];
      section.replaceChildren(...sections.map(s=>new Option(s,s)));
      show(index);
      const msg=b.invalid?'Kiểm tra tên, đơn vị, khối lượng và giá các khoản phát sinh.':
        !c.name.trim()||!c.title.trim()||!c.work.trim()?'Nhập đủ tên dự án, tiêu đề và hạng mục.':
        over!==-1?'Nội dung quá dài ở trang '+(over+1)+'. Hãy rút ngắn phần mô tả hoặc điều khoản.':
        !b.total?'Chưa có giá trị để in. Kiểm tra bảng bóc hoặc bổ sung phát sinh.':'';
      $('#qAlert').hidden=!msg;$('#qAlert').textContent=msg;
      invalid=!!msg;$('#qPrint').disabled=invalid;
    }
    function dirty(){
      drafts.set(id,c);
      $('#qStatus').textContent='Chưa lưu';
      $('#qPrint').disabled=false;
      clearTimeout(timer);timer=setTimeout(preview,240);
    }
    editor.oninput=e=>{
      const el=e.target;
      if(el.dataset.key)c.extra[el.dataset.index][el.dataset.key]=el.value;
      else if(el.name){
        c[el.name]=el.type==='checkbox'?el.checked:el.value;
        if(el.name==='scope'&&(!c.work||c.work===defaults(p).work||phases.includes(c.work))){
          c.work=c.scope||defaults(p).work;editor.querySelector('[name=work]').value=c.work;
        }
      }
      dirty();
    };
    $('#qAdd').onclick=()=>{
      c.extra.push({name:'',unit:'gói',q:'1',rate:''});extras();dirty();
      $('#qExtras .qExtra:last-child input').focus();
    };
    $('#qExtras').onclick=e=>{
      if(e.target.dataset.remove==null)return;
      c.extra.splice(Number(e.target.dataset.remove),1);extras();dirty();
    };
    $('#qPrev').onclick=()=>show(index-1);
    $('#qNext').onclick=()=>show(index+1);
    section.onchange=()=>show(sheets.findIndex(s=>s.dataset.section===section.value));
    $('#qPrint').onclick=async()=>{
      preview();if(invalid)return;
      const logo=box.querySelector('img');
      try{await logo.decode()}catch{g.nhac('Chưa tải được logo Gia Phú. Hãy tải lại trang.');return}
      if(disposed)return;
      const title=document.title;
      document.title=['Báo giá',c.name,c.ref].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]/g,'-');
      try{window.print()}finally{document.title=title}
    };
    $('#qSave').onclick=async()=>{
      const button=$('#qSave');button.disabled=true;editor.inert=true;
      try{
        const copy=structuredClone(c);
        drafts.delete(id);
        await save(copy);
        if(!disposed)$('#qStatus').textContent='Đã lưu';
        g.nhac('Đã lưu báo giá cho '+p.ten+'.');
      }catch(err){
        drafts.set(id,c);
        g.nhac(err.message||'Không lưu được báo giá.');
      }finally{button.disabled=false;editor.inert=false}
    };
    const observer=new ResizeObserver(scale);
    const print=()=>{if(timer)preview()};
    window.addEventListener('beforeprint',print);
    unmount=()=>{
      disposed=true;clearTimeout(timer);observer.disconnect();view.classList.remove('quoting');
      window.removeEventListener('beforeprint',print);
    };
    preview();
    observer.observe(desk);
  }
  return {open,close,words,summarize,defaults};
})();
