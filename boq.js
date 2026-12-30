// Derived on every project or rate change. Only decisions and added bill rows are saved.
window.Boq=(()=>{
  const S=BoqSource, byId=new Map(S.DONG.map(d=>[d.id,d]));
  const families={'FND-008':'da-kieng','STR-013':'dam','STR-014':'dam','STR-015':'san','STR-016':'san',
    'STR-018':'cau-thang','ARC-038':'cua-nhom','ARC-039':'lan-can','FIN-044':'op-tuong',
    'PLB-062':'cap-nuoc','PLB-064':'thoat-nuoc','INF-087':'ho-ga'};
  const isRoof=s=>/^(?:tầng\s+)?(?:mái|sân thượng)(?:\s|$)/i.test(s.trim());
  function route(f,x,ma,row){
    if(row.boqId)return row.boqId;
    if(row.direct)return null;
    // GP–TA also uses the same wall code for several thicknesses.
    if(/^ARC-03[123]$/.test(f)&&ma.startsWith('AE.')){
      const mm=Math.round(1000*row.d.t);
      if(mm)return mm===100?'G01':mm===200?'G02':null;
    }
    if(f==='ARC-038'&&ma==='*')return 'O04';
    if(f==='ARC-037'&&ma==='*')return /wc|vệ sinh/i.test(x.n)?'O03':/phòng/i.test(x.n)?'O02':/chính/i.test(x.n)?'O01':null;
    if(/^FND-00[1-4]$/.test(f)&&ma.startsWith('AF.212'))return 'C06';
    if(f==='FND-009'&&ma.startsWith('AF.211'))return 'C05';
    if(f==='FIN-047'&&x.m&&ma.startsWith('AK.921'))return 'I03';
    if(f==='STL-026'||f.startsWith('INF-')&&f!=='INF-087')return null;
    return S.dichCua(x,ma).d;
  }
  function toUnit(s,unit){
    if(s.dv===unit)return s.q;
    if(['wood','win','al'].includes(s.row.kind)&&unit==='m²'&&s.key==='*'){
      const {b,h,n}=s.row.d;return b*h*n;
    }
    if(['bộ','cái','bể'].includes(unit)&&['bộ','cái','bể'].includes(s.dv))return s.q;
    return null;
  }
  const originNames={model:'KL Model',template:'Chỉ có trong mẫu',imported:'BoQ nhập',manual:'Nhập tay',fixed:'Chốt tay',mixed:'Nhiều nguồn'};
  function rowOrigin(row,p){
    if(row.boqId){
      // Older backups predate the source marker. Their import zone and journal identify the rows.
      if(row.boqOrigin==='manual')return 'manual';
      const imported=row.boqOrigin==='json'||p.boq?.source?.nhatky?.[row.boqId]||
        p.kv.some(z=>z.id===row.zone&&z.ten==='BoQ nhập từ JSON');
      return imported?'imported':'manual';
    }
    return row.ids?.length&&!row.issueKey?'model':'manual';
  }
  function quantityOrigin(parts){
    const kinds=new Set(parts.filter(s=>s.kl>0&&!s.costOnly).map(s=>s.origin));
    return kinds.size>1?'mixed':kinds.values().next().value||'template';
  }
  function collect(p,g){
    const parts=[],zones=new Map(p.kv.map(z=>[z.id,z.ten]));
    for(const row of p.rows){
      const {o,r,qty,total,reason}=Measure.price(row,g),zone=zones.get(row.zone)||'';
      const f=o?.c.f?.replace(/^F-/,'')||'',name=row.name||[o?.ten,o?.c.qc].filter(Boolean).join(' ')||row.code;
      const x={n:name,t:o?.ten||'',k:families[f]||'',m:f==='STR-016'||isRoof(zone)};
      const origin=rowOrigin(row,p);
      function push(key,ma,task,q,dv,amount){
        const s={row,zone,name,key,ma,task,q,dv,origin,amount:total?amount:null,reason};
        const auto=route(f,x,ma,row);
        const pick=row.boqMap?.[key]||auto;
        s.costOnly=typeof pick==='string'&&pick.startsWith('+');
        s.dest=byId.get(s.costOnly?pick.slice(1):pick);
        s.kl=s.costOnly?0:s.dest?toUnit(s,s.dest.dvt):null;
        s.auto=auto;parts.push(s);
      }
      const lines=r?.ct?.filter(t=>!t.d.bo&&t.r.q>0)||[];
      if(!lines.length||row.direct||f==='ARC-037'||S.dichCua(x,lines[0].r.ma).ca){
        push('*','*',name,qty,row.dv,qty*r?.T);
      }else for(const {r:t,d} of lines){
        push((d.m||d.w)+'|'+t.ma,t.ma,g.task(d),t.q*qty,g.unit(d),qty*t.T);
      }
    }
    return parts;
  }
  function analyze(p,g){
    const b=p.boq||{},auto={},levels=new Set(),parts=collect(p,g);
    let area=0;
    for(const z of p.kv){
      const rows=p.rows.filter(r=>r.zone===z.id&&!r.boqId);
      if(!rows.length)continue;
      if(!isRoof(z.ten))for(const r of rows)if(r.kind==='floor'&&g.KQ.get(r.code)?.c.f!=='F-STR-016')area+=r.d.a;
      if(z.temporary)continue;
      if(/hầm/i.test(z.ten))auto.ham='Có';
      if(!isRoof(z.ten)){
        levels.add(z.id);
      }
    }
    if(p.rows.some(r=>r.kind==='stair')||levels.size>=2&&p.kv.some(z=>/lầu|tầng\s*[2-9]/i.test(z.ten)))auto.lau='Có';
    const records={},open=[],outside=[],links={},mapped=new Map();
    const positive=new Set(parts.filter(s=>s.dest&&s.kl>0).map(s=>s.dest.id));
    for(const s of parts){
      const id=s.dest?.id;
      if(s.row.boqMap?.[s.key]==='-'&&s.row.boqReason?.[s.key]){
        s.outside=s.row.boqReason[s.key];outside.push(s);continue;
      }
      if(!id||!positive.has(id)||!(s.kl>0||s.costOnly)){open.push(s);continue}
      (links[id]??=[]).push(s);
      if(!mapped.has(s.row.id))mapped.set(s.row.id,new Set());
      mapped.get(s.row.id).add(id);
      if(['E13','E14','E15'].includes(id)&&!s.row.boqId)auto.maibang='Có';
      if(['E04','E05','E06'].includes(id))auto.vach='Có';
      if(id==='B04'){auto.coc='Có';auto.ep='Có'}
    }
    const kb={...auto},so={},suggest={};
    if(area>0)suggest.gfa=+area.toFixed(4);
    if(levels.size)suggest.tang=levels.size;
    for(const q of S.CAUHOI)if(b.kb?.[q.k])kb[q.k]=b.kb[q.k];
    for(const k of S.SOLIEU)so[k.k]=b.so?.[k.k]??suggest[k.k]??null;
    const ct={hs:b.hs,kb,so,kiemgia:b.kiemgia!==false,sc:{}},checks={},conflicts=[],estimates=[];
    for(const d of S.DONG){
      const id=d.id,src=links[id]||[],r=records[id]={xl:b.notes?.[id]?.xl,gc:b.notes?.[id]?.gc,src};
      if(src.length){
        r.kl=src.reduce((a,v)=>a+v.kl,0);
        if(src.every(v=>Number.isFinite(v.amount))){
          r.amount=src.reduce((a,v)=>a+v.amount,0);
          if(r.amount>0)r.dg=r.amount/r.kl;
        }
        if((/thép|ván khuôn/i.test(d.ten))&&src.some(v=>v.key!=='*')){
          r.estimated=true;
          r.key=JSON.stringify(src.map(s=>[s.row.id,s.row.zone,s.row.code,s.key,s.kl,s.amount]));
          r.confirmed=b.approved?.[id]===r.key;
          if(!r.confirmed)estimates.push(id);
        }

      }
    }
    // Keep measured quantities immutable. Replacements are separate project decisions.
    for(const d of S.DONG){
      const r=records[d.id],choice=b.choices?.[d.id],fixed=b.adjust?.[d.id];
      r.choice=['take','skip','pending'].includes(choice)?choice:r.xl?'skip':'pending';
      r.original=r.kl;r.originalRate=r.dg;
      r.sourceOrigin=quantityOrigin(r.src);
      if(Number.isFinite(fixed?.qty)&&fixed.qty>0){r.fixed=fixed.qty;r.kl=fixed.qty}
      if(Number.isFinite(fixed?.rate)&&fixed.rate>0){r.rate=fixed.rate;r.dg=fixed.rate}
      r.origin=r.fixed?'fixed':r.sourceOrigin;
      if(r.fixed||r.rate)r.amount=r.kl&&r.dg?r.kl*r.dg:undefined;
      r.memo=typeof fixed?.memo==='string'?fixed.memo:'';
      if(r.choice!=='skip'&&choice)r.xl='';
    }
    // Keep pending measurements in the model checks, exclude explicitly skipped work.
    const rec=id=>records[id],review=id=>rec(id).choice==='skip'?{xl:rec(id).xl||'Bỏ qua',gc:rec(id).gc||'Bỏ qua'}:rec(id);

    const first=S.tongHop(S.DONG,review,ct,b.ng);
    for(const c of first.soat){
      const key=JSON.stringify([c.a,c.b,c.lo,c.hi]);
      checks[c.k]=key;
      if(b.sc?.[c.k]?.key===key)ct.sc[c.k]=b.sc[c.k].text;
    }
    const t=S.tongHop(S.DONG,review,ct,b.ng);
    for(const d of S.DONG){
      const r=rec(d.id);
      r.status=r.choice==='skip'?'Bỏ qua':S.trangThai(d,r,ct);
      if(r.status==='KIỂM LẠI'||r.choice==='take'&&!S.canBoc(d,ct))conflicts.push(d.id);
    }
    const waiting=estimates.filter(id=>rec(id).status==='Đủ').length;
    const count=t.ton+t.scTon+open.length+waiting;
    return {p,b,ct,auto,suggest,records,t,checks,open,outside,parts,mapped,count,conflicts,estimates,waiting,matched:Object.keys(links).length};
  }
  return {analyze,toUnit,byId,rowOrigin,originNames};
})();

