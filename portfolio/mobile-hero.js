(() => {
  const media=gsap.matchMedia();
  const ids=['home','about','skills','experience','projects','milestones','certifications','contact'];
  const screens=ids.map(id=>document.getElementById(id));
  const header=document.querySelector('header'),nav=header.querySelector('nav');
  const make=(tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el};
  media.add('(max-width:760px)',()=>{
    const root=document.documentElement, undo=[],controller=new AbortController(),signal=controller.signal;
    root.classList.add('mobile-story');
    const socials=make('div','','hero-socials');
    socials.setAttribute('role','group');socials.setAttribute('aria-label','Social profiles');
    const profiles=[
      ['LinkedIn',document.querySelector('footer p a').href,null],
      ['GitHub','https://github.com/vamsiprasad-ctrl','/assets/github.svg'],
      ['Trailhead','https://lnkd.in/dnDNHFgw','/assets/credentials/ranger.png']
    ];
    for(const [name,url,src] of profiles){
      const link=make('a','');link.href=url;link.target='_blank';link.rel='noopener';link.setAttribute('aria-label',name+' profile');link.title=name;
      const icon=src?document.createElement('img'):document.querySelector('footer p a svg').cloneNode(true);
      if(src){icon.src=src;icon.alt=''}
      link.append(icon);socials.append(link);
    }
    screens[0].append(socials);
    const explore=make('a','Scroll to explore ↓','hero-explore');explore.href='#about';screens[0].append(explore);
    const observe=new IntersectionObserver(()=>{
      const current=screens.reduce((best,s,i)=>s.getBoundingClientRect().top<innerHeight*.42?i:best,0);
      nav.querySelectorAll('[data-screen]').forEach(a=>{if(a.dataset.screen===ids[current])a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
    },{rootMargin:'-36% 0px -55% 0px'});
    screens.forEach(s=>observe.observe(s));
    for(const id of ['milestones','certifications']){
      const a=make('a',id[0].toUpperCase()+id.slice(1));a.href='#'+id;
      nav.querySelector('a[href="/contact/"]').before(a);undo.push(()=>a.remove());
    }
    for(const a of nav.querySelectorAll('a:not([download])')){
      const href=a.getAttribute('href'), id=a.hash.slice(1)||a.pathname.split('/')[1]||'home';
      if(!ids.includes(id))continue;
      a.href='#'+id;a.dataset.screen=id;undo.push(()=>{a.setAttribute('href',href);delete a.dataset.screen});
    }
    function fold(nodes,title){
      nodes=[...nodes];if(!nodes.length)return;
      const d=document.createElement('details'),sm=make('summary',title),body=make('div','','fold-body');
      nodes[0].before(d);d.className='story-fold';d.append(sm,body);nodes.forEach(n=>body.append(n));
      d.addEventListener('toggle',()=>{if(d.open&&!matchMedia('(prefers-reduced-motion:reduce)').matches)body.animate([{opacity:.3,transform:'translateY(-4px)'},{opacity:1,transform:'none'}],{duration:250});ScrollTrigger.refresh()},{signal});
      undo.push(()=>{nodes.forEach(n=>d.before(n));d.remove()});return d;
    }
    fold(screens[1].querySelectorAll(':scope > div:first-child > p:not(:first-of-type)'),'Read more');
    const focus=document.querySelector('#about-focus');fold([focus.querySelector('ul')],'My Focus');
    const edu=document.querySelector('#stats .education');const education=fold([edu],'Education');document.querySelector('#stats').after(education);
    // Restore the education row to its grid when leaving the mobile breakpoint.
    undo.push(()=>document.querySelector('#stats').append(education));
    const jobs=[...document.querySelectorAll('#timeline .job')],switcher=make('div','','company-switch');
    switcher.setAttribute('role','group');switcher.setAttribute('aria-label','Select employer');jobs[0].before(switcher);
    function selectJob(index){
      jobs.forEach((job,i)=>{job.hidden=i!==index;switcher.children[i].setAttribute('aria-pressed',String(i===index))});
      switcher.style.setProperty('--company-index',index);
      ScrollTrigger.refresh();
    }
    jobs.forEach((job,i)=>{const b=make('button',job.querySelector('h3').textContent);b.type='button';switcher.append(b);b.onclick=()=>selectJob(i);fold([job.querySelector('ul')],'Responsibilities')});
    selectJob(0);
    undo.push(()=>{jobs.forEach(j=>j.hidden=false);switcher.remove()});
    const form=screens[7].querySelector('form');
    if(!form.dataset.endpoint.startsWith('https://formspree.io/f/')){
      const note=form.querySelector('small'),submit=form.querySelector('button'),old=note.textContent,oldButton=submit.textContent;
      note.textContent='Review and send your message in your email app.';submit.textContent='Open email draft';
      undo.push(()=>{note.textContent=old;submit.textContent=oldButton});
    }
    function keyboard(){root.classList.toggle('keyboard-active',!!visualViewport && visualViewport.height<innerHeight*.8)}
    window.visualViewport?.addEventListener('resize',keyboard,{signal});
    requestAnimationFrame(()=>ScrollTrigger.refresh());
    return ()=>{controller.abort();observe.disconnect();socials.remove();explore.remove();undo.reverse().forEach(f=>f());root.classList.remove('mobile-story','keyboard-active')};
  });
  media.add('(max-width:760px) and (prefers-reduced-motion:no-preference)',()=>{
    const home=screens[0], timeline=gsap.timeline({defaults:{duration:.34,ease:'power2.out'}});
    const reveal=(selector,at)=>timeline.from(home.querySelector(selector),{clipPath:'inset(100% 0 0)',y:5},at);
    timeline.from(header.querySelector('.logo'),{opacity:.15,scale:.9},0);
    reveal('.intro > b',.22);reveal('h1',.32);reveal('.hero-title small',.49);reveal('.hero-word',.63);
    timeline.from(home.querySelector('.hero-photo'),{clipPath:'inset(100% 0 0)',duration:.55},.76)
      .from(home.querySelectorAll('.hero-docs a[download],.hero-connect .btn'),{opacity:0,y:5,stagger:.05},1.13)
      .from('.hero-explore',{opacity:0},1.36);
    function enter(trigger){return gsap.timeline({scrollTrigger:{trigger,start:'top 88%',once:true,refreshPriority:-1}})}
    enter(screens[1]).from('#about > div:first-child > p:first-of-type,#about .story-fold summary',{y:6,opacity:.35,stagger:.07,duration:.28});
    enter(screens[3]).from('.company-switch',{clipPath:'inset(0 100% 0 0)',duration:.43}).from('#timeline .job:first-of-type .card',{opacity:.4,x:8,duration:.3},.16);
    enter(screens[7]).from('#contact h2',{clipPath:'inset(0 0 90%)',duration:.38}).from('#contact input,#contact textarea',{opacity:.45,y:5,stagger:.05,duration:.28},.15);
  });
})();
