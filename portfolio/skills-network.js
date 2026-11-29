(() => {
 const section=document.querySelector('#skills'), original=section.querySelector('.expertise-grid');
 const descriptions={
  'Salesforce Administration':'Configure objects, fields and permissions around the way teams manage customer records.',
  'Apex':'Write server-side logic for operations that need more control than declarative automation offers.',
  'SOQL':'Query Salesforce records and relationships to retrieve the fields an application needs.',
  'Flow Builder':'Build record-driven workflows and guide users through repeatable business processes.',
  'REST APIs':'Exchange records between applications through structured HTTP requests.',
  'Salesforce Security':'Control access to records, objects and fields according to user responsibilities.',
  'Python':'Process images, prepare data and implement the logic behind computer vision applications.',
  'Lightning Web Components':'Build reusable interfaces for people working with Salesforce data.',
  'Generative AI':'Explore how prompts and model outputs can support drafting and summarization.',
  'Machine Learning':'Use patterns learned from data to make predictions or classify observations.',
  'Business Process Automation':'Turn a repeatable sequence of manual tasks into a rules-based workflow.',
  'Power BI':'Build interactive dashboards that let users explore patterns and trends.',
  'Pandas':'Clean, join and summarize tabular datasets before analysis.',
  'NumPy':'Use numerical arrays to perform efficient calculations on image and sensor data.',
  'Excel':'Organize records, check values and summarize data with formulas and pivot tables.'
 };
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
 const svgNS='http://www.w3.org/2000/svg';
 const svg=(tag,attrs)=>{const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
 const categories=[...original.children].map(card=>({name:card.querySelector('h3').textContent,icon:card.querySelector('.skill-card-head').firstElementChild,skills:[...card.querySelectorAll('li')].map(li=>({name:li.textContent,projects:JSON.parse(li.dataset.projects)}))}));
 const shell=make('div','skill-network'),map=make('div','skill-map'),panel=make('div','skill-inspector');
 const paths=svg('svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':'true'});
 map.append(paths);shell.append(map,panel);
 const points=[[50,50],[18,21],[82,21],[18,79],[82,79]],nodes=[],edges=[];
 categories.forEach((cat,i)=>{
   const [x,y]=points[i],node=make('button','skill-node');node.type='button';node.style.left=x+'%';node.style.top=y+'%';node.setAttribute('aria-controls','skill-inspector');
   node.append(cat.icon.cloneNode(true),make('strong','',cat.name));map.append(node);nodes.push(node);
   if(i){const path=svg('path',{d:'M50 50 C'+x+' 50 50 '+y+' '+x+' '+y,pathLength:1,'vector-effect':'non-scaling-stroke'});paths.append(path);edges[i]=path}
 });
 const pulse=svg('circle',{r:1,visibility:'hidden'});paths.append(pulse);
 panel.id='skill-inspector';
 const heading=make('h3'),choices=make('div','skill-choices'),detail=make('div','skill-detail');
 detail.setAttribute('aria-live','polite');panel.append(heading,choices,detail);
 original.replaceWith(shell);
 let current=-1,pulseTween;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 function showSkill(skill,i){
   const title=make('h4');
   const iconFiles={Python:'python',Pandas:'pandas',NumPy:'numpy'};
   const icon=iconFiles[skill.name]?make('img'):categories[i].icon.cloneNode(true);
   if(iconFiles[skill.name]){icon.src='/assets/skill-'+iconFiles[skill.name]+'.svg';icon.alt=''}
   title.append(icon,document.createTextNode(skill.name));
   const links=make('div','skill-cases');
   skill.projects.forEach(project=>{const a=make('a','',project.title);a.href=project.href;links.append(a)});
   detail.replaceChildren(title,make('p','',descriptions[skill.name]),links);
   [...choices.children].forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===skill.name)));
 }
 function select(i){
   if(current===i)return;current=i;
   categories.forEach((cat,j)=>{nodes[j].setAttribute('aria-pressed',String(i===j));edges[j]?.classList.toggle('selected',i===j)});
   heading.textContent=categories[i].name;choices.replaceChildren();
   categories[i].skills.forEach(skill=>{const b=make('button','',skill.name);b.type='button';b.onclick=()=>showSkill(skill,i);choices.append(b)});
   showSkill(categories[i].skills[0],i);
   pulseTween?.kill();pulse.setAttribute('visibility','hidden');
   if(i&&!reduced.matches){
     const path=edges[i],state={t:0},length=path.getTotalLength();pulse.setAttribute('visibility','visible');
     pulseTween=gsap.to(state,{t:1,duration:.62,ease:'power1.inOut',onUpdate:()=>{const pt=path.getPointAtLength(state.t*length);pulse.setAttribute('cx',pt.x);pulse.setAttribute('cy',pt.y)},onComplete:()=>pulse.setAttribute('visibility','hidden')});
   }
 }
 nodes.forEach((n,i)=>{n.onclick=()=>select(i);n.onfocus=()=>select(i);n.onpointerenter=e=>{if(e.pointerType==='mouse'&&innerWidth>850)select(i)}});
 select(0);
 gsap.registerPlugin(ScrollTrigger);
 const mm=gsap.matchMedia();
 mm.add('(prefers-reduced-motion: no-preference)',()=>{
   const scrub=innerWidth>850 && location.pathname==='/';
   const timeline=gsap.timeline({scrollTrigger:scrub?{trigger:section,start:'top 96%',end:self=>Math.min(ScrollTrigger.maxScroll(window),Math.max(0,self.start)+Math.min(innerHeight*.59,section.offsetHeight*.55)),scrub:.45,invalidateOnRefresh:true}:{trigger:section,start:'top 96%',once:true},
     onUpdate:()=>{map.inert=panel.inert=timeline.progress()<.98}});
   timeline.fromTo(section.querySelector('#skills-title'),{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)',duration:.17})
    .from(nodes[0],{scale:.85,opacity:0,duration:.18},.12);
   nodes.slice(1).forEach((n,idx)=>timeline.from(n,{x:()=>map.clientWidth*(50-points[idx+1][0])*.008,y:()=>map.clientHeight*(50-points[idx+1][1])*.008,opacity:0,duration:.36,ease:'power2.out'},(innerWidth<=760?.4:.27)+idx*.025));
   timeline.fromTo(edges.slice(1),{strokeDashoffset:1},{strokeDashoffset:0,duration:.28,stagger:.025},innerWidth<=760?.29:.48)
    .from([...map.querySelectorAll('.skill-node > *'),choices,detail],{opacity:0,duration:.17,stagger:.012},.69);
   return ()=>{map.inert=panel.inert=false;pulseTween?.kill();pulse.setAttribute('visibility','hidden')};
 });
})();
