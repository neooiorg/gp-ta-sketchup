// Run with Node 22+ using node --test tests/floors.test.js
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
require('../measure.js');
const KQ=new Map(require('../master/cau-kien.json').map(c=>[c.id,{c}]));
const levels=[{id:'b',name:'Hầm',z:-3900},{id:'g',name:'Trệt',z:0},{id:'u',name:'Lầu 1',z:3600}];
const ground=[{ten:'Tầng trệt',id:'existing'}];
const scene=bim=>({levels,bim,parts:Object.keys(bim).flatMap(id=>Array(2).fill([id,'tag',3,null,id]))});
const slab={type:'slab',thickness:120,area:2500000};
const door={cg_w_phubi:900,cg_h_phubi:2200};
const name=(res,row)=>res.kv.find(k=>k.id===row.zone).ten;

test('group persistent IDs once per floor and split approved legacy rows',()=>{
  const meta=scene({a:{...slab,level_id:'u'},b:{...slab,level:'Trệt'},c:{...slab,level_id:'b'}});
  const previous=[{id:'old',ids:['a','b','c'],kind:'floor',d:{a:7.5,t:.12},pending:false,phase:'Phần thô',edited:true,code:'GPTA-STR-072'}];
  const res=Measure.aisu(meta,ground,KQ,{previous});
  assert.deepEqual(res.kv.map(k=>k.ten),['Hầm','Tầng trệt','Lầu 1']);
  assert.equal(res.kv[1].id,'existing');
  assert.equal(res.rows.length,3);
  assert.equal(res.kept,1);
  assert.ok(res.rows.every(r=>r.edited&&!r.pending&&r.phase==='Phần thô'&&r.code===previous[0].code));
  assert.ok(Math.abs(res.rows.reduce((s,r)=>s+Measure.calc(r)[0],0)-.9)<1e-10);
  meta.bim.a.area*=2;
  assert.equal(Measure.aisu(meta,ground,KQ,{previous}).kept,0);
});

test('door heights, explicit labels, fallback and unused floors',()=>{
  const res=Measure.aisu(scene({a:{...door,z_mm:-3800},b:{...door,z_mm:3590},c:door}),ground,KQ);
  assert.deepEqual(res.rows.map(r=>name(res,r)),['Hầm','Lầu 1','Tầng trệt']);
  const meta=scene({a:{...slab,level:'Trệt'},b:{...door,level:'Trệt',z_mm:3700}});
  assert.equal(Measure.aisu(meta,ground,KQ).kv.length,1);
  meta.levels=[];
  Object.assign(meta.bim,{u:{...slab,level:'Lầu 1',top_z:3600},d:{...door,z_mm:4500}});
  meta.bim.a.top_z=0;
  const out=Measure.aisu({...scene(meta.bim),levels:[]},ground,KQ);
  assert.equal(name(out,out.rows.find(r=>r.ids.includes('d'))),'Lầu 1');
});

test('beam height h is in mm and role needs approval, unknown volume stays excluded',()=>{
  const meta=scene({a:{type:'beam',b:200,h:300,length:4000,level_id:'u'},b:{type:'stair',level_id:'u'}});
  const {rows,skip}=Measure.aisu(meta,ground,KQ);
  assert.equal(skip.length,1);
  assert.equal(rows[0].code,'GPTA-STR-067');
  assert.equal(Measure.calc(rows[0])[0],.24);
  assert.ok(rows[0].pending);
});

test('legacy single floor and unchanged manual dimension overrides survive reimport',()=>{
  const zones=[{id:'only',ten:'Lầu 1'}];
  const meta=scene({a:{...slab,level:'Tầng 1',level_id:'b'},b:{...slab,level:'TẦNG 1',level_id:'g'}});
  const file='Lau-1.skp',res=Measure.aisu(meta,zones,KQ,{file});
  assert.deepEqual(res.kv,zones);
  const row=res.rows[0];
  const previous=[{...row,edited:true,sourceD:row.d,d:{...row.d,a:4}}];
  assert.equal(Measure.aisu(meta,zones,KQ,{file,previous}).rows[0].d.a,4);
});

test('legacy alerts link by object ID, including same-name roofs and tiles already allowed for cuts',()=>{
  const meta=scene({
    a:{type:'roof',area:1e7,level_id:'g'},b:{type:'roof',area:2e7,level_id:'g'},
    c:{type:'lam_chan_nang',lam_count:38,lam_total_mm:79800,level_id:'g'},
    d:{type:'ngoi_mai',tile_buy:181,tile_cut:27,tile_reused:22,level_id:'g'}
  });
  for(const part of meta.parts)if(['a','b'].includes(part[4]))part[0]='Mái 1 dốc';
  const {skip,rows}=Measure.aisu(meta,ground,KQ);
  assert.equal(rows.length,0);
  const p={kv:ground,skip:skip.map(x=>x.label)};
  const issues=Measure.matchIssues(p,{meta});
  assert.deepEqual(issues.map(k=>k.id),['a','b','c','d']);
  assert.deepEqual(issues.map(k=>k.q),[10,20,79.8,181]);
  assert.deepEqual(issues.map(k=>k.dv),['m²','m²','m','viên']);
  p.skip.pop();
  assert.throws(()=>Measure.matchIssues(p,{meta}),/thay đổi/);
});
test('only closed ramp geometry gets a tentative volume',()=>{
  const data=new ArrayBuffer(4+36*4);
  new Float32Array(data,4).set([0,0,0, 0,1,0, 1,0,0, 0,0,0, 0,1,0, 0,0,1,
                               0,0,0, 1,0,0, 0,0,1, 1,0,0, 0,1,0, 0,0,1]);
  const check=n=>{
    const skip=[{id:'1',type:'ramp',q:null}];
    Measure.enrich(skip,{meta:{parts:[['Ramp','',n,[1,1,1,255],'1']]},data,len:0});
    return skip[0].q;
  };
  assert.equal(check(12),.1667);
  assert.equal(check(9),null);
});
test('project-specific rates are excluded until set, then included once',()=>{
  const row={kind:'manual',issueKey:'skp:1',direct:true,d:{q:3},dv:'viên'};
  const g={KQ,S:{},L:{ban:T=>({T})}};
  assert.equal(Measure.price(row,g).total,undefined);
  assert.equal(Measure.price({...row,unitCost:22000},g).total.T,66000);
});
