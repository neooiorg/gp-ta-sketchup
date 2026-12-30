// Optional UI test: start the local server, install Playwright + Chromium and run
// $env:GPTA_UI_TEST="1"; node --test tests/review.test.js. The project store and the reader are mocked.
const base=process.env.GPTA_TEST_URL||'http://127.0.0.1:8768';
const {test}=require('node:test'),assert=require('node:assert/strict');
let chromium;
try{({chromium}=require('playwright'))}catch{}
function packet(){
  const levels=[{name:'Trệt',id:'L2',z:0}],parts=[],bim={},vertices=[];
  for(const [id,y] of [['11',0],['22',5]]){
    parts.push(['B'+id,'Dầm',6,[128,128,128,255],id]);
    bim[id]={type:'beam',level_id:'L2',b:200,h:350,length:3900};
    vertices.push(0,y,0, 3.9,y,0, 0,y+.2,0, 3.9,y+.2,0, 0,y+.2,0, 3.9,y,0);
  }
  const json=Buffer.from(JSON.stringify({levels,parts,bim,scenes:[],selected:-1}));
  const len=Math.ceil(json.length/4)*4,header=Buffer.alloc(4+len,32);
  header.writeUInt32LE(len);json.copy(header,4);
  return Buffer.concat([header,Buffer.from(new Float32Array(vertices).buffer)]);
}
test('review a grouped SketchUp row, cancel, restore and approve it',{skip:!chromium||!process.env.GPTA_UI_TEST},async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const docs={'projects/test':{ten:'Kiểm tra',kv:[{id:'g',ten:'Trệt'}],rows:[]}};
    await page.route('**/api/gpta-projects',route=>{
      for(const [k,v] of route.request().postDataJSON())docs[k]=v;
      return route.fulfill({json:docs});
    });
    await page.route('**/api/skp',route=>route.fulfill({body:packet()}));
    await page.goto(base+'/?project=test#mo-hinh');
    await page.locator('#fileSKP').setInputFiles({name:'test.skp',mimeType:'application/octet-stream',buffer:Buffer.from('test')});
    const btn=page.locator('.locateRow'),pins=page.locator('.rvPin');
    await btn.click();
    await pins.first().waitFor();
    assert.deepEqual(await pins.allTextContents(),['B11','B22']);
    await pins.last().click();
    assert.match(await page.locator('.rvInfo').innerText(),/ID 22/);
    await page.locator('[data-angle=iso]').click();
    await page.locator('[data-mode=solo]').click();
    await page.keyboard.press('Escape');
    assert.equal(docs['projects/test'].rows[0].pending,true);
    await page.reload();await btn.click();await pins.first().waitFor();
    await page.locator('[name=accept]').check();
    await page.locator('#projectDialog [type=submit]').click();
    await page.locator('#projectDialog').waitFor({state:'hidden'});
    assert.equal(docs['projects/test'].rows[0].pending,false);
    assert.deepEqual(docs['projects/test'].rows[0].ids,['11','22']);
    await page.locator('.bqStrip').click();
    assert.equal(await page.locator('[data-bq=toggle][data-v=E07] .bqOrigin').innerText(),'KL Model');
    await page.getByLabel('Nguồn khối lượng',{exact:true}).selectOption('model');
    assert.equal(await page.locator('.bqItem [data-origin-kind=template]').count(),0);
    await page.getByLabel('Nguồn khối lượng',{exact:true}).selectOption('');
    await page.locator('[data-bq="toggle"][data-v="E07"]').click();
    await page.locator('.bqMore [data-bq="source"]').first().click();
    await pins.first().waitFor();
    assert.deepEqual(await pins.allTextContents(),['B11','B22']);
    assert.equal(docs['projects/test'].rows.length,1);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});

