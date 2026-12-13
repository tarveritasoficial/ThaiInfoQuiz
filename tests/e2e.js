const assert=require('assert'),{serve,chromium,devices}=require('./helpers');
const tests=[];const test=(name,fn)=>tests.push({name,fn});

test('start, review map, back to menu, start again',async page=>{
  await page.click('#start-btn:not([disabled])');
  await page.evaluate(()=>document.querySelector('#review-map-btn').click());
  await page.click('#exit-btn');await page.click('#menu-btn');await page.click('#start-btn');
  assert(await page.isVisible('#game-screen'));
});

test('restart and play again work after reviewing the map',async page=>{
  await page.click('#start-btn:not([disabled])');
  await page.evaluate(()=>document.querySelector('#review-map-btn').click());
  await page.click('#restart-btn');
  assert.equal(await page.textContent('#identified-count'),'0');
  assert((await page.textContent('#question')).startsWith('Find '));
});

test('failed map download shows a retry button on the start screen',async(page,{url})=>{
  await page.route(/\/data\//,r=>r.abort());await page.goto(url);
  await page.waitForSelector('#retry-btn',{state:'visible',timeout:5000});
  await page.unroute(/\/data\//);await page.click('#retry-btn');
  await page.click('#start-btn:not([disabled])');
  assert(await page.isVisible('#game-screen'));
});

test('Start tapped while the map is still loading begins the quiz once ready',async(page,{url})=>{
  let release;const gate=new Promise(r=>release=r);
  await page.route(/\/data\//,async r=>{await gate;await r.continue();});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.click('#start-btn');
  assert.equal(await page.textContent('#start-btn'),'Loading map…');release();
  await page.waitForSelector('#question',{state:'visible'});
});

test('map.json is in sync with the GeoJSON source',async()=>{
  const fs=require('fs'),path=require('path');
  assert.equal(fs.readFileSync(path.join(__dirname,'../data/map.json'),'utf8'),require('../tools/build-map.js'),'run: node tools/build-map.js');
});

test('a real tap on each of the 77 provinces selects that province',async page=>{
  await page.click('#start-btn:not([disabled])');await page.waitForSelector('.province');
  // Zoom in on each province and tap a point inside it, through real hit-testing.
  const wrong=await page.evaluate(()=>{
    const svg=document.querySelector('#thailand-map'),original=svg.getAttribute('viewBox'),bad=[];
    const paths=[...document.querySelectorAll('.province')];
    for(const p of paths){
      const b=p.getBBox(),s=1/20,side=Math.max(b.width,b.height)*s*1.2;
      svg.setAttribute('viewBox',[(b.x+b.width/2)*s-side/2,(b.y+b.height/2)*s-side/2,side,side].join(' '));
      let hit=false;
      for(let i=1;i<40&&!hit;i++)for(let j=1;j<40&&!hit;j++){
        const local=new DOMPoint(b.x+b.width*i/40,b.y+b.height*j/40);
        if(!p.isPointInFill(local))continue;
        const q=local.matrixTransform(p.getScreenCTM());
        hit=document.elementFromPoint(q.x,q.y)===p;
      }
      if(!hit)bad.push(p.dataset.name);
    }
    svg.setAttribute('viewBox',original);return {count:paths.length,bad};
  });
  assert.deepEqual(wrong,{count:77,bad:[]});
});

test('hovering the map does not reveal province names',async page=>{
  await page.click('#start-btn:not([disabled])');await page.waitForSelector('.province');
  assert.equal(await page.locator('#map-wrap title').count(),0);
});

test('regions follow the six-region system',async()=>{
  const html=require('fs').readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
  const regions=eval('({'+html.match(/const regions = \{([\s\S]*?)\};/)[1]+'})'),count={};
  for(const r of Object.values(regions))count[r]=(count[r]||0)+1;
  assert.deepEqual(count,{Central:22,Eastern:7,Northeastern:20,Northern:9,Western:5,Southern:14});
});

const viewBox=page=>page.$eval('#thailand-map',s=>s.getAttribute('viewBox').split(' ').map(Number));
const startAndWait=async page=>{await page.click('#start-btn:not([disabled])');await page.waitForSelector('.province');await page.locator('#map-wrap').scrollIntoViewIfNeeded();};
// Real multi-touch through the DevTools protocol.
const gesture=async(page,from,to)=>{const cdp=await page.context().newCDPSession(page),send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
  await send('touchStart',from);for(let i=1;i<=8;i++)await send('touchMove',from.map(([x,y],k)=>[x+(to[k][0]-x)*i/8,y+(to[k][1]-y)*i/8]));await send('touchEnd',[]);};
const centre=async page=>{const r=await page.locator('#map-wrap').boundingBox();return [r.x+r.width/2,r.y+r.height/2];};
const answered=page=>page.locator('.province.correct,.province.wrong,.province.missed').count();
const click=(page,code)=>page.dispatchEvent('.province[data-code="'+code+'"]','click');
const wrongCodes=code=>['30','50','84','57'].filter(c=>c!==code).slice(0,3);

test('pinch zooms around the fingers and does not answer',async page=>{
  await startAndWait(page);const [x,y]=await centre(page);
  const under=()=>page.evaluate(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(document.querySelector('#thailand-map').getScreenCTM().inverse());return [p.x,p.y];},[x+40,y+60]);
  const before=await under();await gesture(page,[[x+20,y+60],[x+60,y+60]],[[x-20,y+60],[x+100,y+60]]);
  const [, ,w]=await viewBox(page),after=await under();
  assert(w<400,'did not zoom: '+w);assert(Math.hypot(before[0]-after[0],before[1]-after[1])<6,'anchor drifted '+before+' / '+after);
  assert.equal(await answered(page),0);
});

test('dragging pans without answering and the map cannot be lost off screen',async page=>{
  await startAndWait(page);const [x,y]=await centre(page);
  for(let i=0;i<6;i++)await gesture(page,[[x-150,y]],[[x+150,y]]);
  const [vx,,w]=await viewBox(page);assert(vx+w/2>=0&&vx+w/2<=900);assert.equal(await answered(page),0);
});

test('a slightly wobbly tap still counts',async page=>{
  await startAndWait(page);
  const p=await page.$eval('.province[data-code="30"]',el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
  await gesture(page,[p],[[p[0]+5,p[1]+4]]);await page.waitForSelector('.province.correct,.province.wrong');
});

const provinceCentre=(page,code)=>page.$eval('.province[data-code="'+code+'"]',el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
const targetCode=page=>page.evaluate(()=>{const n=document.querySelector('#question').textContent.slice(5);return document.querySelector('.province[data-name="'+n+'"]').dataset.code;});

test('tapping among tiny provinces zooms in first, then selects',async page=>{
  await startAndWait(page);let p=await provinceCentre(page,'75');// Samut Songkhram, about 7 px wide
  await page.touchscreen.tap(...p);const [,,w]=await viewBox(page);assert(w<400,'did not zoom');assert.equal(await answered(page),0);
  p=await provinceCentre(page,'75');await page.touchscreen.tap(...p);assert.equal(await answered(page),1);
});

test('three wrong tries reveal the province in red and it stays red',async page=>{
  await startAndWait(page);const code=await targetCode(page),[a,b,c]=wrongCodes(code),text=id=>page.textContent(id);
  await click(page,a);assert((await text('#round-label')).includes('2 tries left'));
  await click(page,a);assert((await text('#round-label')).includes('2 tries left'),'a repeat tap cost a try');
  await click(page,b);assert((await text('#round-label')).includes('1 try left'));
  assert.equal(await text('#incorrect'),'0');assert.equal(await page.locator('.province.missed').count(),0);
  await click(page,c);assert.equal(await text('#incorrect'),'1');assert.equal(await page.getAttribute('.province.missed','data-code'),code);
  const overlap=await page.evaluate(()=>{const p=document.querySelector('.province.missed').getBoundingClientRect(),m=document.querySelector('#feedback').getBoundingClientRect();return p.left<m.right&&p.right>m.left&&p.top<m.bottom&&p.bottom>m.top;});
  assert(!overlap,'message covers the answer');
  await page.waitForSelector('.province.target',{state:'detached'});
  assert.equal(await page.locator('.province.wrong').count(),0);assert.equal(await page.getAttribute('.province.missed','data-code'),code);
  assert((await text('#round-label')).includes('3 tries left'));
  await click(page,code);assert((await text('#round-label')).includes('3 tries left'),'tapping a revealed province cost a try');
});

test('finding the province on the third try scores a point',async page=>{
  await startAndWait(page);const code=await targetCode(page),[a,b]=wrongCodes(code);
  for(const c of [a,b,code])await click(page,c);
  assert.equal(await page.textContent('#score'),'1');assert.equal(await page.textContent('#incorrect'),'0');
});

test('tapping an already found province costs nothing',async page=>{
  await startAndWait(page);const code=await targetCode(page);
  await page.dispatchEvent('.province[data-code="'+code+'"]','click');await page.waitForTimeout(1300);
  await page.dispatchEvent('.province[data-code="'+code+'"]','click');assert.equal(await answered(page),1);
});

const finishRound=async(page,wrongFirst=0)=>{await page.clock.install();await page.reload();await startAndWait(page);
  for(let i=0;i<77;i++){const code=await targetCode(page);assert.equal(await page.textContent('#progress'),(i+1)+'/77');
    if(i<wrongFirst){const wrong=await page.$$eval('.province:not(.missed):not(.correct)',(els,code)=>els.map(e=>e.dataset.code).filter(c=>c!==code).slice(0,3),code);for(const c of wrong)await click(page,c);}
    else await click(page,code);
    await page.clock.runFor(2500);}};

test('a full round with mistakes ends on the results screen, then review and main menu work',async page=>{
  await finishRound(page,5);assert(await page.isVisible('#result'));assert.equal(await page.textContent('#final-score'),'72 / 77');
  assert(await page.isHidden('#restart-btn'));
  await page.click('#review-map-btn');assert.equal(await page.locator('.province.correct').count(),72);assert.equal(await page.locator('.province.missed').count(),5);
  await page.click('#exit-btn');await page.click('#menu-btn');assert(await page.isVisible('#start-screen'));
  await page.click('#start-btn');assert.equal(await page.textContent('#score'),'0');assert.equal(await page.locator('.province.correct,.province.missed').count(),0);
});

test('a perfect round can be played again without reloading',async page=>{
  await finishRound(page);assert.equal(await page.textContent('#result-title'),'Perfect score!');
  await page.click('#play-again');assert.equal(await page.textContent('#progress'),'1/77');assert(await page.isVisible('#map-wrap'));
});

test('leaving a round in progress asks first',async page=>{
  await startAndWait(page);await page.dispatchEvent('.province[data-code="'+await targetCode(page)+'"]','click');
  page.once('dialog',d=>d.dismiss());await page.click('#exit-btn');assert(await page.isVisible('#game-screen'));
  page.once('dialog',d=>d.accept());await page.click('#exit-btn');assert(await page.isVisible('#start-screen'));
});

for(const [width,height] of [[320,640],[360,640],[412,839],[1280,720]])
  test('fits a '+width+'x'+height+' screen without scrolling',async page=>{
    await page.setViewportSize({width,height});await startAndWait(page);
    const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,map:document.querySelector('#map-panel').getBoundingClientRect().height,footer:document.querySelector('.game-footer').getBoundingClientRect().bottom}));
    assert(m.w<=width,'horizontal scroll '+m.w);assert(m.h<=height+1,'vertical scroll '+m.h);assert(m.footer<=height+1);assert(m.map>=250,'map too small '+m.map);
    assert(await page.isVisible('#progress'));
  });

(async()=>{
  const server=await serve(),browser=await chromium.launch();let failed=0;
  for(const t of tests){
    if(process.argv[2]&&!t.name.includes(process.argv[2]))continue;
    const context=await browser.newContext(devices['Pixel 7']),page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
    try{await page.goto(server.url);await t.fn(page,server);assert.deepEqual(errors,[]);console.log('ok   '+t.name);}
    catch(e){failed++;console.log('FAIL '+t.name+'\n     '+e.message.split('\n')[0]+(errors.length?' | page errors: '+errors.join('; '):''));}
    await context.close();
  }
  await browser.close();server.close();console.log(failed?failed+' failed':'all passed');process.exit(failed?1:0);
})();
