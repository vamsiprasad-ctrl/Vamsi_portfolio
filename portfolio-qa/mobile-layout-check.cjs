const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
(async()=>{const b=await chromium.launch({channel:'msedge'});try{
for(const [width,height] of [[320,568],[360,800],[375,812],[390,844],[412,915],[430,932],[1440,900],[1920,1080]]){
const p=await b.newPage({viewport:{width,height},reducedMotion:width>760?'reduce':'no-preference'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hero-check-'));let frames=0,c;
if(width===390){c=await p.context().newCDPSession(p);c.on('Page.screencastFrame',async e=>{fs.writeFileSync(path.join(dir,String(frames++).padStart(4,'0')+'.jpg'),Buffer.from(e.data,'base64'));await c.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});await c.send('Page.startScreencast',{format:'jpeg',quality:75})}
await p.goto('http://127.0.0.1:4818/');await p.waitForTimeout(1200);
if(c){await c.send('Page.stopScreencast');assert(frames>4);cp.execFileSync(process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',['-c','from PIL import Image;from pathlib import Path;import sys;f=[Image.open(p).copy() for p in sorted(Path(sys.argv[1]).glob("*.jpg"))];f[0].save("portfolio-qa/mobile-hero-entrance.gif",save_all=True,append_images=f[1:],duration=55,loop=0)',dir])}
if(width<=760){
const boxes=await p.evaluate(()=>['header','#home .intro > b','#home h1','#home .hero-title small','#home .hero-word','.hero-photo','.hero-docs [download]'].map(s=>{let r=document.querySelector(s).getBoundingClientRect();return [r.top,r.bottom,r.left,r.right]}));
for(let i=1;i<boxes.length;i++){assert(boxes[i][0]>=boxes[i-1][1]-2,JSON.stringify(boxes));assert(boxes[i][2]>=-1&&boxes[i][3]<=width+1)}
assert.equal(await p.locator('#home .badges:visible,#about .about-art img:visible').count(),0);
assert.equal(await p.locator('#home a.btn:visible').count(),2);
const focus=await p.locator('#about-focus').boundingBox(),bio=await p.locator('#about > div').first().boundingBox(),stats=await p.locator('#stats').boundingBox();
assert(focus.y>=bio.y+bio.height-1&&stats.y>=focus.y+focus.height-1);
await p.locator('.menu').click();assert(await p.getByText('Preview resume PDF',{exact:true}).isVisible());await p.keyboard.press('Escape');
if(width===390){
await p.screenshot({path:'portfolio-qa/mobile-revision-hero.png'});
await p.locator('#about').scrollIntoViewIfNeeded();await p.waitForTimeout(800);await p.locator('#about').screenshot({path:'portfolio-qa/mobile-revision-about.png'});
for(const id of ['skills','experience','projects','milestones','certifications','contact']){await p.locator('#'+id).scrollIntoViewIfNeeded();await p.waitForTimeout(500)}
await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.screenshot({path:'portfolio-qa/mobile-revision-full.png',fullPage:true})
}
}else{assert(await p.locator('#home .badges').isVisible());assert(await p.locator('#about img').first().isVisible());if(width===1440)await p.screenshot({path:'portfolio-qa/mobile-revision-desktop-after.png'})}
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);console.log(width,height,'passed');await p.close()
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
