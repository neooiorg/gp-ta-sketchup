// Geometry is stored in SI units. No rates or calculated costs are persisted.
window.Measure=(()=>{
  const uid=()=>crypto.randomUUID(), fmt=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:7});
  const labels={b:'Rộng (m)',h:'Cao (m)',l:'Dài (m)',t:'Dày (m)',a:'Diện tích (m²)',v:'Thể tích (m³)',x:'Trừ ô mở (m²)',n:'Số lượng',q:'Khối lượng'};
  const names={col:'Cột BTCT',beam:'Dầm BTCT',floor:'Sàn BTCT',wall:'Tường xây',stair:'Cầu thang BTCT',wood:'Cửa gỗ',al:'Cửa nhôm kính',win:'Cửa sổ nhôm kính'};
  const fields={col:['b','h','l','n'],beam:['b','h','l','n'],floor:['a','t'],wall:['l','h','t','x'],stair:['v'],wood:['b','h','n'],al:['b','h','n'],win:['b','h','n'],manual:['q']};
  const byShape={
    'n × (L × B × H − phần trừ)':'box',
    'n × (L × B − phần trừ)':'area',
    'n × (L − phần trừ)':'length',
    'n × (π × D²/4 × L − phần trừ)':'round',
    'n × (π × D × L − phần trừ)':'pipe',
    'n × khối lượng đơn chiếc':'weight','n × thể tích thực đo':'volume','n':'count'
  };
  Object.assign(labels,{D:'Đường kính (m)',cut:'Phần trừ mỗi cái',u:'Khối lượng đơn chiếc'});
  Object.assign(fields,{box:['n','l','b','h','cut'],area:['n','l','b','cut'],length:['n','l','cut'],round:['n','D','l','cut'],pipe:['n','D','l','cut'],weight:['n','u'],volume:['n','v'],count:['n']});
  function defaults(o){
    const t=o.r.ts,kind=byShape[o.c.bt];
    if(!kind)return null;
    const dim={n:1,l:t.l||t.ld||(t.b&&t.a?t.a:1),b:t.b||t.a||1,h:t.h||1,D:t.d||1,u:1,v:1,cut:0};
    return {kind,d:Object.fromEntries(fields[kind].map(k=>[k,dim[k]]))};
  }
  function rowName(row){
    const {d,kind:k}=row,mm=z=>Math.round(z*1000);
    if(!names[k])return row.name;
    return [names[k],d.t?'dày '+mm(d.t)+' mm':d.b?mm(d.b)+' × '+mm(d.h)+' mm':'',k==='wall'?'· cao '+fmt.format(d.h)+' m':''].filter(Boolean).join(' ');
  }
  function calc(row){
    const {kind:k,d}=row, {b,h,l,n,t,a,x,v,q}=d;
    const product=(...vals)=>vals.map(z=>fmt.format(z)).join(' × ');
    if(k==='count')return [n,String(n),{}];
    if(k==='weight'||k==='volume')return [n*(d.u??v),product(n,d.u??v),{}];
    if('cut' in d){
      const [value,body]={
        box:[l*b*h,product(l,b,h)],area:[l*b,product(l,b)],length:[l,fmt.format(l)],
        round:[Math.PI*d.D*d.D*l/4,`π × ${fmt.format(d.D)}² / 4 × ${fmt.format(l)}`],
        pipe:[Math.PI*d.D*l,`π × ${product(d.D,l)}`]
      }[k];
      return [n*(value-d.cut),`${n} × (${body} − ${fmt.format(d.cut)})`,{}];
    }
    if(k==='col'||k==='beam')return [b*h*l*n,product(b,h,l,n),{b,h,l}];
    if(k==='wall')return [(l*h-x)*t,`(${product(l,h)} − ${fmt.format(x)}) × ${fmt.format(t)}`,{h:t}];
    if(k==='floor')return [a*t,product(a,t),{h:t}];
    if(k==='stair')return [v,fmt.format(v)+' m³ bê tông',{}];
    if(k==='manual')return [q,fmt.format(q),{}];
    return [n,`${n} cái · ${product(b,h)} m mỗi cửa`,{r:b,c:h}];
  }
  function collect(parts,kv,KQ){
    const rows=new Map(),skip=[];
    for(const {id,name,kind:k,d,zone=kv,note=''} of parts){
      if(!fields[k]||!fields[k].every(i=>Number.isFinite(d[i])&&(i==='x'?d[i]>=0:d[i]>0))||!(calc({kind:k,d})[0]>0)){skip.push(name||String(id));continue}
      const {b,h,t}=d, dim=k==='col'||k==='beam'?{b,h}:k==='floor'||k==='wall'?{h:t}:{};
      const codes={col:[51,55],beam:[61,65],floor:[71,75],wall:[151,155],stair:[86,86],wood:[182,182],al:[183,183],win:[186,186]};
      const [start,end]=codes[k], codeOf=i=>'GPTA-'+(i>=151?'ARC-':'STR-')+String(i).padStart(3,'0');
      let code=codeOf(start),dist=Infinity;
      for(let i=start;i<=end;i++){
        const c=KQ.get(codeOf(i))?.c;if(!c)continue;
        const diff=Object.keys(dim).reduce((s,x)=>s+Math.abs(dim[x]-c.ts[x]),0);
        if(diff<dist){dist=diff;code=c.id}
      }
      const key=JSON.stringify([zone,k,{...d,n:undefined,...(k==='floor'?{a:undefined}:k==='wall'?{l:undefined,x:undefined}:{})},note]);
      const old=rows.get(key);
      if(old){
        old.ids.push(id);
        if(k==='floor')old.d.a+=d.a;
        else if(k==='wall'){old.d.l+=d.l;old.d.x+=d.x}
        else if(k==='stair')old.d.v+=d.v;
        else old.d.n++;
        continue
      }
      const mm=z=>Math.round(z*1000);
      const size=t?`dày ${mm(t)} mm`:b?`${mm(b)} × ${mm(h)} mm`:'';
      const hint={wall:'Kiểm tra loại gạch và ô mở. Chưa tính trát.',wood:'Kiểm tra loại gỗ.',win:'Kiểm tra kiểu mở cửa.',stair:'Kiểm tra kiểu thang và ván khuôn.',col:'Kiểm tra mác bê tông và hàm lượng thép.',beam:'Kiểm tra phần giao sàn.',floor:'Kiểm tra mác bê tông và hàm lượng thép.'};
      rows.set(key,{id:uid(),ids:[id],zone,code,kind:k,d:{...d},dv:['wood','al','win'].includes(k)?'cái':'m³',
        name:(names[k]+' '+size+(k==='wall'?' · cao '+fmt.format(h)+' m':'')).trim(),
        note:[dist>1e-6?'Mẫu gần nhất, cần xác nhận quy cách.':'',hint[k],note].filter(Boolean).join(' '),pending:dist>1e-6});
    }
    return {rows:[...rows.values()],skip};
  }
  function aisu(meta,kv,KQ){
    const parts=[];
    for(const [id,name] of new Map(meta.parts.map(([name,,,,pid])=>[String(pid),name]))){
      const p=meta.bim?.[id]||{},mm=x=>Number(x)/1000;
      let kind,d;
      if(p.type==='column'){kind='col';d={b:mm(p.b),h:mm(p.d),l:mm(p.height),n:1}}
      else if(p.type==='beam'){kind='beam';d={b:mm(p.b),h:mm(p.d??p.height),l:mm(p.length),n:1}}
      else if(p.type==='slab'){kind='floor';d={a:p.area/1e6,t:mm(p.thickness)}}
      else if(p.type==='wall'){kind='wall';d={l:mm(p.length),h:mm(p.height),t:mm(p.thickness),x:0}}
      else if(p.type==='stair'){kind='stair';d={v:p.rc_vol*.0254**3}}
      else if(p.cg_w_phubi||p.cnk_w_phubi){kind=p.cg_w_phubi?'wood':p.cnk_nhom==='cua_so'?'win':'al';d={b:mm(p.cg_w_phubi||p.cnk_w_phubi),h:mm(p.cg_h_phubi||p.cnk_h_phubi),n:1}}
      parts.push({id,name,kind,d});
    }
    return collect(parts,kv,KQ);
  }
  function other(m,kv,KQ){
    const T=kv.map(kv=>({kv,h:3.6})),g=MH.xepTang(m,{T,kv,mong:kv[0].id,mai:kv.at(-1).id,cao:MH.doanCaoDo(m,T),loai:{},nhan:{}});
    return collect(g.map(({id,loai,kv:zone,ten:name,d:s,G})=>{
      let kind,d;
      if(loai==='cot'){kind='col';d={b:s.b,h:s.a,l:s.h,n:1}}
      if(loai==='dam'){kind='beam';d={b:s.b,h:s.h,l:s.L,n:1}}
      if(/^(san|nen-tret)$/.test(loai)){kind='floor';d={a:s.S,t:s.t||s.h}}
      if(loai==='tuong'){kind='wall';d={l:s.L,h:s.h,t:s.t,x:s.tru||0}}
      if(/^cua-/.test(loai)){kind=loai.includes('so')?'win':loai.includes('go')?'wood':'al';d={b:s.b,h:s.h,n:1}}
      return {id,name,kind,d,zone,note:G.join(', ')};
    }),kv[0].id,KQ);
  }
  function price(row,{KQ,S,L}){
    const [qty,formula,ts]=calc(row),o=KQ.get(row.code);
    if(!o||o.c.dv!==row.dv)return {row,qty,formula,reason:'Cần chọn lại mẫu GP–TA'};
    const edit=S.sua[row.code]||{};
    if(!row.ids&&row.kind!=='manual'){
      const {l,b,h,D}=row.d,t=o.r.ts;
      for(const [key,value] of Object.entries({l,b,h,d:D,a:t.b?l:b}))if(value&&key in t)ts[key]=value;
    }
    const r=row.kind==='manual'?o.r:L.tinh(o.c,{...edit,ts:{...edit.ts,...ts}},S);
    const reason=[...r.loi,r.thieu.size?'Thiếu giá '+[...r.thieu].join(', '):'',row.pending?'Chờ xác nhận mẫu':''].filter(Boolean).join(' · ')||(!r.du?'Chưa có đơn giá':'');
    const ban=reason?null:L.ban(r.T,S.pg);
    return {row,o,r,qty,formula,reason,ban,total:ban?L.ban(r.T*qty,S.pg):null};
  }
  return {uid,defaults,rowName,fmt:x=>fmt.format(x),labels,fields,calc,aisu,other,price};
})();