window.Boq.manual=(id,q,unitCost,zone,note='')=>{
  const d=Boq.byId.get(id);
  if(!d||!(q>0&&Number.isFinite(q))||unitCost!=null&&(!(unitCost>0)||!Number.isSafeInteger(Math.round(unitCost*q))))throw Error('Kiểm tra khối lượng và đơn giá.');
  return {id:Measure.uid(),boqId:id,boqOrigin:'manual',code:'BoQ-'+id,kind:'manual',direct:true,d:{q},unitCost,zone,dv:d.dvt,name:d.ten,note,
    phase:d.gd==='1. Cọc'?'Phần cọc':d.gd==='3. Hoàn thiện'?'Hoàn thiện cơ bản':'Phần thô'};
};
window.Boq.restore=source=>{
  const S=BoqSource,c=source?.thongtin,ds=source?.dong,zone=Measure.uid();
  if(!c?.ten||!ds||Object.keys(ds).some(id=>!Boq.byId.has(id)))throw Error('Không khớp mẫu 265 đầu việc.');
  const b={kb:{},so:{},hs:{},notes:{},sc:{},kiemgia:c.kiemgia!==false};
  const rows=[],text=s=>String(s||'').slice(0,2000);
  for(const {k} of S.CAUHOI)if(['Có','Không','Chưa rõ'].includes(c.kb?.[k]))b.kb[k]=c.kb[k];
  for(const {k} of S.SOLIEU)if(Number.isFinite(c.so?.[k]))b.so[k]=c.so[k];
  for(const {k} of S.HOSO)if(c.hs?.[k])b.hs[k]={tt:text(c.hs[k].tt),gc:text(c.hs[k].gc)};
  for(const [id,r] of Object.entries(ds)){
    if(r.kl!=null)rows.push({...Boq.manual(id,r.kl,r.dg??null,zone,text(r.nk?.tu||r.bt)),boqOrigin:'json'});
    if(r.gc||r.xl)b.notes[id]={xl:text(r.xl),gc:text(r.gc)};
  }
  const p={ten:'BoQ · '+text(c.ten).slice(0,120),kv:[{id:zone,ten:'BoQ nhập từ JSON'}],rows,boq:b};
  for(const ratio of S.tongHop(S.DONG,id=>ds[id],c).soat)if(ratio.ld)b.sc[ratio.k]={key:JSON.stringify([ratio.a,ratio.b,ratio.lo,ratio.hi]),text:ratio.ld};
  return p;
};
