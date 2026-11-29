const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try {
 for(const [width,height] of [[320,568],[360,800],[390,844],[430,932],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:width===320?'reduce':'no-preference'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4818/');
 if(width!==320){await page.getByRole('button',{name:'Skip intro'}).click();await page.waitForTimeout(1200)}
 assert(await page.locator('.hero-photo').isVisible());
 for(const id of ['about','skills','experience','projects','credentials','contact']){
 await page.locator('#'+id).evaluate(e=>e.scrollIntoView({behavior:'instant'}));await page.waitForTimeout(100);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+id+' overflow');
 }
 assert.equal(await page.locator('.journey-pass img').count(),1);
 const pass=page.locator('.journey-pass>b'),first=await pass.innerText();
 await page.getByRole('button',{name:'Next company',exact:true}).click();assert.notEqual(await pass.innerText(),first);
 assert(await page.locator('.laptop-lid canvas').count());
 if([390,1440].includes(width)){await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(350);await page.screenshot({path:'portfolio-qa/cine-after-'+width+'.png'})}
 console.log(width+'x'+height,'runtime',errors,'navigation ms',await page.evaluate(()=>Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)));assert.deepEqual(errors,[]);
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
