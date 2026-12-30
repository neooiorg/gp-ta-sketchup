const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
require('../measure.js');
require('../quote.js');

const p={ten:'Nhà phố',kv:[{id:'g',ten:'Trệt'}],rows:[
  {id:'1',zone:'g',phase:'Phần thô',kind:'manual',code:'A',dv:'m³',d:{q:2.5}},
  {id:'2',zone:'g',phase:'Phần thô',kind:'manual',code:'A',dv:'m³',d:{q:3}},
  {id:'3',zone:'g',phase:'Phần thô',kind:'manual',code:'B',dv:'m³',d:{q:1}},
  {id:'4',zone:'g',phase:'Phần cọc',kind:'manual',code:'GIÁ RIÊNG',dv:'m',d:{q:2},unitCost:135000,issueKey:'skp:4',direct:true}
]};
const item=(ma,q,T)=>({d:{},r:{ma,q,T}});
const r={loi:[],thieu:new Set(),T:1500000,du:true,ct:[item('BT',1,1200000),item('VK',3.3,300000)]};
const g={KQ:new Map([['A',{ten:'Sàn',c:{dv:'m³'},r}]]),S:{sua:{},pg:{vat:8},DM:{},NL:{}},L:{ban:T=>({truoc:T*1.15})},task:()=>'Thi công',unit:()=>'m³'};
test('Vietnamese totals include zero and internal zero groups',()=>{
  assert.equal(Quote.words(0),'Không đồng./.');
  assert.equal(Quote.words(3237875000),'Ba tỷ, hai trăm ba mươi bảy triệu, tám trăm bảy mươi lăm nghìn đồng./.');
  assert.equal(Quote.words(1000005),'Một triệu, không trăm lẻ năm đồng./.');
});
test('quote uses sale rates, excludes missing prices and includes direct items once',()=>{
  const c=Quote.defaults(p),b=Quote.summarize(p,g,null,c,2);
  assert.equal(b.net,Math.round((1500000*5.5+270000)*1.15));
  assert.equal(b.used,3);assert.equal(b.missing.length,1);
  assert.equal(b.tax,0);assert.equal(b.unlinked,2);
  assert.equal(b.groups[0].amount,b.net);
  const tasks=[...b.groups[0].blocks.get('Sàn').values()];
  assert.equal(tasks[0].q,5.5);assert.equal(tasks[1].parts.length,2);
});
test('phase, independent extras, VAT, and rounding reconcile',()=>{
  const c={...Quote.defaults(p),scope:'Phần thô',vat:true,extra:[{name:'Thêm',q:'2,5',unit:'m',rate:'100000'}]};
  const b=Quote.summarize(p,g,null,c,0);
  assert.equal(b.used,2);assert.equal(b.plus,250000);
  assert.equal(b.net,Math.round(5.5*1500000*1.15)+250000);
  assert.equal(b.groups.reduce((sum,s)=>sum+s.amount,0),b.net);
  assert.equal(b.tax,Math.round(b.net*.08));
  assert.equal(b.total,Math.round((b.net+b.tax)/1000)*1000);
  c.extra[0].rate='-1';
  assert.equal(Quote.summarize(p,g,null,c,0).invalid,true);
});
