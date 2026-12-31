const original=document.querySelector('#experience');
const jobs=[...original.querySelectorAll('.job')];
const scene=document.createElement('section');
scene.className='journey';
scene.innerHTML='<div class="journey-grid"><div class="journey-intro"><small>MY EXPERIENCE</small><h1>My professional <em>journey.</em></h1><p></p><div class="journey-stops" aria-label="Choose company" role="group"></div></div><div class="journey-stage"><div class="journey-pass"><i></i><b></b><img src="/assets/vamsi-cutout.png" alt="Purum Vamsi Prasad"><div><strong>Purum Vamsi Prasad</strong><small></small></div></div><div class="journey-arrows"><button aria-label="Previous company">←</button><button aria-label="Next company">→</button></div></div><article class="journey-info" aria-live="polite"></article></div>';
const q=s=>scene.querySelector(s);
q('.journey-intro p').textContent=original.querySelector('p').textContent;
let active=0;
function select(i){
 active=(i+jobs.length)%jobs.length;
 const job=jobs[active],name=job.querySelector('h3').textContent,role=job.querySelector('b').textContent;
 q('.journey-pass>b').textContent=name;q('.journey-pass small').textContent=role;
 const card=job.querySelector('.card');
 q('.journey-info').replaceChildren(...[...card.children].map(n=>n.cloneNode(true)));
 const responsibilities=q('.journey-info ul');
 if(matchMedia('(max-width:760px)').matches){
  const details=document.createElement('details'),summary=document.createElement('summary');
  details.className='journey-responsibilities';summary.textContent='Key responsibilities';responsibilities.before(details);details.append(summary,responsibilities);
 }else responsibilities.before(Object.assign(document.createElement('h4'),{textContent:'Key responsibilities'}));
 [...q('.journey-stops').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===active)));
}
jobs.forEach((job,i)=>{const b=document.createElement('button');const date=document.createElement('strong');date.textContent=job.querySelector('.job-meta').textContent;b.append(date,document.createTextNode(job.querySelector('h3').textContent));b.onclick=()=>select(i);q('.journey-stops').append(b)});
q('.journey-arrows button').onclick=()=>select(active-1);q('.journey-arrows button:last-child').onclick=()=>select(active+1);
const history=document.createElement('details');history.className='journey-original';history.innerHTML='<summary>View original timeline</summary>';
const timeline=document.createElement('div');
timeline.className=original.className;
timeline.append(...original.childNodes);
const title=timeline.querySelector('h1');
if(title)title.replaceWith(Object.assign(document.createElement('h2'),{textContent:title.textContent}));
else {const heading=q('h1'),sub=document.createElement('h2');sub.innerHTML=heading.innerHTML;heading.replaceWith(sub)}
history.append(timeline);
original.className='journey-shell';
original.append(scene,history);
select(0);
