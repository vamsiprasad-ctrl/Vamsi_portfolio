const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge'});
 try{
 for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[768,1024],[430,932],[390,844],[360,800]]){
 const ctx=await b.newContext({viewport:{width,height}}),p=await ctx.newPage();
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:4818');await p.waitForSelector('.arc-thumb');
 await p.locator('#projects').evaluate(e=>scrollTo({top:e.offsetTop-document.querySelector('header').offsetHeight,behavior:'instant'}));
 const pin=await p.evaluate(()=>ScrollTrigger.getAll().find(t=>t.trigger.id==='projects')?.start??null);
 console.log(width,height,'pin',pin);assert.equal(pin!==null,width>=1050);
 const scroll=async f=>{await p.evaluate(f=>{const t=ScrollTrigger.getAll().find(t=>t.trigger.id==='projects');scrollTo({top:t.start+(t.end-t.start)*f,behavior:'instant'})},f);await p.waitForTimeout(450)};
 const snap=async name=>{if(width===1440)await p.screenshot({path:'portfolio-qa/arc-'+name+'.png'})};
 const geometry=()=>p.locator('.arc-thumb').evaluateAll(els=>els.map(e=>{let r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,getComputedStyle(e).transform]}));
 await snap('first');
 if(pin!==null){await scroll(0);const a=await geometry();await scroll(.17);const m=await geometry();await scroll(1/3);const c=await geometry();assert(m[1][0]>a[1][0]&&m[1][0]<c[1][0]);assert(m[1][1]<a[1][1]&&m[1][1]>c[1][1]);assert.notEqual(a[1][2],m[1][2]);await snap('middle');await scroll(1);await snap('final');assert.match(await p.locator('.arc-controls output').innerText(),/04 \/ 04/);await scroll(1.4);assert(await p.locator('#projects').evaluate(e=>e.getBoundingClientRect().top<0));await scroll(0)}
 else{await p.locator('.arc-stage').evaluate(e=>{const t=(type,x)=>e.dispatchEvent(new TouchEvent(type,{touches:type==='touchstart'?[new Touch({identifier:0,target:e,clientX:x,clientY:10})]:[],changedTouches:[new Touch({identifier:0,target:e,clientX:x,clientY:10})]}));t('touchstart',230);t('touchend',75)});await p.waitForTimeout(650);assert.match(await p.locator('.arc-controls output').innerText(),/02 \/ 04/)}
 await p.locator('.arc-stage').focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(900);
 await p.getByRole('button',{name:'Salesforce',exact:true}).click();assert.match(await p.locator('.arc-controls output').innerText(),/01 \/ 01/);assert.equal(await p.evaluate(()=>ScrollTrigger.getAll().filter(t=>t.trigger.id==='projects').length),0);
 await p.getByRole('button',{name:'Artificial Intelligence',exact:true}).click();assert.match(await p.locator('.arc-controls output').innerText(),/01 \/ 03/);
 await p.locator('.arc-thumb').filter({visible:true}).nth(1).click();await p.waitForTimeout(1000);assert.match(await p.locator('.arc-controls output').innerText(),/02 \/ 03/);
 await p.locator('.arc-case:visible').click();assert(p.url().includes('she-shield'));assert.deepEqual(errors,[]);
 await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
