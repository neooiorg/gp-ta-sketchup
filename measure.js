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
    for(const {id,name,kind:k,d,zone=kv,note='',partition,review=false,original,bim} of parts){
      if(!fields[k]||!fields[k].every(i=>Number.isFinite(d[i])&&(i==='x'?d[i]>=0:d[i]>0))||!(calc({kind:k,d})[0]>0)){skip.push(issue(name||String(id),original!=null?id:null,zone,original??name??String(id),bim));continue}
      const {b,h,t}=d, dim=k==='col'||k==='beam'?{b,h}:k==='floor'||k==='wall'?{h:t}:{};
      const codes={col:[51,55],beam:[61,review?70:65],floor:[71,75],wall:[151,155],stair:[86,86],wood:[182,182],al:[183,183],win:[186,186]};
      const [start,end]=codes[k], codeOf=i=>'GPTA-'+(i>=151?'ARC-':'STR-')+String(i).padStart(3,'0');
      let code=codeOf(start),dist=Infinity;
      for(let i=start;i<=end;i++){
        const c=KQ.get(codeOf(i))?.c;if(!c)continue;
        const diff=Object.keys(dim).reduce((s,x)=>s+Math.abs(dim[x]-c.ts[x]),0);
        if(diff<dist){dist=diff;code=c.id}
      }
      const key=JSON.stringify([zone,k,{...d,n:undefined,...(k==='floor'?{a:undefined}:k==='wall'?{l:undefined,x:undefined}:{})},note,partition]);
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
        note:[dist>1e-6?'Mẫu gần nhất, cần xác nhận quy cách.':'',hint[k],note].filter(Boolean).join(' '),pending:review||dist>1e-6});
    }
    return {rows:[...rows.values()],skip};
  }
  const clean=x=>String(x??'').normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
  const levelKey=x=>clean(x).replace(/^tang (tret|ham|mai)/,'$1');
  // Only create levels actually used by this scene. Saved templates can contain unused floors.
  function levels(meta,zones=[],{file='',fallback}={}){
    const layout=new Map((meta.levels||[]).map(l=>[String(l.id),l]));
    const byName=new Map([...layout.values()].map(l=>[levelKey(l.name),l]));
    const groups=new Map(),byId=new Map(),untagged=[];
    const filename=' '+clean(file)+' ';
    const named=zones.find(k=>filename.includes(' '+clean(k.ten)+' '));
    for(const id of new Set(meta.parts.map(t=>String(t[4])))){
      const p=meta.bim?.[id]||{},ref=layout.get(String(p.level_id));
      const ten=String(p.level||ref?.name||p.level_id||'').trim();
      if(!ten){untagged.push([id,p]);continue}
      const key=levelKey(ten);
      if(!groups.has(key))groups.set(key,{ten,ids:[],heights:new Map()});
      const bucket=groups.get(key);
      bucket.ids.push(id);
      const matched=ref&&levelKey(ref.name)===key?ref:byName.get(key);
      if(matched)bucket.z=matched.z;
      const z=p.type==='slab'?p.top_z:p.base_z;
      if(Number.isFinite(z)){
        const mm=Math.round(z);
        bucket.heights.set(mm,(bucket.heights.get(mm)||0)+1);
      }
    }
    // A scene can contain only doors, with no labelled walls to anchor them.
    if(!groups.size){
      const ordered=[...layout.values()].filter(l=>l.name&&Number.isFinite(l.z)).sort((a,b)=>a.z-b.z);
      for(const [,p] of untagged){
        const z=p.z_mm??p.base_z??p.top_z;
        if(!ordered.length||!Number.isFinite(z))continue;
        const level=ordered.findLast(l=>l.z<=z+100)||ordered[0];
        groups.set(levelKey(level.name),{ten:level.name,z:level.z,ids:[]});
      }
    }
    for(const [key,b] of groups){
      if(!Number.isFinite(b.z))b.z=[...b.heights].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0];
      // Some single-storey exports label the only floor “Tầng 1” despite the filename “Lầu 1”.
      const alias=groups.size===1&&named&&key.replace(/^tang /,'lau ')===levelKey(named.ten)?named:null;
      b.zone=zones.find(k=>levelKey(k.ten)===key)||alias||{id:uid(),ten:b.ten};
      for(const id of b.ids)byId.set(id,{zone:b.zone.id,ten:b.zone.ten});
    }
    const sorted=[...groups.values()].sort((a,b)=>(a.z??Infinity)-(b.z??Infinity)||a.ten.localeCompare(b.ten,'vi',{numeric:true}));
    const kv=sorted.map(b=>b.zone);
    for(const k of zones)if(!kv.includes(k))kv.push(k);
    const safe=zones.find(k=>k.id===fallback)||named||zones[0]||kv[0];
    const known=sorted.filter(b=>Number.isFinite(b.z));
    for(const [id,p] of untagged){
      const z=p.z_mm??p.base_z??p.top_z;
      // A door frame may start just below the finished slab.
      const match=Number.isFinite(z)&&known.length?(known.findLast(b=>b.z<=z+100)||known[0]).zone:null;
      const k=match||safe;
      byId.set(id,{zone:k?.id,ten:k?.ten,estimated:match?'Ước tính tầng theo cao độ. Kiểm tra lại tầng.':'Thiếu nhãn tầng, dùng khu vực dự phòng.'});
    }
    return {kv,byId};
  }
  // Retain confirmed templates only for complete, unchanged groups of SketchUp persistent IDs.
  function retainEdits(rows,prior){
    const lookup=new Map(rows.flatMap(r=>r.ids.map(id=>[id,r])));
    let kept=0;
    for(const old of prior){
      const split=[...new Set(old.ids.map(id=>lookup.get(String(id))))];
      if(!split.length||split.some(r=>!r||r.kind!==old.kind)||split.reduce((s,r)=>s+r.ids.length,0)!==old.ids.length)continue;
      const source=old.sourceD||old.d;
      const sumKey={wall:'l',floor:'a',stair:'v'}[old.kind]||'n';
      const same=(a,b)=>Math.abs(a-b)<1e-7;
      if(!same(split.reduce((s,r)=>s+r.d[sumKey],0),source[sumKey])||
         split.some(r=>Object.keys(r.d).some(k=>k!==sumKey&&!same(r.d[k],source[k]))))continue;
      if(split.length>1&&Object.keys(source).some(k=>!same(source[k],old.d[k])))continue;
      split.forEach((r,i)=>{
        if(!i)r.id=old.id;
        if(old.boqMap)r.boqMap={...old.boqMap};
        if(old.boqReason)r.boqReason={...old.boqReason};
        r.sourceD={...r.d};
        if(split.length===1)r.d={...old.d};
        Object.assign(r,{edited:true,code:old.code,phase:old.phase,pending:old.pending,name:rowName(r)});
        if(old.manualZone){r.zone=old.zone;r.manualZone=true}
      });
      kept++;
    }
    return kept;
  }
  // Keep a stable link to the original object, even when names repeat.
  function issue(label,id,zone,name,p={}){
    const type=p.stair_type==='ramp'||/^ramp\b/i.test(name)?'ramp':p.type||
      (/^lam\s/i.test(name)?'lam_chan_nang':/^ngói:/i.test(name)?'ngoi_mai':/^mái /i.test(name)?'roof':/^cầu thang/i.test(name)?'stair':'other');
    let q,dv,detail='',note='';
    if(type==='lam_chan_nang'){
      dv='m';q=p.lam_total_mm/1000;
      const count=p.lam_count||name.match(/(\d+)\s*thanh/i)?.[1];
      detail=count?count+' thanh':'';
      note='Kiểm tra vật liệu lam. Nếu chọn mẫu tính theo m², nhập riêng diện tích phủ.';
    }else if(type==='ngoi_mai'){
      dv='viên';q=p.tile_buy||Number(name.match(/(\d+)\s*viên/i)?.[1]);
      detail=p.tile_buy?'AISu · Số viên cần mua':q?'Theo tên đối tượng':'';
      note='Số viên mua đã xét phần cắt và tận dụng. Kiểm tra vật tư có nằm trong giá lợp mái chưa.';
    }else if(type==='roof'){
      dv='m²';q=p.area/1e6;detail=p.vat_lieu_ten||'Diện tích mặt dốc';
      note='Kiểm tra lớp mái và phạm vi công việc. Khi tính riêng tiền ngói, chỉ nhập chi phí còn lại.';
    }else if(type==='ramp'||type==='stair'){
      dv='m³';detail=type==='ramp'?'Ramp dốc':p.steps?p.steps+' bậc':'Cầu thang';
      note='Chưa có thể tích bê tông AISu. Tách phần hoàn thiện trước khi xác nhận.';
    }else note='Chọn đơn vị và nhập khối lượng đã kiểm tra.';
    return {label,id,zone,name,type,dv,detail,note,q:Number.isFinite(q)&&q>0?q:null};
  }
  function issues(p){
    return (p.skip||[]).map((entry,index)=>{
      if(typeof entry!=='string')return entry;
      const z=p.kv.find(k=>entry.startsWith(k.ten+' · '));
      const name=(z?entry.slice(z.ten.length+3):entry).replace(/ · Thiếu thể tích bê tông$/,'');
      return {...issue(entry,null,z?.id,name),legacy:index};
    });
  }
  // Only a single closed, consistently wound shell may suggest ramp volume.
  function rampVolume(a){
    if(!a.length||a.length%9||a.length>180000)return null;
    const edges=new Map(),vertices=new Set(),faces=[];
    for(let i=0;i<a.length;i+=9){
      const points=[i,i+3,i+6].map(j=>[a[j]-a[0],a[j+1]-a[1],a[j+2]-a[2]]);
      const [x,y,z]=points,keys=points.map(v=>v.join(','));
      const face={adj:[],v:x[0]*(y[1]*z[2]-y[2]*z[1])+x[1]*(y[2]*z[0]-y[0]*z[2])+x[2]*(y[0]*z[1]-y[1]*z[0])};
      faces.push(face);
      for(let k=0;k<3;k++){
        const u=keys[k],v=keys[(k+1)%3],edge=u<v?u+'|'+v:v+'|'+u;
        if(u===v||edges.get(edge)===null)return null;
        vertices.add(u);
        const other=edges.get(edge);
        if(!other)edges.set(edge,{face,u});
        else{
          const sign=other.u===u?-1:1;
          face.adj.push([other.face,sign]);other.face.adj.push([face,sign]);
          edges.set(edge,null);
        }
      }
    }
    if(vertices.size-edges.size+faces.length!==2)return null;
    // Earcut orients faces in projection. Orient neighbouring triangles consistently in 3D.
    let sum=0;
    faces[0].sign=1;
    const queue=[faces[0]];
    for(const face of queue){
      if(face.adj.length!==3)return null;
      sum+=face.sign*face.v;
      for(const [next,d] of face.adj){
        const sign=face.sign*d;
        if(next.sign&&next.sign!==sign)return null;
        if(!next.sign){next.sign=sign;queue.push(next)}
      }
    }
    if(queue.length!==faces.length)return null;
    return Math.round(Math.abs(sum)/6*1e4)/1e4||null;
  }
  function enrich(skip,{meta,len,data}){
    const ramps=new Map(skip.filter(k=>k.type==='ramp'&&k.id).map(k=>[k.id,k]));
    if(!ramps.size)return;
    let off=len+4;
    const pieces=new Map();
    for(const [,,count,rgba,pid] of meta.parts){
      const item=ramps.get(String(pid));
      if(item&&rgba)pieces.set(item,pieces.has(item)?null:new Float32Array(data,off,count*3));
      off+=count*12;
    }
    for(const [k,arr] of pieces){
      const v=arr&&rampVolume(arr);
      if(v){k.q=v;k.detail='Ước tính từ khối kín';k.note='Thể tích hình học của ramp. Xác nhận đây là phần bê tông và chưa gồm lớp hoàn thiện.'}
    }
  }
  function matchIssues(p,packet){
    const fresh=aisu(packet.meta,p.kv,new Map(),{file:p.file}).skip;
    enrich(fresh,packet);
    const byLabel=new Map();
    for(const item of fresh){
      if(!byLabel.has(item.label))byLabel.set(item.label,[]);
      byLabel.get(item.label).push(item);
    }
    const result=issues(p).map(old=>{
      const list=byLabel.get(old.label)||[];
      const i=old.id?list.findIndex(x=>x.id===old.id):0;
      const item=i>=0&&list.splice(i,1)[0];
      if(!item)throw Error('Đối tượng không khớp với cảnh đã bóc. Kiểm tra lại phiên bản SKP.');
      return item;
    });
    if(result.length!==fresh.length)throw Error('Số đối tượng cần kiểm tra đã thay đổi. Hãy chọn đúng phiên bản SKP.');
    return result;
  }
  function aisu(meta,zones=[],KQ,options={}){
    const {kv,byId}=levels(meta,zones,options);
    const prior=(options.previous||[]).filter(r=>r.ids&&r.edited);
    const partitions=new Map(prior.flatMap(r=>r.ids.map(id=>[String(id),r.id])));
    const parts=[];
    for(const [id,name] of new Map(meta.parts.map(([name,,,,pid])=>[String(pid),name]))){
      const p=meta.bim?.[id]||{},mm=x=>Number(x)/1000;
      let kind,d;
      if(p.type==='column'){kind='col';d={b:mm(p.b),h:mm(p.d),l:mm(p.height),n:1}}
      else if(p.type==='beam'){kind='beam';d={b:mm(p.b),h:mm(p.h??p.d??p.height),l:mm(p.length),n:1}}
      else if(p.type==='slab'){kind='floor';d={a:p.area/1e6,t:mm(p.thickness)}}
      else if(p.type==='wall'){kind='wall';d={l:mm(p.length),h:mm(p.height),t:mm(p.thickness),x:0}}
      else if(p.type==='stair'){kind='stair';d={v:p.rc_vol*.0254**3}}
      else if(p.cg_w_phubi||p.cnk_w_phubi){kind=p.cg_w_phubi?'wood':p.cnk_nhom==='cua_so'?'win':'al';d={b:mm(p.cg_w_phubi||p.cnk_w_phubi),h:mm(p.cg_h_phubi||p.cnk_h_phubi),n:1}}
      const {zone,ten,estimated}=byId.get(id);
      const review=kind==='beam';
      const note=[estimated,review?'Xác nhận dầm chính hoặc dầm phụ trước khi tính giá.':''].filter(Boolean).join(' ');
      const reason=p.type==='stair'&&!d.v?' · Thiếu thể tích bê tông':'';
      parts.push({id,original:name,bim:p,name:(ten?ten+' · ':'')+name+reason,kind,d,zone,note,partition:partitions.get(id),review});
    }
    const {rows,skip}=collect(parts,kv[0]?.id,KQ);
    const kept=retainEdits(rows,prior);
    return {rows,skip,kv,kept};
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
    if((row.issueKey||row.boqId)&&row.direct){
      const T=row.unitCost;
      if(!Number.isFinite(T)||T<=0)return {row,qty,formula,reason:'Thiếu đơn giá'};
      return {row,qty,formula,r:{T},ban:L.ban(T,S.pg),total:L.ban(T*qty,S.pg)};
    }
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
  return {uid,defaults,rowName,fmt:x=>fmt.format(x),labels,fields,calc,levels,aisu,other,price,issues,enrich,matchIssues};
})();
