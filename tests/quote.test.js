const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const file of ['measure','boq-source','boq','klct','quote'])require('../'+file+'.js');
const g={KQ:new Map(),S:{sua:{},pg:{vat:8},DM:{},NL:{}},L:{ban:T=>({truoc:T*1.15})},task:d=>d.w,unit:d=>d.dv};
function model(){
  const work=(ma,q,T,dv)=>({d:{m:ma,w:ma,dv},r:{ma,q,T}});
  const r={loi:[],thieu:new Set(),T:1500000,du:true,ct:[work('AF.32310',1,1200000,'m³'),work('AF.81151',3.3,300000,'m²')]};
  g.KQ.set('A',{ten:'Sàn',c:{dv:'m³',f:'F-STR-015'},r});
  return {ten:'Nhà phố',kv:[{id:'g',ten:'Trệt'}],rows:[
    ...[2.5,3].map((q,i)=>({id:String(i),zone:'g',kind:'manual',code:'A',dv:'m³',d:{q}})),
    Boq.manual('B04',2,135000,'g'),Boq.manual('A01',1,null,'g')
  ]};
}
const sum=(p,c={})=>Quote.summarize(p,g,null,{...Quote.defaults(p),...c},0);
const change=(p,ids,status)=>KLCT.decide(Boq.analyze(p,g),ids,status);
test('Vietnamese totals include zero and internal zero groups',()=>{
  assert.equal(Quote.words(0),'Không đồng./.');
  assert.equal(Quote.words(3237875000),'Ba tỷ, hai trăm ba mươi bảy triệu, tám trăm bảy mươi lăm nghìn đồng./.');
  assert.equal(Quote.words(1000005),'Một triệu, không trăm lẻ năm đồng./.');
});
test('only accepted BoQ items enter KLCT, without mutating source rows',()=>{
  let p=model();
  const orig=structuredClone(p.rows);
  assert.equal(sum(p).net,0);
  p=change(p,['E10','E11','B04','A01'],'take');
  const b=sum(p);
  assert.equal(b.net,Math.round((1500000*5.5+270000)*1.15));
  assert.equal(b.used,3);assert.deepEqual(b.missing,['A01']);
  assert.equal(b.groups.reduce((n,s)=>n+s.amount,0),b.net);
  p=change(p,['E11'],'skip');
  assert.equal(sum(p).net,Math.round((1200000*5.5+270000)*1.15));
  assert.equal(sum(p,{scope:'Phần thô'}).net,Math.round(1200000*5.5*1.15));
  assert.equal(sum(change(p,['E11'],'take')).net,b.net);
  assert.deepEqual(p.rows,orig);
});
test('quantity and price overrides replace rather than add, and are reversible',()=>{
  let p=change(model(),['E10'],'take');
  p.boq.adjust={E10:{qty:4,rate:123456}};
  assert.equal(sum(p).net,Math.round(4*123456*1.15));
  const l=KLCT.build(Boq.analyze(p,g),g).rows[0];
  assert.equal(l.source,5.5);assert.equal(l.qty,4);
  p.boq.adjust.E10={qty:null,rate:null};
  assert.equal(sum(p).net,Math.round(5.5*1200000*1.15));
  p=change(p,['E10'],'pending');assert.equal(sum(p).net,0);
});
test('manual tasks, extras, scope conflicts, VAT and rounding use the same selection',()=>{
  const p=change(model(),['E13','A01'],'take');
  p.quote={extra:[{name:'Thêm',q:'2,5',unit:'m',rate:'100000'}]};
  assert.equal(sum(p).net,0);
  p.boq.extra=[{...p.quote.extra[0],choice:'take'}];
  p.boq.adjust={E13:{qty:1,rate:1500000},A01:{rate:100000}};
  p.boq.kb={maibang:'Không'};
  const b=sum(p,{vat:true});
  assert.equal(b.plus,250000);assert.equal(b.net,365000);
  assert.equal(b.tax,Math.round(b.net*.08));
  assert.equal(b.total,Math.round((b.net+b.tax)/1000)*1000);
  assert.deepEqual(b.missing,['E13']);
  assert.equal(sum(p,{scope:'Chung'}).net,115000);
  assert.throws(()=>change(p,['E13'],'take'));
  p.boq.extra[0].choice='skip';assert.equal(sum(p).plus,0);
});
