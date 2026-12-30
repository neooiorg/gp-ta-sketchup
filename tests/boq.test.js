const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const file of ['measure','boq-source','boq','klct','quote'])require('../'+file+'.js');
const S=BoqSource;
const g={KQ:new Map(),S:{pg:{vat:8},sua:{}},L:{ban:T=>({T,truoc:T*1.1})},unit:d=>d.unit,task:d=>d.w};
function sample(code,family,lines,dv='m³'){
  const ct=lines.map(([ma,q,T,unit])=>({d:{w:ma,unit},r:{ma,q,T}}));
  g.KQ.set(code,{ten:family,c:{dv,f:'F-'+family},r:{ct,T:lines.reduce((a,x)=>a+x[2],0),du:true,thieu:new Set(),loi:[]}});
  return {id:code,kind:'manual',zone:'g',code,dv,d:{q:2}};
}
function project(rows){
  return {ten:'Test',kv:[{id:'g',ten:'Trệt'},{id:'m',ten:'Mái'}],rows};
}
test('source template has stable IDs, valid rule keys and complete registers',()=>{
  assert.deepEqual([S.NHOM,S.DONG,S.CAUHOI,S.SOLIEU,S.HOSO,S.SOAT].map(arr=>arr.length),[20,265,35,6,17,31]);
  assert.equal(Boq.byId.size,265);
  assert.equal(S.DONG.filter(d=>d.cao).length,140);
  for(const d of S.DONG)if(d.dk)assert.ok(S.CAUHOI.some(q=>q.k===d.dk));
});
test('one price source contributes only once, with separate beam, slab, and roof codes',()=>{
  const lines=[['AF.32310',1,100,'m³'],['AF.61711',75,500,'kg'],['AF.81151',6,200,'m²']];
  const beam=sample('beam','STR-014',lines.slice(0,1)),floor=sample('floor','STR-015',lines);
  const p=project([beam,floor,{...floor,id:'roof',zone:'m'}]),a=Boq.analyze(p,g);
  assert.deepEqual(['E07','E10','E13','E12','E15','E14'].map(id=>a.records[id].kl),[2,2,2,150,150,12]);
  assert.equal(a.t.tien,3400);assert.equal(a.open.length,0);assert.equal(a.waiting,4);
  assert.equal(a.ct.kb.maibang,'Có');
  p.boq={kb:{maibang:'Không'},approved:{E12:a.records.E12.key}};
  const b=Boq.analyze(p,g);assert.deepEqual(b.conflicts,['E13','E14','E15']);assert.ok(b.records.E12.confirmed);
  floor.d={q:3};
  assert.equal(Boq.analyze(p,g).records.E12.confirmed,false);
});
test('uncertain walls stay unassigned, source links survive decisions, duplicates do not accumulate',()=>{
  const w=sample('wall','ARC-031',[['AE.65110',1,120,'m³']]);
  w.d.t=.15;
  const p=project([w]),a=Boq.analyze(p,g);
  assert.equal(a.open.length,1);
  w.boqMap={[a.open[0].key]:'G02'};
  assert.equal(Boq.analyze(p,g).records.G02.kl,2);
  assert.equal(Boq.analyze(p,g).t.tien,240);
  w.boqMap={[a.open[0].key]:'-'};
  w.boqReason={[a.open[0].key]:'Khác quy cách'};
  const outside=Boq.analyze(p,g);
  assert.equal(outside.outside.length,1);assert.equal(outside.t.tien,0);
  assert.equal(Measure.price(w,g).total.T,240);
  p.rows=[];assert.equal(Boq.analyze(p,g).matched,0);
});
test('manual line enters bill and quote once and reopens accepted ratios after quantity changes',()=>{
  const r=Boq.manual('E01',3,100000,'g'),p=project([r]),a=Boq.analyze(p,g);
  assert.equal(a.t.tien,300000);
  assert.equal(Quote.summarize(p,g,null,Quote.defaults(p),0).net,0);
  const take=KLCT.decide(a,['E01'],'take');
  assert.equal(Quote.summarize(take,g,null,Quote.defaults(p),0).net,330000);
  const ratio=x=>x.t.soat.find(y=>y.k==='c1');
  assert.ok(ratio(a).ton);
  p.boq={sc:{c1:{key:a.checks.c1,text:'Test'}}};
  assert.equal(ratio(Boq.analyze(p,g)).ton,false);
  r.d.q=4;
  assert.equal(ratio(Boq.analyze(p,g)).ton,true);
  r.unitCost=null;
  assert.equal(Boq.analyze(p,g).records.E01.status,'THIẾU GIÁ');
});
test('restore keeps BoQ IDs, price mode and scope conflicts in an independent project',()=>{
  const src={thongtin:{ten:'Test',kb:{maibang:'Không'},kiemgia:false},dong:{E13:{kl:5,dg:100},E01:{kl:1}}};
  const p=Boq.restore(src),a=Boq.analyze(p,g);
  assert.equal(a.t.tien,500);assert.equal(a.records.E01.status,'Đủ');
  assert.equal(a.records.E13.status,'KIỂM LẠI');
  assert.throws(()=>Boq.restore({...src,dong:{ZZ00:{kl:2}}}));
});

test('quantity origin follows contributing rows independently of status and price',()=>{
  const saved=Boq.restore({thongtin:{ten:'Import'},dong:{E01:{kl:2,dg:100}}});
  const get=()=>Boq.analyze(saved,g).records.E01;
  assert.equal(get().origin,'imported');
  delete saved.rows[0].boqOrigin;
  assert.equal(get().origin,'imported');
  const floor=sample('slab-origin','STR-015',[['AF.32310',1,100,'m³'],['AF.61711',75,500,'kg']]);
  floor.ids=['123'];
  const slab=Boq.analyze(project([floor]),g);
  assert.equal(slab.records.E12.origin,'model');
  assert.ok(slab.records.E12.estimated);
  assert.equal(slab.records.E01.origin,'template');
  saved.rows.push(Boq.manual('E01',1,null,saved.kv[0].id));
  assert.equal(get().origin,'mixed');
  saved.boq.adjust={E01:{rate:700}};
  assert.equal(get().origin,'mixed');
  saved.boq.adjust.E01.qty=4;
  assert.equal(get().origin,'fixed');
  assert.equal(get().sourceOrigin,'mixed');
  assert.equal(get().original,3);
  saved.boq.choices={E01:'skip'};
  assert.equal(get().origin,'fixed');
  assert.equal(Boq.rowOrigin({ids:['4'],issueKey:'skp:4'},saved),'manual');
});
