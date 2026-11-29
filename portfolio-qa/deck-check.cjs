const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process');
(async()=>{const b=await chromium.launch({channel:'msedge'});try{
for(const mobile of [false,true]){
 const ctx=await b.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const c=await ctx.newCDPSession(p);
 await p.goto('http://127.0.0.1:4818/');const deck=p.locator('.physical-deck').nth(1),stage=deck.locator('.deck-stage');
 await stage.waitFor();await p.waitForTimeout(350);
 async function scroll(frac){await stage.evaluate((e,f)=>scrollTo({top:scrollY+e.getBoundingClientRect().top-innerHeight*f,behavior:'instant'}),frac);await p.waitForTimeout(900)}
 const cards=deck.locator('.hand-card'),transform=()=>cards.last().evaluate(e=>getComputedStyle(e).transform);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'credential-demo-'));let frames=0;
 if(!mobile){
 await scroll(1.05);
 c.on('Page.screencastFrame',async e=>{fs.writeFileSync(path.join(dir,String(frames++).padStart(5,'0')+'.jpg'),Buffer.from(e.data,'base64'));await c.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});
 await c.send('Page.startScreencast',{format:'jpeg',quality:72,maxWidth:880,maxHeight:550});
 }
 await scroll(.94);const initial=await transform();await scroll(.71);const middle=await transform();await scroll(.35);const end=await transform();assert(initial!==middle&&middle!==end);assert.equal(await deck.getAttribute('data-ready'),'true');
 const card=cards.first(),box=await card.boundingBox(),x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
 if(mobile){await p.touchscreen.tap(x,y)}else{await p.mouse.click(x,y)}
 await p.waitForTimeout(600);assert.equal(await card.locator('.hand-back').getAttribute('aria-hidden'),'false');
 if(mobile){await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=9;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*10,y:y+2}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+96,y-16,{steps:18});await p.mouse.up()}
 await p.waitForTimeout(850);assert.match(await deck.locator('output').innerText(),/02/);
 await deck.getByRole('button',{name:'Previous card'}).focus();await p.keyboard.press('Enter');await p.waitForTimeout(850);assert.match(await deck.locator('output').innerText(),/01/);
 await scroll(.94);assert.equal(await deck.getAttribute('data-ready'),'false');
 if(!mobile){await c.send('Page.stopScreencast');assert(frames>10);cp.execFileSync(process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',['-c','from PIL import Image;from pathlib import Path;import sys;frames=[Image.open(p).copy() for p in sorted(Path(sys.argv[1]).glob("*.jpg"))[::3]];frames[0].save("portfolio-qa/credential-deck-demo.gif",save_all=True,append_images=frames[1:],duration=85,loop=0)',dir])}
 await p.emulateMedia({reducedMotion:'reduce'});await scroll(.35);assert.equal(await deck.getAttribute('data-ready'),'true');assert.deepEqual(errors,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log(mobile?'Touch passed':'Mouse and recording passed');await ctx.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
