(() => {
/* Progressive enhancement: the server-rendered credential lists remain the source. */
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
  hint.textContent = 'Tap to flip. Drag a card aside to shuffle.';
  deck.append(stage,controls,hint);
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
    front.append(number,mark,heading);
    const backTitle=heading.cloneNode(true);
    back.append(backTitle,...row.querySelectorAll('small,a'));
    face.append(front,back);node.append(face);stage.append(node);
    return {node,face,front,back,name,index,flipped:false};
  });
  const n=order.length;
  let progress=0, drag=null, busy=false, width=stage.clientWidth;
  const spring='back.out(1.05)';
  function pose(i){
    const slot=i===0?0:Math.ceil(i/2)*(i%2?-1:1);
    const t=slot/Math.ceil((n-1)/2);
    const spread=Math.min(width*.24,110);
    return {x:t*spread*progress+i*1.5*(1-progress),
      y:(16*Math.abs(t)-6*(1-Math.abs(t)))*progress+i*2*(1-progress),
      rotation:t*(width<400?16:24)*progress+(i%2?1:-1)*i*(1-progress),
      scale:1-i*.015, z:-i*3};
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
    controls.querySelector('output').textContent=String(order[0].index+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
    deck.dataset.ready=String(progress>=.985);
  }
  function shuffle(card,side,bring=false){
    if(busy)return;
    busy=true;
    const node=card.node;
    node.style.zIndex=String(n+2);
    const timeline=gsap.timeline({onComplete:()=>{busy=false;render(true)}});
    const reach=Math.min(width*.31,145);
    timeline.to(node,{x:side*reach,y:-22,rotation:side*22,scale:1.045,duration:reduced.matches?0:.24,ease:'power2.out'});
    timeline.call(()=>{
      order.splice(order.indexOf(card),1);
      if(bring)order.unshift(card);else order.push(card);
      flip(card,false);render(true,card);
      node.style.zIndex=String(n-order.indexOf(card));
    });
    timeline.to(node,{x:()=>pose(order.indexOf(card)).x,y:()=>pose(order.indexOf(card)).y,
      z:()=>pose(order.indexOf(card)).z,rotation:()=>pose(order.indexOf(card)).rotation,
      scale:()=>pose(order.indexOf(card)).scale,duration:reduced.matches?0:.49,ease:spring});
  }
  const [prev,next,turn]=controls.querySelectorAll('button');
  prev.onclick=()=>shuffle(order[n-1],-1,true);
  next.onclick=()=>shuffle(order[0],1);
  turn.onclick=()=>{if(!busy)flip(order[0])};
  order.forEach(card=>{
    flip(card,false);
    const node=card.node;
    node.onpointerdown=e=>{
      if(progress<.985||busy||drag||e.button!==0||e.target.closest('a'))return;
      drag={card,id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:performance.now(),moved:false,pose:pose(order.indexOf(card))};
      node.setPointerCapture(e.pointerId);
    };
    node.onpointermove=e=>{
      if(!drag||drag.card!==card||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved && Math.hypot(dx,dy)<6)return;
      if(!drag.moved && e.pointerType==='touch' && Math.abs(dy)>Math.abs(dx)){drag=null;return}
      drag.moved=true;node.style.zIndex=String(n+3);
      const now=performance.now(),velocity=(e.clientX-drag.last)/Math.max(8,now-drag.time);
      drag.last=e.clientX;drag.time=now;
      gsap.set(node,{x:drag.pose.x+dx,y:drag.pose.y+dy-8,rotation:gsap.utils.clamp(-28,28,drag.pose.rotation+dx*.075+velocity*3),scale:1.045,z:20});
      order.forEach((other,i)=>{if(other!==card)gsap.set(other.node,{x:pose(i).x-dx*.065,rotation:pose(i).rotation-dx*.012})});
    };
    function release(e,cancel){
      if(!drag||drag.card!==card||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,moved=drag.moved;drag=null;
      if(!cancel&&moved&&Math.abs(dx)>Math.min(64,width*.15))shuffle(card,Math.sign(dx));
      else {if(!cancel&&!moved){if(card!==order[0]){order.splice(order.indexOf(card),1);order.unshift(card)}flip(card)}render(true)}
    }
    node.onpointerup=e=>release(e,false);
    node.onpointercancel=e=>release(e,true);
  });
  const mm=gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)',()=>{
    const state={fan:0};
    gsap.timeline({scrollTrigger:{trigger:stage,refreshPriority:-1,start:'top 96%',once:true}})
      .from(stage.children,{opacity:0,top:'22%',duration:.7,stagger:.09,ease:'power2.out',clearProps:'opacity'},0);
    gsap.to(state,{fan:1,ease:'none',scrollTrigger:{trigger:stage,refreshPriority:-1,start:'top 88%',end:'top 54%',scrub:.65},
      onUpdate:()=>{progress=state.fan;if(!drag&&!busy)render()}});
  });
  function sync(){width=stage.clientWidth;if(reduced.matches)progress=1;render()}
  new ResizeObserver(sync).observe(stage);reduced.addEventListener('change',()=>requestAnimationFrame(sync));sync();
}
document.querySelectorAll('#credentials .credential-list').forEach(mountDeck);
requestAnimationFrame(()=>ScrollTrigger.refresh());

})();