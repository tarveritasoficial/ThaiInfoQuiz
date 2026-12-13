const assert=require('assert'),{serve,chromium,devices}=require('./helpers');
const tests=[];const test=(name,fn)=>tests.push({name,fn});

test('start, review map, back to menu, start again',async page=>{
  await page.click('#start-btn:not([disabled])');
  await page.evaluate(()=>document.querySelector('#review-map-btn').click());
  await page.click('#exit-btn');await page.click('#exit-btn');await page.click('#start-btn');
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
