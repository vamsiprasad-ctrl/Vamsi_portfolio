const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'msedge'});try{for(const [width,height] of [[320,568],[390,844],[430,932],[768,1024],[1440,900]]){
const p=await b.newPage({viewport:{width,height},reducedMotion:width===320||width>760?'reduce':'no-preference'}),errors=[];
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await p.goto('http://127.0.0.1:4818');await p.waitForSelector('.arc-stage');
if(width<=760){
await p.waitForSelector('.hero-socials');assert.equal(await p.locator('.screen-count').count(),0);assert.equal(await p.locator('.hero-socials a:visible').count(),3);await p.waitForTimeout(width===390?1750:200);
assert.equal(await p.locator('.hero-photo').count(),1);
for(const id of ['about','skills','experience','projects','milestones','certifications','contact']){
 const text=p.locator('#'+id+' label,#'+id+' .expertise-label').first();assert.equal(await text.evaluate(e=>getComputedStyle(e,'::before').content),'none',id);
}
if(width===390)await p.screenshot({path:'portfolio-qa/story-hero.png'});
await p.locator('.menu').click();await p.locator('header nav a[href="#about"]').click();await p.waitForTimeout(700);assert(!(await p.locator('header nav').evaluate(n=>n.classList.contains('open'))));
if(width!==320){const y=await p.locator('#about').evaluate(e=>e.getBoundingClientRect().top);assert(Math.abs(y-56)<5,'snap '+y)}
const more=p.getByText('Read more',{exact:true});await more.click();assert(await p.locator('#about details[open] p').count()>0);await more.click();
await p.getByRole('button',{name:'Zidio Development',exact:true}).click();assert.equal(await p.locator('.job:visible').count(),1);assert.match(await p.locator('.job:visible').innerText(),/Zidio/);
if(width===390){await p.locator('#experience').evaluate(e=>e.scrollIntoView({behavior:'instant'}));await p.waitForTimeout(450);await p.screenshot({path:'portfolio-qa/story-experience.png'})}
await p.locator('#contact textarea').focus();assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).scrollSnapType),'none');
assert(await p.getByRole('button',{name:'Open email draft'}).isVisible());
await p.getByRole('button',{name:'Open email draft'}).click();assert.equal(await p.locator('#contact-your-name').getAttribute('aria-invalid'),'true');
}else{
assert.equal(await p.locator('.screen-count').count(),0);assert.equal(await p.locator('.job:visible').count(),2);if(width===1440){await p.waitForTimeout(700);await p.screenshot({path:'portfolio-qa/story-desktop.png'})}
}
assert.deepEqual(errors,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log(width,height,'passed');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
