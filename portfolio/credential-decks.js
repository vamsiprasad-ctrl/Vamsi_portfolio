(() => {
/* Progressive enhancement: the server-rendered credential lists remain the source. */
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if(!window.gsap || !window.ScrollTrigger)return;
gsap.registerPlugin(ScrollTrigger);

let openCard=null;
function mountDeck(list) {
  const rows = [...list.children];
  const title = list.getAttribute('aria-label');
  const deck = document.createElement('div');
  deck.className = 'physical-deck';
  deck.setAttribute('role','group');
  deck.setAttribute('aria-label',title);
  const stage = document.createElement('div');
  stage.className = 'deck-stage';
  const controls = document.createElement('div');
  controls.className = 'deck-controls';
  controls.innerHTML = '<button type="button" aria-label="Previous card">&#8592;</button><output aria-live="polite"></output><button type="button" aria-label="Next card">&#8594;</button><button type="button" class="deck-flip">Flip card</button>';
  const hint = document.createElement('p');
  hint.className = 'deck-hint';
  hint.textContent = 'Swipe to explore · Tap to flip';
  const indicators=document.createElement('div');
  indicators.className='deck-indicators';
  indicators.setAttribute('aria-hidden','true');
  rows.forEach(()=>indicators.append(document.createElement('i')));
  deck.append(stage,controls,indicators,hint);
  list.replaceWith(deck);

  const order = rows.map((row,index)=>{
    const node = document.createElement('div');
    node.className = 'hand-card';
    const face = document.createElement('div');
    face.className = 'hand-faces';
    const front = document.createElement('div'), back = document.createElement('div');
    front.className = 'hand-front'; back.className = 'hand-back';
    const label=row.querySelector('strong');
    const name=label.querySelector('.trail-count')?'110+ Trailhead Badges':label.textContent.trim();
    const mark=row.querySelector('.credential-mark');
    const number=document.createElement('small');
    number.textContent=String(index+1).padStart(2,'0')+' / '+String(rows.length).padStart(2,'0');
    const heading=document.createElement('strong');heading.textContent=name;
    const kind=document.createElement('small');
    const achievement=row.dataset.kind==='milestone';
    kind.textContent=achievement?'Achievement  /  VP':'Credential';
    number.append('  ·  ',kind.textContent);
    const meta=row.querySelector('small')?.cloneNode(true);
    front.append(number,mark,heading);
    if(meta)front.append(meta);
    if(achievement && label.querySelector('.trail-count')){heading.textContent='Trailhead Badges';const figure=document.createElement('em');figure.textContent='110+';heading.prepend(figure)}

    const backTitle=heading.cloneNode(true);
    back.append(backTitle,...row.querySelectorAll('small,a'));
    face.append(front,back);node.append(face);stage.append(node);
    return {node,face,front,back,name,index,flipped:false};
  });
  const n=order.length;
  let progress=0, drag=null, busy=false, width=stage.clientWidth;
  let scattered=false;
  const spring='back.out(1.05)';
  function pose(i){
    const fraction=i/(n-1);
    const card=order[0].node;
    const clearance=Math.max(0,(width-card.offsetWidth)/2-8);
    const angle=Math.min(32,Math.asin(Math.min(1,clearance/card.offsetHeight))*180/Math.PI);
    return {x:0,y:fraction*4,rotation:(.32-fraction*1.32)*angle*progress,scale:1-fraction*.025,z:-i*2};

  }
  function flip(card, value=!card.flipped){
    if(value && openCard && openCard!==card)flip(openCard,false);
    if(value)openCard=card;
    else if(openCard===card)openCard=null;
    card.flipped=value;
    card.face.style.transform='rotateY('+(value?180:0)+'deg)';
    card.front.inert=value;card.back.inert=!value;
    card.front.setAttribute('aria-hidden',String(value));card.back.setAttribute('aria-hidden',String(!value));
  }
  function render(animate=false,skip=null){
    if(reduced.matches)progress=1;
    order.forEach((card,i)=>{
      if(card===skip)return;
      card.node.style.zIndex=String(n-i);
      const target=pose(i);
      if(animate&&!reduced.matches)gsap.to(card.node,{...target,duration:.52,ease:spring,overwrite:true});
      else gsap.set(card.node,target);
    });
    Array.from(indicators.children).forEach((dot,i)=>dot.classList.toggle('current',i===order[0].index));
    controls.querySelector('output').textContent=String(order[0].index+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
    deck.dataset.ready=String(progress>=.985);
  }
  function shuffle(card,side,bring=false){
    if(busy||progress<.985)return;
    flip(order[0],false);
    busy=true;
    const node=card.node;
    node.style.zIndex=String(n+2);
    const timeline=gsap.timeline({onComplete:()=>{busy=false;render(true)}});
    const reach=Math.max(10,Math.min(128,(width-node.offsetWidth)/2-8));
    timeline.to(node,{x:side*reach,y:-22,rotation:side*8,scale:1.045,duration:reduced.matches?0:.24,ease:'power2.out'});
    timeline.call(()=>{
      order.splice(order.indexOf(card),1);
      if(bring)order.unshift(card);else order.push(card);
      flip(card,false);render(true,card);
      node.style.zIndex=String(n-order.indexOf(card));
    });
    timeline.to(node,{x:()=>pose(order.indexOf(card)).x,y:()=>pose(order.indexOf(card)).y,
      z:()=>pose(order.indexOf(card)).z,rotation:()=>pose(order.indexOf(card)).rotation,
      scale:()=>pose(order.indexOf(card)).scale,duration:reduced.matches?0:.40,ease:spring});
  }
  const [prev,next,turn]=controls.querySelectorAll('button');
  if(title==='Milestones'){
    const toggle=document.createElement('button'),reset=document.createElement('button');
    toggle.type=reset.type='button';toggle.textContent='Scatter';reset.textContent='Reset';
    toggle.onclick=()=>{if(busy||drag)return;scattered=!scattered;toggle.textContent=scattered?'Gather':'Scatter';render(true)};
    reset.onclick=()=>{if(busy||drag)return;scattered=false;toggle.textContent='Scatter';order.forEach(c=>flip(c,false));order.sort((a,b)=>a.index-b.index);render(true)};
    controls.append(toggle,reset);
  }
  prev.onclick=()=>shuffle(order[n-1],-1,true);
  next.onclick=()=>shuffle(order[0],1);
  turn.onclick=()=>{if(!busy && progress>=.985)flip(order[0])};
  deck.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();(e.key==='ArrowLeft'?prev:next).click();
  };
  order.forEach(card=>{
    flip(card,false);
    const node=card.node;
    let hoverTimer;
    node.onpointerdown=e=>{
      clearTimeout(hoverTimer);
      if(progress<.985||busy||drag||e.button!==0||e.target.closest('a'))return;
      drag={card,id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:performance.now(),moved:false,pose:pose(order.indexOf(card))};
      node.setPointerCapture(e.pointerId);
    };
    node.onpointermove=e=>{
      if(e.pointerType==='mouse'&&!e.buttons&&!busy&&!drag&&card!==order[0]){
        clearTimeout(hoverTimer);
        hoverTimer=setTimeout(()=>{if(node.matches(':hover')&&!busy&&!drag&&card!==order[0])shuffle(card,order.indexOf(card)%2?-1:1,true)},140);
      }

      if(title==='Certifications and Milestones'&&!reduced.matches){
        const r=node.getBoundingClientRect();
        node.style.setProperty('--shine-x',100*(e.clientX-r.left)/r.width+'%');
        node.style.setProperty('--shine-y',100*(e.clientY-r.top)/r.height+'%');
      }
      if(!drag && !busy && card===order[0] && e.pointerType==='mouse' && !reduced.matches && progress>=.985){
        const r=node.getBoundingClientRect();
        node.style.setProperty('--tilt',((e.clientX-r.left)/r.width*5-2.5)+'deg');
      }
      if(!drag||drag.card!==card||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved && Math.hypot(dx,dy)<6)return;
      if(!drag.moved && e.pointerType==='touch' && Math.abs(dy)>Math.abs(dx)){drag=null;return}
      drag.moved=true;node.style.zIndex=String(n+3);
      const now=performance.now(),velocity=(e.clientX-drag.last)/Math.max(8,now-drag.time);
      drag.velocity=velocity;drag.last=e.clientX;drag.time=now;
      gsap.set(node,{x:gsap.utils.clamp(-(width-node.offsetWidth)*.32,(width-node.offsetWidth)*.32,drag.pose.x+dx),y:drag.pose.y+gsap.utils.clamp(-10,10,dy*.2)-6,rotation:gsap.utils.clamp(-9,9,drag.pose.rotation+dx*.055+velocity),scale:1.045,z:20});
      order.forEach((other,i)=>{if(other!==card)gsap.set(other.node,{x:pose(i).x-dx*.065,rotation:pose(i).rotation-dx*.012})});
    };
    function release(e,cancel){
      if(!drag||drag.card!==card||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,moved=drag.moved,fast=performance.now()-drag.time<100 && Math.abs(drag.velocity||0)>.55;drag=null;
      if(!cancel&&moved&&(Math.abs(dx)>Math.min(64,width*.15)||(fast&&Math.abs(dx)>18)))shuffle(card,Math.sign(dx));
      else {if(!cancel&&!moved){if(card!==order[0]){shuffle(card,order.indexOf(card)%2?-1:1,true);return}flip(card)}render(true)}
    }
    node.onpointerleave=()=>{clearTimeout(hoverTimer);node.style.removeProperty('--tilt')};
    node.onpointerup=e=>release(e,false);
    node.onpointercancel=e=>release(e,true);
  });
  const mm=gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)',()=>{
    const state={fan:0};
    const section=deck.parentElement;
    const dealing=innerWidth<=760 && title==='Certifications and Milestones';
    gsap.timeline({scrollTrigger:{trigger:section,refreshPriority:-1,start:'top 92%',once:true}})
      .from(section.querySelector('label'),{opacity:0,y:5,duration:.24})
      .from(section.querySelector('h2'),{clipPath:'inset(95% 0 0)',duration:.35},.1)
      .from(stage,{opacity:0,y:dealing?4:16,x:dealing?-15:0,rotation:dealing?-3:0,duration:.45},.23)
      .to(state,{fan:1,duration:.66,ease:'power2.out',onUpdate:()=>{progress=state.fan;render()}},.48)
      .from([controls,indicators],{opacity:0,y:4,duration:.22},.96);
  });
  function sync(){width=stage.clientWidth;if(reduced.matches)progress=1;render()}
  new ResizeObserver(sync).observe(stage);reduced.addEventListener('change',()=>requestAnimationFrame(sync));sync();
}
document.querySelectorAll('#credentials .credential-list').forEach(mountDeck);
requestAnimationFrame(()=>ScrollTrigger.refresh());

})();