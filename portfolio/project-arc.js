export function mountArc(work, cards) {
  const section = work.closest('#projects');
  const stage = document.createElement('div');
  stage.className = 'arc-stage';
  stage.tabIndex = 0;
  stage.setAttribute('aria-label','Project carousel. Use left and right arrows to explore.');
  const panels = document.createElement('div');
  panels.className = 'arc-panels';
  const controls = document.createElement('div');
  controls.className = 'arc-controls';
  controls.innerHTML = '<button type="button" aria-label="Previous project">&#8592;</button><output></output><button type="button" aria-label="Next project">&#8594;</button>';
  work.append(stage, controls, panels);
  const previous = controls.firstElementChild, next = controls.lastElementChild;
  const counter = controls.querySelector('output');
  const items = cards.map(card => {
    const panel = card.querySelector(':scope > div');
    panel.querySelectorAll('.pending,label').forEach(el => el.remove());
    const link = panel.querySelector('a');
    link.classList.add('arc-case');
    panels.append(panel);
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'arc-thumb';
    thumb.setAttribute('aria-label','Show '+panel.querySelector('h3').textContent);
    thumb.append(card.querySelector('img'));
    stage.append(thumb);
    card.remove();
    const item = {card, panel, thumb};
    thumb.onclick = () => go(visible.indexOf(item));
    return item;
  });
  gsap.registerPlugin(ScrollTrigger);
  section.classList.add('arc-showcase');
  if(matchMedia('(max-width:760px) and (prefers-reduced-motion:no-preference)').matches){
    const entrance={angle:-.55};
    gsap.to(entrance,{angle:0,duration:.58,ease:'power2.out',scrollTrigger:{trigger:stage,start:'top 92%',once:true},
      onUpdate:()=>gsap.set(stage,{x:18*Math.sin(entrance.angle),y:30*(1-Math.cos(entrance.angle)),clipPath:'inset(0 0 '+(-entrance.angle*20)+'%)'})});
  }
  const motion = matchMedia('(prefers-reduced-motion:reduce)');
  const state = {position:0};
  let visible = [], active, trigger, travel, width;
  function draw() {
    const count = visible.length;
    if (!count) return;
    const index = Math.min(count-1,Math.max(0,Math.round(state.position)));
    const compact = width < 660;
    const rx = width * (compact ? .56 : .32);
    const ry = stage.clientHeight * (compact ? .28 : .29);
    visible.forEach((item,i) => {
      let angle = (state.position-i)*(count===3 ? 2*Math.PI/3 : Math.PI/2);
      angle = Math.atan2(Math.sin(angle),Math.cos(angle));
      const depth = 1-Math.cos(angle);
      const hidden = depth > 1.72;
      Object.assign(item.thumb.style,{
        transform:'translate(-50%,-50%) translate('+rx*Math.sin(angle)+'px,'+ry*depth+'px) rotate('+angle*8+'deg) scale('+(1-.25*depth)+')',
        zIndex:String(Math.round(100-depth*45)),opacity:String(Math.min(1,Math.max(0,(1.72-depth)*2))),
        visibility:hidden?'hidden':'visible'
      });
      item.thumb.tabIndex=i===index?0:-1;
    });
    if(active!==visible[index]) {
      active?.thumb.classList.remove('active-preview');
      active=visible[index];active.thumb.classList.add('active-preview');
      items.forEach(item=>{item.panel.inert=item!==active;item.panel.style.visibility=item===active?'visible':'hidden'});
      if(!motion.matches) gsap.fromTo(active.panel,{opacity:.25,y:5,clipPath:'inset(5% 0 0)'},{opacity:1,y:0,clipPath:'inset(0%)',duration:.23,overwrite:true});
      counter.value=String(index+1).padStart(2,'0')+' / '+String(count).padStart(2,'0');
      previous.disabled=index===0;next.disabled=index===count-1;
    }
  }
  function go(target) {
    target=Math.max(0,Math.min(visible.length-1,target));
    if(trigger) window.scrollTo({top:trigger.start+(trigger.end-trigger.start)*target/(visible.length-1),behavior:'smooth'});
    else gsap.to(state,{position:target,duration:motion.matches?0:.5,ease:'power2.inOut',overwrite:true,onUpdate:draw});
  }
  previous.onclick=()=>go(Math.round(state.position)-1);
  next.onclick=()=>go(Math.round(state.position)+1);
  stage.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(Math.round(state.position)+(e.key==='ArrowRight'?1:-1))}};
  let origin, previousX, lastTime, velocity, dragging=false;
  stage.addEventListener('dragstart',e=>e.preventDefault());
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.button)return;
    origin={x:e.clientX,position:state.position};previousX=e.clientX;lastTime=performance.now();velocity=0;
  });
  stage.addEventListener('pointermove',e=>{
    if(!origin)return;
    const dx=e.clientX-origin.x;
    if(!dragging&&Math.abs(dx)<6)return;
    dragging=true;stage.setPointerCapture(e.pointerId);
    const t=performance.now();velocity=(e.clientX-previousX)/Math.max(8,t-lastTime);previousX=e.clientX;lastTime=t;
    state.position=Math.max(0,Math.min(visible.length-1,origin.position-dx/Math.max(120,width*.38)));
    if(trigger)window.scrollTo({top:trigger.start+(trigger.end-trigger.start)*state.position/(visible.length-1),behavior:'instant'});
    draw();
  });
  function release(){if(dragging){go(Math.round(state.position-Math.max(-.6,Math.min(.6,velocity*.24))));setTimeout(()=>{dragging=false},0)}origin=null}
  stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);
  stage.addEventListener('pointerleave',()=>{if(!dragging)origin=null});
  stage.addEventListener('click',e=>{if(dragging){e.preventDefault();e.stopImmediatePropagation()}},true);
  let touch;
  stage.addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true});
  stage.addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>34 && Math.abs(dx)>Math.abs(dy)*1.3) go(Math.round(state.position)+(dx<0?1:-1));
    touch=null;
  },{passive:true});
  function layout(){
    trigger?.kill();travel?.kill();trigger=null;
    width=stage.clientWidth;
    const headerHeight=document.querySelector('header').offsetHeight;
    if(visible.length>1 && !motion.matches && innerWidth>=1050 && section.offsetHeight+headerHeight<=innerHeight){
      travel=gsap.fromTo(state,{position:0},{position:visible.length-1,ease:'none',paused:true,onUpdate:draw});
      trigger=ScrollTrigger.create({trigger:section,start:'top top+='+headerHeight,end:'+='+Math.round(innerHeight*.52*(visible.length-1)),pin:true,scrub:.22,animation:travel,anticipatePin:1});
    }
    draw();
    ScrollTrigger.refresh();
  }
  let debounce;
  window.addEventListener('resize',()=>{clearTimeout(debounce);debounce=setTimeout(layout,120)});
  motion.addEventListener('change',layout);
  return (matches,animate)=>{
    gsap.killTweensOf(state);
    visible=items.filter(item=>matches.includes(item.card));
    items.forEach(item=>{item.thumb.hidden=!visible.includes(item);item.panel.hidden=!visible.includes(item)});
    state.position=0;active=null;layout();
    if(animate && trigger){
      window.scrollTo({top:trigger.start,behavior:"instant"});
      ScrollTrigger.update();
      travel.progress(0);
      state.position=0;
      draw();
    }
    if(animate&&!motion.matches)gsap.fromTo(stage,{opacity:.65},{opacity:1,duration:.2});
  };
}
