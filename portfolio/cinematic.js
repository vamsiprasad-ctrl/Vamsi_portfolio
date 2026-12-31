const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const $=(s,root=document)=>root.querySelector(s);
const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n};
function button(text){const b=el('button','scene-button',text);b.type='button';return b}
function atView(node,fn){
  if(!node)return;
  const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();fn()}},{rootMargin:'80px'});
  io.observe(node);
}
function drag(node,move,end){
  let start;
  node.addEventListener('pointerdown',e=>{if(e.button||!e.isPrimary)return;start={x:e.clientX,y:e.clientY,last:e.clientX,t:performance.now(),active:false,v:0}});
  node.addEventListener('pointermove',e=>{
    if(!start)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!start.active){if(Math.hypot(dx,dy)<6)return;if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx)){start=null;return}start.active=true;node.setPointerCapture(e.pointerId)}
    const t=performance.now();start.v=(e.clientX-start.last)/Math.max(8,t-start.t);start.last=e.clientX;start.t=t;move(dx,dy,e);
  });
  function release(e){if(start?.active){end(e.type==='pointercancel'?0:start.v);node.addEventListener('click',ev=>{ev.stopImmediatePropagation();ev.preventDefault()},{once:true,capture:true,signal:AbortSignal.timeout(150)})}start=null}
  node.addEventListener('pointerup',release);node.addEventListener('pointercancel',release);node.addEventListener('pointerleave',()=>{if(!start?.active)start=null});
}
function opening(){
  let seen=true;try{seen=sessionStorage.getItem('vp-opening');sessionStorage.setItem('vp-opening','1')}catch{}
  if(seen||reduce.matches||location.hash||location.search||scrollY>30)return Promise.resolve();
  return new Promise(resolve=>{
    const dialog=el('dialog','opening'),word=el('div','gravity-word'),mark=$('header .logo').cloneNode(true);
    mark.removeAttribute('href');mark.className='opening-mark';mark.setAttribute('aria-hidden','true');
    const signal=el('i','opening-signal'),skip=button('Skip intro');
    dialog.setAttribute('aria-label','Vamsi portfolio introduction');dialog.append(signal,word,mark,skip);document.body.append(dialog);
    for(const letter of 'VAMSI')word.append(el('b','',letter));
    dialog.showModal();const tl=gsap.timeline({onComplete:finish});let done=false;
    function finish(){if(done)return;done=true;tl.kill();dialog.close();dialog.remove();resolve()}
    skip.onclick=finish;dialog.oncancel=e=>{e.preventDefault();finish()};
    const dest=$('header .logo').getBoundingClientRect(),swing={p:0};
    tl.fromTo(signal,{scale:.3},{scale:1,opacity:1,duration:.22}).to(signal,{scale:3,opacity:0,duration:.36})
      .from(word.children,{x:i=>(i-2)*55,y:i=>i%2?65:-60,rotation:i=>(2-i)*17,opacity:0,stagger:.045,duration:.72,ease:'power3.out'},.18)
      .to(word,{scale:.64,clipPath:'inset(0 48%)',opacity:0,duration:.34},1)
      .fromTo(mark,{opacity:0,scale:.8},{opacity:1,scale:1,duration:.26},1.12)
      .to(swing,{p:1,duration:.95,ease:'none',onUpdate:()=>gsap.set(mark,{rotation:24*Math.exp(-4*swing.p)*Math.cos(10*swing.p)})},1.2)
      .to(mark,{x:dest.x+dest.width/2-innerWidth/2,y:dest.y+dest.height/2-innerHeight/2,scale:dest.width/90,duration:.57,ease:'power2.inOut'},1.98)
      .to(dialog,{opacity:0,duration:.2},2.48);
    tl.timeScale(1.5);
    reduce.addEventListener('change',finish,{once:true});
  });
}
function blueprint(){
 const root=$('#about'),focus=$('#about-focus',root);if(!focus||reduce.matches)return;
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 200 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('blueprint-trace');
 for(const d of ['M2 82V10H76','M196 18V90H122']){const line=document.createElementNS(ns,'path');line.setAttribute('d',d);line.setAttribute('pathLength','1');svg.append(line)}
 const copy=root.querySelectorAll(':scope > div:first-child > p');
 copy.forEach((p,i)=>{if(!p.offsetHeight)return;const rows=Math.max(1,Math.round(p.offsetHeight/parseFloat(getComputedStyle(p).lineHeight)));p.animate([{clipPath:'inset(0 0 100%)'},{clipPath:'inset(0)'}],{duration:Math.min(520,150+rows*90),delay:60*i,easing:'ease-out'})});
 root.append(svg);gsap.fromTo(svg.children,{strokeDashoffset:1},{strokeDashoffset:0,duration:.85,stagger:.1});
}

async function portrait(){
  const photo=$('.hero-photo');if(!photo||reduce.matches||innerWidth<=760||location.hash||scrollY>innerHeight)return;
  try{await photo.decode()}catch{return}
  gsap.fromTo(photo,{clipPath:'inset(100% 0 0)',y:12},{clipPath:'inset(0%)',y:0,duration:.6,ease:'power2.out',clearProps:'clipPath,transform'});
}

