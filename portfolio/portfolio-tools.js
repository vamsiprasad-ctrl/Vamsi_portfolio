const work = document.querySelector('#work');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function button(label) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  return el;
}
if (work) {
  const cards = [...work.querySelectorAll('.project')];
  const tags = cards.map(card => [...card.querySelectorAll('.tags small')].map(tag => tag.textContent.trim()));
  const categories = new Map([
    ['All', () => true],
    ['Salesforce', list => list.includes('Salesforce')],
    ['Artificial Intelligence', list => ['OpenCV','MediaPipe','CNN'].some(tag => list.includes(tag))]
  ]);
  const controls = document.createElement('div');
  controls.className = 'project-filters';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','Filter projects');
  const status = document.createElement('small');
  status.setAttribute('role','status');
  for (const [name, matches] of categories) {
    if (!tags.some(matches)) continue;
    const choice = button(name);
    choice.dataset.category = name;
    controls.append(choice);
  }
  controls.append(status);
  work.prepend(controls);
  const {mountArc}=await import('./project-arc.js');
  const arrange=mountArc(work,cards);
  function applyFilter(animate) {
    const query = new URLSearchParams(location.search);
    const tech = query.get('tech');
    const selected = categories.has(query.get('category')) ? query.get('category') : 'All';
    const useTech = tech && tags.some(list => list.includes(tech));
    const matches=cards.filter((card,i)=>useTech ? tags[i].includes(tech) : categories.get(selected)(tags[i]));
    const count=matches.length;
    arrange(matches,animate);
    controls.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed', String(!useTech && el.dataset.category===selected)));
    document.querySelectorAll('a[data-tech]').forEach(el=>el.classList.toggle('selected-skill',Boolean(useTech && el.dataset.tech===tech)));
    status.textContent = count+' project'+(count===1?'':'s')+(useTech?' using '+tech:'');
  }
  controls.addEventListener('click', e=>{
    if (!e.target.dataset.category) return;
    const url = new URL(location.href);
    url.searchParams.delete('tech');
    url.searchParams.delete('category');
    if(e.target.dataset.category!=='All')url.searchParams.set('category',e.target.dataset.category);
    history.pushState(null,'',url);
    applyFilter(true);
  });
  window.addEventListener('popstate',()=>applyFilter(false));
  applyFilter(false);
}

const intro = document.querySelector('.intro');
if (intro && typeof HTMLDialogElement !== 'undefined') {
  const open = button('Preview PDF');
  open.className='profile-preview-link';
  intro.querySelector('.hero-docs').append(open);
  const dialog=document.createElement('dialog');
  dialog.className='profile-dialog';
  dialog.setAttribute('aria-labelledby','profile-preview-title');
  dialog.innerHTML='<div class="profile-dialog-head"><h2 id="profile-preview-title">Professional profile</h2><button type="button" autofocus>Close</button></div><iframe title="Professional profile PDF"></iframe><a href="/assets/profile.pdf" download>Download profile PDF</a>';
  document.body.append(dialog);
  open.onclick=()=>{
    dialog.querySelector('iframe').src='/assets/profile.pdf';
    dialog.showModal();
    document.body.classList.add('preview-open');
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>{document.body.classList.remove('preview-open');open.focus()};
}
const contact=document.querySelector('.contact-options');
if(contact) {
  const copy=button('Copy email');
  const feedback=document.createElement('small');
  feedback.setAttribute('role','status');
  contact.append(copy,feedback);
  copy.onclick=async()=>{
    try {await navigator.clipboard.writeText(contact.querySelector('a').textContent);feedback.textContent='Email address copied.'}
    catch {feedback.textContent='Select the email address above to copy it.'}
  };
  const message=document.querySelector('form textarea');
  const total=document.createElement('small');
  total.className='message-count';
  message.after(total);
  const update=()=>{total.textContent=message.value.length+' characters'};
  message.addEventListener('input',update);
  update();
}

const roleCycle = document.querySelector('.role-cycle');
if (roleCycle && !reducedMotion.matches) {
  const roles = ['Apex','LWC','Flow','AI'];
  let i = 0;
  const timer = setInterval(() => {
    if (reducedMotion.matches || i === roles.length - 1) {clearInterval(timer);return}
    roleCycle.textContent = roles[++i];
  }, 1400);
}

const themeControl=document.querySelector('.theme-toggle');
function applyTheme(dark){
  document.documentElement.classList.toggle('night',dark);
  themeControl.setAttribute('aria-pressed',String(dark));
}
const previewUrl = new URL(location.href);
if (previewUrl.searchParams.get('theme') === 'dark') {
  localStorage.setItem('portfolio-theme','dark');
  previewUrl.searchParams.delete('theme');
  history.replaceState(history.state,'',previewUrl);
}
applyTheme(localStorage.getItem('portfolio-theme')==='dark');
themeControl.onclick=()=>{
  const dark=!document.documentElement.classList.contains('night');
  applyTheme(dark);
  localStorage.setItem('portfolio-theme',dark?'dark':'light');
};

// Credential issuer filters preserve the original document order and links.
for(const section of document.querySelectorAll('#certifications')){
 const rows=[...section.querySelectorAll('.credential-row')];if(!rows.length)continue;
 const issuer=row=>row.querySelector('.credential-meta span')?.textContent.trim()||row.querySelector('small')?.textContent.trim();
 const issuers=[...new Set(rows.map(issuer).filter(Boolean))];if(issuers.length<2)continue;
 const controls=document.createElement('div');controls.className='credential-filters';controls.setAttribute('role','group');controls.setAttribute('aria-label','Filter certifications by issuer');
 const count=document.createElement('p');count.className='credential-count';count.setAttribute('role','status');
 for(const name of ['All',...issuers]){const button=document.createElement('button');button.type='button';button.textContent=name;button.setAttribute('aria-pressed',String(name==='All'));button.onclick=()=>{rows.forEach(row=>row.hidden=name!=='All'&&issuer(row)!==name);controls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));count.textContent=rows.filter(r=>!r.hidden).length+' certifications';window.ScrollTrigger?.refresh()};controls.append(button)}
 section.querySelector('ul').before(controls);controls.after(count);count.textContent=rows.length+' certifications';
}
