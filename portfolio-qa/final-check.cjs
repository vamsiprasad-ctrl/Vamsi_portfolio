const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  for(const channel of ['chrome','msedge']){
    const browser=await chromium.launch({channel});
    try{
      const context=await browser.newContext({reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
      const p=await context.newPage();
      for(const [width,height] of [[1440,900],[390,844],[393,852],[844,390]]){
        await p.setViewportSize({width,height});
        await p.goto('http://127.0.0.1:4818/');
        await p.getByRole('button',{name:'Salesforce',exact:true}).click();
        assert.equal(await p.locator('.arc-panels > div:not([hidden])').count(),1);
        await p.locator('.arc-case:visible').first().click();
        await p.goBack();
        assert.equal(await p.locator('.arc-panels > div:not([hidden])').count(),1);
        await p.getByRole('button',{name:'Artificial Intelligence',exact:true}).click();
        assert.equal(await p.locator('.arc-panels > div:not([hidden])').count(),3);
        await p.getByRole('button',{name:'All',exact:true}).click();
        assert.equal(await p.locator('.arc-panels > div:not([hidden])').count(),4);
        if(width<=760){
          await p.locator('.menu').click();
          const preview=p.getByRole('link',{name:'Preview resume PDF'});
          assert.ok(await preview.isVisible());
          assert.ok((await p.request.get(new URL(await preview.getAttribute('href'),p.url()).href)).ok());
          await p.keyboard.press('Escape');
        }else{
        await p.getByRole('button',{name:'Preview PDF'}).click();
        assert.ok(await p.locator('dialog[open]').isVisible());
        await p.keyboard.press('Escape');
        assert.ok(await p.getByRole('button',{name:'Preview PDF'}).evaluate(e=>e===document.activeElement));
        }
        await p.locator('textarea').fill('Portfolio');
        assert.equal(await p.locator('.message-count').innerText(),'9 characters');
        await p.getByRole('button',{name:'Copy email'}).click();
        assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'vamsiprasadpurum@gmail.com');
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        if(channel==='msedge' && [390,1440].includes(width)){
          for(const id of ['home','about','skills','experience','projects','credentials','contact']){
            await p.locator('#'+id).screenshot({path:'portfolio-qa/final-'+width+'-'+id+'.png'});
          }
          if(width===390){
            await p.locator('.menu').click();
            await p.screenshot({path:'portfolio-qa/final-mobile-menu.png'});
            await p.keyboard.press('Escape');
          }
        }
      }
      console.log(channel+' interactive filters, history, preview, clipboard and counter passed.');
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exit(1)});