test('web saves a scene and a fresh browser opens it for 3D and review without the file',{skip:!chromium||!process.env.GPTA_UI_TEST},async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const docs={'projects/test':{ten:'Demo',kv:[{id:'g',ten:'Trệt'}],rows:[]}};
  const id='12345678-1234-4234-8234-123456789012';
  const errors=[];
  let reads=0,uploads=0;
  async function open(){
    const page=await browser.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const r=route.request();
      if(r.resourceType()!=='document')return route.fallback();
      const response=await route.fetch();
      await route.fulfill({response,body:(await response.text()).replace('<head>','<head><meta name="gp-store" content="postgresql">')});
    });
    await page.route('**/api/gpta-projects',route=>{
      for(const [k,v] of route.request().postDataJSON().changes)docs[k]=v;
      return route.fulfill({json:{data:docs,versions:{}}});
    });
    await page.route('**/api/skp',route=>{
      uploads++;
      return route.fulfill({body:packet(),headers:{'X-Model':id}});
    });
    await page.route('**/api/models/'+id,route=>{
      reads++;
      return route.fulfill({body:packet()});
    });
    await page.goto(base+'/?project=test#mo-hinh');
    return page;
  }
  try{
    const first=await open();
    await first.locator('#fileSKP').setInputFiles({name:'test.skp',mimeType:'application/octet-stream',buffer:Buffer.from('test')});
    await first.locator('.locateRow').waitFor();
    assert.equal(docs['projects/test'].previewId,id);
    await first.close();
    const next=await open();
    await next.locator('#skp .tags input').first().waitFor({state:'attached'});
    assert.equal(await next.locator('#filename').innerText(),'test.skp');
    await checkToolbar(next);
    await next.evaluate(()=>location.hash='boc-khoi-luong');
    await next.locator('.locateRow').click();
    await next.locator('.rvPin').first().waitFor();
    assert.equal(reads,1);
    assert.equal(uploads,1);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});

async function checkToolbar(page){
  await page.evaluate(()=>document.fonts.ready);
  for(const theme of ['dark','light']){
    await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    for(const width of [1280,375]){
      await page.setViewportSize({width,height:800});
      const result=await page.locator('#skp .tools').evaluate(tools=>{
        const canvas=document.querySelector('#skp canvas').getBoundingClientRect();
        const luminance=color=>{
          const [r,g,b]=color.match(/[\d.]+/g).map(Number).map(x=>x/255)
            .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
          return .2126*r+.7152*g+.0722*b;
        };
        return [...tools.querySelectorAll('button')].map(btn=>{
          const box=btn.getBoundingClientRect(),s=getComputedStyle(btn);
          const a=luminance(s.color),b=luminance(s.backgroundColor);
          return {name:btn.textContent,inside:box.bottom<=canvas.top&&box.right<=canvas.right+1,
            opaque:!s.backgroundColor.startsWith('rgba'),contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
        });
      });
      assert.equal(result.length,5);
      for(const btn of result)assert.ok(btn.inside&&btn.opaque&&btn.contrast>=4.5,theme+' '+width+' '+JSON.stringify(btn));
    }
  }
  await page.setViewportSize({width:1280,height:800});
}

test('unmeasured objects can be linked, reviewed and repriced without duplicate rows',{skip:!chromium||!process.env.GPTA_UI_TEST},async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    page.setDefaultTimeout(6000);
    const project={ten:'Demo',kv:[{id:'g',ten:'Trệt'}],file:'test.skp',scene:0,rows:[],skip:['Trệt · B11','Trệt · B22']};
    const docs={'projects/test':project};
    const data=packet(),len=data.readUInt32LE(),meta=JSON.parse(data.subarray(4,4+len));
    meta.bim['11']={type:'roof',area:3000000,level_id:'L2'};
    meta.bim['22']={type:'ngoi_mai',tile_buy:181,level_id:'L2'};
    data.fill(32,4,4+len);
    Buffer.from(JSON.stringify(meta)).copy(data,4);
    await page.route('**/api/gpta-projects',route=>{
      for(const [k,v] of route.request().postDataJSON())docs[k]=v;
      return route.fulfill({json:docs});
    });
    await page.route('**/api/project-preview',route=>route.fulfill({status:404,body:''}));
    await page.route('**/api/skp',route=>route.fulfill({body:data}));
    await page.goto(base+'/?project=test#boc-khoi-luong');
    const click=sel=>page.locator(sel).first().click();
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('[data-action=linkScene]')]);
    await chooser.setFiles({name:'test.skp',mimeType:'application/octet-stream',buffer:Buffer.from('test')});
    await click('[data-action=issue3d]');
    await page.locator('.rvInfo').getByText(/ID 11/).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(docs['projects/test'].rows.length,0);
    await click('[data-action=issueFilter][data-row=price]');
    await click('[data-action=issue]');
    const submit=async()=>{
      await page.locator('#projectDialog [name=accept]').check();
      await click('#projectDialog [type=submit]');
      await page.locator('#projectDialog').waitFor({state:'hidden'});
    };
    await submit();
    assert.equal(docs['projects/test'].rows[0].unitCost,null);
    await click('[data-action=issueFilter][data-row=price]');
    await click('[data-action=issue]');
    await page.locator('#projectDialog [name=rate]').fill('12000');
    await submit();
    const rows=docs['projects/test'].rows;
    assert.equal(rows.length,1);assert.equal(rows[0].unitCost,12000);
    assert.equal(rows[0].d.q,181);assert.deepEqual(rows[0].ids,['22']);
    await page.reload();
    await click('[data-action=issueFilter][data-row=done]');
    assert.equal(await page.locator('#issuePanel .issueBadge.done').count(),1);
  }finally{await browser.close()}
});

