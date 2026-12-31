const{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{let b=await chromium.launch({channel:'msedge'});try{for(const [w,route] of [[1440,'/'],[390,'/skills/'],[320,'/']]){
let p=await b.newPage({viewport:{width:w,height:900}});let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:4818'+route);await p.waitForSelector('.skill-node');await p.waitForTimeout(400);
if(route==='/')await p.getByRole('button',{name:'Skip intro'}).click();
await p.locator('.skill-map').scrollIntoViewIfNeeded();await p.waitForTimeout(1200);
assert(!(await p.locator('.skill-map').evaluate(e=>e.inert)));let n=0;
for(const node of await p.locator('.skill-node').all()){await node.click();for(const btn of await p.locator('.skill-choices button').all()){await btn.click();assert.equal(await p.locator('.skill-detail h4').innerText(),await btn.innerText());n++;for(const a of await p.locator('.skill-cases a').all())assert((await p.request.get(await a.getAttribute('href').then(x=>'http://127.0.0.1:4818'+x))).ok())}}
assert.equal(n,15);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await p.emulateMedia({reducedMotion:'reduce'});assert(!(await p.locator('.skill-map').evaluate(e=>e.inert)));await p.close();console.log(w,route,'passed')
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
