const { chromium } = require('playwright');
const fs = require('fs');
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:4818';
const widths = [320,360,375,390,414,430,768,1024,1280,1366,1440,1920];
async function run(channel) {
  const browser = await chromium.launch({channel});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
    page.on('requestfailed',r=>{if(!r.url().startsWith('mailto:')) errors.push(r.url())});
    await page.addInitScript(()=>{
      window.metrics={cls:0,lcp:null};
      for(const type of ['layout-shift','largest-contentful-paint']){
        new PerformanceObserver(list=>list.getEntries().forEach(e=>{
          if(type==='layout-shift'&&!e.hadRecentInput)window.metrics.cls+=e.value;
          if(type==='largest-contentful-paint')window.metrics.lcp=e.startTime;
        })).observe({type,buffered:true});
      }
    });
    await page.goto(base);
    const xml=await(await page.request.get(base+'/sitemap.xml')).text();
    const urls=Array.from(xml.matchAll(/<loc>([^<]+)/g),m=>m[1]);
    const targets=new Set();
    for(const url of [...urls,base+'/404.html']){
      await page.goto(url);
      assert.equal(await page.locator('h1').count(),1);
      for(const width of widths){
        await page.setViewportSize({width,height:width===1024?600:900});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),url+' overflow '+width);
      }
      for(const link of await page.locator('a[href],img[src],link[rel=icon]').evaluateAll(es=>es.map(e=>e.href||e.src))) if(link.startsWith(base))targets.add(link);
    }
    for(const url of targets)assert.ok((await page.request.get(url)).ok(),url);
    await page.goto(base); await page.setViewportSize({width:1440,height:900});
    for(const id of ['experience','projects']){
      const loc=page.locator('#'+id);
      await loc.evaluate(el=>scrollTo({top:el.offsetTop+100,behavior:'instant'}));await page.waitForTimeout(80);
      if(id==='experience')assert.equal(await loc.locator(':scope > div').first().evaluate(e=>getComputedStyle(e).position),'sticky');
      assert.equal(await page.locator('header nav [aria-current]').textContent(),id==='projects'?'Projects':'Experience');
      if(id==='experience')assert.ok(await page.locator('.current-job').count());
      assert.ok(await page.locator('header').evaluate(e=>Number(e.style.getPropertyValue('--reading'))>0));
    }
    assert.equal(await page.locator('#work .arc-case').count(),4);
    await page.locator('#work .arc-case').first().click();
    assert.ok(page.url().endsWith('/projects/salesforce-vehicle-booking-system/'));
    await page.goto(base+'/contact/');
    await page.locator('form button').click();
    assert.equal(await page.locator('[aria-invalid=true]').count(),4);
    await page.getByLabel('Your name').fill('QA User');await page.getByLabel('Your email').fill('broken');
    await page.getByLabel('Subject').fill('A & B');await page.getByLabel('Message',{exact:true}).fill('Text + question?');
    await page.locator('form button').click();assert.equal(await page.locator('[aria-invalid=true]').count(),1);
    await page.getByLabel('Your email').fill('qa@example.com');
    await page.locator('form button').click();
    assert.match(await page.locator('.draft-status').innerText(),/not configured/);
    await page.setViewportSize({width:390,height:844});await page.locator('.menu').click();
    assert.ok(await page.locator('main').evaluate(e=>e.inert));assert.ok(await page.locator('.mobile-download').isVisible());
    await page.keyboard.press('Escape');assert.equal(await page.locator('.menu').getAttribute('aria-expanded'),'false');
    await page.locator('.menu').click();await page.locator('nav#primary-navigation a[href="/experience/"]').click();
    assert.ok(page.url().endsWith('/experience/'));
    assert.equal(await page.locator('.menu').getAttribute('aria-expanded'),'false');
    await page.goto(base);await page.locator('footer > a:last-child').click();await page.waitForTimeout(90);assert.equal(await page.evaluate(()=>scrollY),0);
    const downloadPromise=page.waitForEvent('download');await page.locator('.intro a[download]').click();assert.equal((await downloadPromise).suggestedFilename(),'profile.pdf');
    for(const [name,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
      await page.setViewportSize({width,height});await page.goto(base);await page.evaluate(async()=>{for(const i of document.images)i.loading='eager';await Promise.all([...document.images].map(i=>i.decode()))});
      if(channel==='msedge') await page.screenshot({path:'portfolio-qa/after-'+name+'.png',fullPage:true});
    }
    await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:1440,height:900});await page.goto(base);await page.waitForTimeout(1100);
    const metrics=await page.evaluate(()=>({...window.metrics,jsBytes:performance.getEntriesByType('resource').filter(e=>e.name.includes('app.js')).reduce((sum,e)=>sum+e.decodedBodySize,0)}));
    for(const id of ['about','stats','skills','experience','projects','contact']){
      await page.locator('#'+id).first().evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));await page.waitForTimeout(90);
    }
    assert.equal(await page.locator('.arc-thumb').count(),4);assert.equal(await page.locator('.skill-node').count(),5);
    assert.deepEqual(errors.filter(e=>!e.includes('mailto:')),[]);
    console.log(channel,JSON.stringify({routes:urls.length+1,widths:widths.length,internalTargets:targets.size,metrics}));
  } finally {await browser.close()}
}
(async()=>{for(const channel of ['msedge','chrome'])await run(channel)})().catch(e=>{console.error(e);process.exit(1)});