test('project name alone creates a project, levels come from the model and survive renaming',{skip:!chromium||!process.env.GPTA_UI_TEST},async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),docs={};
    page.setDefaultTimeout(6000);
    await page.route('**/api/gpta-projects',route=>{
      for(const [k,v] of route.request().postDataJSON())docs[k]=v;
      return route.fulfill({json:docs});
    });
    await page.route('**/api/skp',route=>route.fulfill({body:packet()}));
    await page.goto(base+'/#boc-khoi-luong');
    const saveName=async(name)=>{
      const dialog=page.locator('#projectDialog');
      await dialog.locator('[name=ten]').fill(name);
      assert.equal(await dialog.locator('textarea').count(),0);
      await dialog.locator('[type=submit]').click();
      await dialog.waitFor({state:'hidden'});
    };
    await page.locator('#newProject').click();await saveName('Demo');
    await page.locator('#fileSKP').setInputFiles({name:'test.skp',mimeType:'application/octet-stream',buffer:Buffer.from('test')});
    await page.locator('.locateRow').waitFor();
    const before=Object.values(docs)[0];
    assert.deepEqual(before.kv.map(k=>k.ten),['Trệt']);
    await page.locator('#projectInfo').click();await saveName('Demo 2');
    assert.deepEqual(Object.values(docs)[0],{...before,ten:'Demo 2'});
  }finally{await browser.close()}
});