function orbit(){
 const map=$('.skill-map');if(!map)return;
 const nodes=[...map.querySelectorAll('.skill-node')],paths=[...map.querySelectorAll('path')];
 nodes.forEach((node,i)=>{
   if(!i)return;
   const edge=paths[i-1],original=edge.getAttribute('d'),offset={x:0,y:0};
   const x=parseFloat(node.style.left),y=parseFloat(node.style.top);
   function position(){node.style.translate=offset.x+'px '+offset.y+'px';edge.setAttribute('d','M50 50 Q50 '+y+' '+(x+offset.x/map.clientWidth*100)+' '+(y+offset.y/map.clientHeight*100))}
   drag(node,(dx,dy,e)=>{if(reduce.matches)return;e.stopPropagation();gsap.killTweensOf(offset);offset.x=gsap.utils.clamp(-18,18,dx*.3);offset.y=gsap.utils.clamp(-14,14,dy*.3);position()},()=>gsap.to(offset,{x:0,y:0,duration:.44,ease:'back.out(1.15)',onUpdate:position,onComplete:()=>edge.setAttribute('d',original)}));
 });
 const reset=button('Reset view');map.after(reset);let angle=0,base=0,tilt=0;
 function draw(){map.style.transform='perspective(950px) rotateX('+tilt+'deg) rotateY('+angle+'deg)';map.style.setProperty('--orbit-y',-angle+'deg')}
 drag(map,(dx,dy)=>{if(reduce.matches)return;angle=gsap.utils.clamp(-38,38,base+dx*.19);tilt=gsap.utils.clamp(-12,12,-dy*.08);draw()},v=>{base=angle;const state={v:tilt,a:angle};gsap.to(state,{v:0,a:gsap.utils.clamp(-38,38,angle+v*4),duration:.45,ease:'back.out(1.15)',onUpdate:()=>{tilt=state.v;base=angle=state.a;draw()}})});
 reset.onclick=()=>{base=angle=tilt=0;draw()};
}
function laptop(){
 const base=el('div','contact-laptop'),lid=el('div','laptop-lid'),canvas=el('canvas');canvas.width=210;canvas.height=110;canvas.setAttribute('aria-hidden','true');lid.append(canvas);base.append(lid);$('#contact > div').append(base);
 const ctx=canvas.getContext('2d');if(!ctx)return;
 function paint(angle){ctx.clearRect(0,0,210,110);for(let i=0;i<360;i++){const lat=Math.asin(1-2*(i+.5)/360),lon=i*2.39996+angle,z=Math.cos(lat)*Math.cos(lon);if(z<0)continue;ctx.fillStyle='rgba(150,195,255,'+(.25+.75*z)+')';ctx.fillRect(105+46*Math.cos(lat)*Math.sin(lon),55+46*Math.sin(lat),1.6,1.6)}}
 paint(0);base.onpointermove=e=>{if(!reduce.matches)paint((e.clientX-base.getBoundingClientRect().left)/base.clientWidth*2)};
 if(!reduce.matches)gsap.from(lid,{rotationX:-76,duration:.85,ease:'power2.out'});
}
if(window.gsap){
 atView($('footer'),()=>{const logo=$('footer .logo');if(logo&&!reduce.matches)gsap.from(logo,{scale:.93,opacity:.55,duration:.4})});
 atView($('#about'),blueprint);atView($('#contact'),laptop);
 const ready=()=>{orbit();opening().then(portrait)};
 if(document.readyState==='complete')ready();else window.addEventListener('load',ready,{once:true});
}
document.addEventListener('click',async event=>{
 const link=event.target.closest('.arc-case');if(!link||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.origin!==location.origin||typeof HTMLDialogElement==='undefined')return;
 event.preventDefault();if(document.querySelector('.study-portal'))return;
 const url=link.href,source=document.querySelector('.active-preview img')?.getBoundingClientRect();
 const modal=el('dialog','study-portal'),close=button('Close case study');modal.setAttribute('aria-label','Project case study');modal.append(close);document.body.append(modal);
 const priorTitle=document.title;history.pushState({study:true},'',url);modal.showModal();
 const finish=()=>{modal.close();modal.remove();document.title=priorTitle;link.focus({preventScroll:true});window.removeEventListener('popstate',finish)};
 window.addEventListener('popstate',finish);function leave(){
   if(close.disabled)return;close.disabled=true;
   const img=$('img',modal),destination=document.querySelector('.active-preview img')?.getBoundingClientRect();
   if(!img||!destination||reduce.matches){history.back();return}
   const r=img.getBoundingClientRect();gsap.to(img,{x:destination.x-r.x,y:destination.y-r.y,scale:destination.width/Math.max(1,r.width),transformOrigin:'0 0',duration:.28,onComplete:()=>{if(modal.open)history.back()}});
 }
 close.onclick=leave;modal.oncancel=e=>{e.preventDefault();leave()};
 try{
   const res=await fetch(url);if(!res.ok)throw Error();const doc=new DOMParser().parseFromString(await res.text(),'text/html'),article=doc.querySelector('article.detail-page');if(!article)throw Error();
   if(!modal.open)return;document.title=doc.title;modal.append(document.importNode(article,true));const img=$('img',modal);
   if(source&&img&&!reduce.matches){const rect=img.getBoundingClientRect();gsap.from(img,{x:source.x-rect.x,y:source.y-rect.y,scale:source.width/Math.max(1,rect.width),transformOrigin:'0 0',duration:.48,ease:'power2.out'})}
 }catch{if(modal.open)location.replace(url)}
});