test('model to BoQ follows the selected source, preserves group totals and separates unlinked tasks',{skip:!chromium||!process.env.GPTA_UI_TEST},async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage(),errors=[];
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(e.message));
    const rows=['g','m','x'].map((id,i)=>({
      id,zone:id==='x'?'m':id,code:'BoQ-E01',kind:'manual',direct:true,
      ...(id==='x'?{issueKey:'other'}:{boqId:'E01'}),
      d:{q:i+1},unitCost:1000000,dv:'m³',name:'Cột '+id,phase:'Phần thô'
    }));
    const docs={'projects/test':{ten:'Demo',kv:[{id:'g',ten:'Trệt'},{id:'m',ten:'Lầu 1'}],rows}};
    await page.route('**/api/gpta-projects',route=>{
      for(const [k,v] of route.request().postDataJSON())docs[k]=v;
      return route.fulfill({json:docs});
    });
    const el=s=>page.locator(s),click=s=>el(s).click();
    await page.goto(base+'/?project=test#boc-khoi-luong');
    await click('.bqStrip');
    await el('.bqItem').first().waitFor();
    assert.equal(await el('.bqItem').count(),265);
    assert.match(await el('.bqItem').first().innerText(),/3 m³/);
    assert.match(await el('.bqItem').first().innerText(),/Đã có/);
    assert.match(await el('[data-bq=toggle][data-v=E02]').innerText(),/Chưa có/);
    await click('[data-bq=qty][data-v=measured]');
    assert.equal(await el('.bqItem').count(),1);
    await click('[data-bq=qty][data-v=empty]');
    assert.equal(await el('[data-bq=toggle][data-v=E01]').count(),0);
    assert.equal(await el('[data-bq=toggle][data-v=E02] .bqOrigin').innerText(),'Chỉ có trong mẫu');
    await click('.bqAdd[data-v=E02]');
    await el('#projectDialog [name=qty]').fill('12,5');
    await el('#projectDialog [name=rate]').fill('50000');
    await click('#projectDialog [type=submit]');
    await el('#projectDialog').waitFor({state:'hidden'});
    await click('[data-bq=qty][data-v=""]');
    assert.match(await el('[data-bq=toggle][data-v=E02]').innerText(),/Đã có/);
    assert.equal(docs['projects/test'].boq.adjust.E02.qty,12.5);
    assert.equal(await el('[data-bq=toggle][data-v=E02] .bqOrigin').innerText(),'Chốt tay');
    assert.equal(await el('.bqItem').count(),265);
    await click('.bqPath a[href="#boc-khoi-luong"]');
    await el('#billFloor').selectOption('m');
    await click('#rm');
    await click('.bqInline [data-action=boq]');
    assert.match(await el('.bqContext').innerText(),/2 m³.*3 m³/s);
    assert.equal(await el('.bqFloor').count(),2);
    assert.match(await el('.bqFloor[open] summary').innerText(),/Lầu 1.*2 m³/s);
    assert.match(await el('.bqFocus').innerText(),/Cột m/);
    await click('[data-bq=take]');
    await el('.isTaken').waitFor();
    assert.equal(docs['projects/test'].boq.choices.E01,'take');
    await click('.bqContext [data-bq=back]');
    await el('#rm[aria-expanded=true]').waitFor();
    assert.equal(await el('#billFloor').inputValue(),'m');
    await click('#rx');
    await click('.bqInline [data-action=boq]');
    await click('[data-bq=map]');
    await el('#projectDialog [name=dest]').selectOption('E01');
    await click('#projectDialog [type=submit]');
    await click('[data-bq=mapped]');
    assert.match(await el('.bqContext').innerText(),/3 m³.*6 m³/s);
    await click('.bqPath .primary[href="#klct"]');
    assert.match(await el('button.klRow[data-kl=E01]').innerText(),/6/);
    await click('#boqTab');
    await el('.bqItem').nth(264).waitFor({state:'attached'});
    await click('[data-bq=skip][data-v=E01]');
    await el('.isSkipped').waitFor();
    assert.equal(docs['projects/test'].boq.choices.E01,'skip');
    assert.deepEqual(docs['projects/test'].rows.map(r=>r.d.q),[1,2,3]);
    await page.setViewportSize({width:390,height:844});
    await click('.bqTabs [data-bq=tab][data-v=items]');
    assert.equal(await el('.bqItem').count(),265);
    assert.match(await el('[data-bq=toggle][data-v=E01]').innerText(),/Bỏ qua/);
    await click('.bqFilters summary');
    await el('.bqTools input').fill('E01');
    assert.equal(await el('.bqItem').count(),1);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});
