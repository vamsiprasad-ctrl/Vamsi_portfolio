const header = document.querySelector('header');
const menu = header.querySelector('.menu');
const nav = header.querySelector('nav');
const links = [...nav.querySelectorAll('a:not([download])')];
const mobile = matchMedia('(max-width:760px)');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const main = document.querySelector('main');
const footer = document.querySelector('footer');

function setMenu(open, returnFocus = false) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  document.body.classList.toggle('menu-open', open);
  main.inert = footer.inert = open;
  if (open) links[0].focus();
  else if (returnFocus) menu.focus();
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', () => setMenu(false));
header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) setMenu(false, true);
});
mobile.addEventListener('change', () => setMenu(false));
window.addEventListener('pageshow', () => {
  setMenu(false);
  if (location.pathname === '/' && location.hash === '#skills') {
    requestAnimationFrame(() => document.getElementById('skills').scrollIntoView({behavior:'instant'}));
  }
});

const homepage = location.pathname === '/';
const sectionLinks = homepage ? links.map(link => ({
  link, section: document.getElementById(link.hash.slice(1) || link.pathname.split('/')[1] || 'home')
})).filter(item => item.section) : [];
const timeline = document.querySelector('#timeline');
const jobs = [...document.querySelectorAll('.job')];
const portraits = [...document.querySelectorAll('.hero-photo,.about-art img')];
const clamp = value => Math.max(0, Math.min(1, value));
let frame = 0;
let current;
function mark(link) {
  if (current === link) return;
  current?.removeAttribute('aria-current');
  link?.setAttribute('aria-current', homepage ? 'location' : 'page');
  current = link;
}
if (!homepage) mark(links.find(link => link.hash ? location.pathname === '/' + link.hash.slice(1) + '/' : link.pathname !== '/' && location.pathname.startsWith(link.pathname)));
function updateScroll() {
  frame = 0;
  const height = innerHeight;
  const readingLine = header.offsetHeight + Math.min(100, height * .15);
  header.classList.toggle('scrolled', scrollY > 4);
  header.style.setProperty('--reading', clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - height)));
  if (homepage) {
    const active = sectionLinks.filter(({section}) => section.getBoundingClientRect().top <= readingLine);
    mark((active.at(-1) || sectionLinks[0]).link);
  }
  if (timeline) {
    const rect = timeline.getBoundingClientRect();
    const line = height * .45;
    timeline.style.setProperty('--timeline', clamp((line - rect.top) / Math.max(1,rect.height)));
    const active = jobs.filter(job => job.getBoundingClientRect().top <= line).at(-1);
    jobs.forEach(job => job.classList.toggle('current-job', job === active));
  }
  if (reduced.matches || innerWidth <= 1100) return;
  for (const image of portraits) {
    const top = image.getBoundingClientRect().top;
    const shift = 4 * clamp((height - top) / height);
    image.style.setProperty('--portrait-shift', shift + 'px');
  }
}
function scheduleScroll() { if (!frame) frame = requestAnimationFrame(updateScroll); }
window.addEventListener('scroll', scheduleScroll, {passive:true});
window.addEventListener('resize', scheduleScroll);
reduced.addEventListener('change', scheduleScroll);
updateScroll();

// Measure the actual wrapped lines once, then return the heading to native flow.
function revealHeading(heading) {
  const text = heading.textContent;
  const node = heading.firstChild;
  if (heading.childNodes.length !== 1 || node.nodeType !== Node.TEXT_NODE) return;
  const range = document.createRange();
  const lines = [];
  let previousTop;
  for (const word of text.matchAll(/\S+/g)) {
    range.setStart(node, word.index);
    range.setEnd(node, word.index + word[0].length);
    const top = range.getBoundingClientRect().top;
    if (top !== previousTop) lines.push([]);
    lines.at(-1).push(word[0]);
    previousTop = top;
  }
  if (!lines.length) return;
  const animations = [];
  const fragment = document.createDocumentFragment();
  for (const words of lines) {
    const mask = document.createElement('span');
    const line = document.createElement('span');
    mask.className = 'heading-mask';
    line.textContent = words.join(' ');
    mask.append(line);
    fragment.append(mask, ' ');
  }
  heading.replaceChildren(fragment);
  for (const [index, line] of [...heading.querySelectorAll('.heading-mask > span')].entries()) {
    animations.push(line.animate([{transform:'translateY(100%)'},{transform:'translateY(0)'}], {
      duration:520, delay:index*70, easing:'cubic-bezier(.22,1,.36,1)', fill:'backwards'
    }).finished);
  }
  Promise.allSettled(animations).then(() => { heading.textContent = text; });
}

const targets = document.querySelectorAll('.split h2,.split h1,.about-profile h1,#about p,.about-art img,#about-focus li,#skills-title,.expertise-intro > p:last-child,.skill-card,#skills li,.project,.project img,.detail-page img,.job .card,.job-heading img,.job .tags small,.job li,.creds li,form,footer');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      entry.target.classList.add('entered');
      if (entry.target.id === 'about-title' && !reduced.matches) revealHeading(entry.target);
      if (entry.target.matches('#stats strong, .trail-count') && !reduced.matches) countUp(entry.target);
    }
  }, {threshold:.08});
  targets.forEach(element => observer.observe(element));
  document.querySelectorAll('#stats strong, .trail-count').forEach(element => observer.observe(element));
}
function countUp(element) {
  const original = element.textContent;
  if (!/^\d{1,3}[+x]?$/.test(original)) return;
  const end = parseInt(original,10);
  const suffix = original.replace(/^\d+/, '');
  if (element.matches('.trail-count')) element.textContent = '0+';
  const start = performance.now();
  function tick(now) {
    const progress = reduced.matches ? 1 : clamp((now-start)/550);
    element.textContent = Math.round(end*(1-(1-progress)**3)) + suffix;
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const form = document.querySelector('form');
if (form) {
  const fields = [...form.querySelectorAll('input,textarea')];
  const status = form.querySelector('.draft-status');
  form.noValidate = true;
  function validate(field) {
    const message = !field.value.trim() ? 'Please enter ' + field.labels[0].textContent.toLowerCase() + '.' :
      field.validity.typeMismatch ? 'Enter a valid email address.' : '';
    document.getElementById(field.id + '-error').textContent = message;
    field.setAttribute('aria-invalid', String(Boolean(message)));
    return !message;
  }
  form.addEventListener('input', event => {
    status.textContent = '';
    if (event.target.getAttribute('aria-invalid') === 'true') validate(event.target);
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const invalid = fields.filter(field => !validate(field));
    if (invalid.length) { invalid[0].focus(); return; }
    if (!form.dataset.endpoint.startsWith('https://formspree.io/f/')) {
      if(document.documentElement.classList.contains('mobile-story')){
        const [name,email,subject,message]=fields.map(field=>field.value.trim());
        const address=document.querySelector('.contact-options a[href^="mailto:"]').href;
        status.textContent='Opening your email draft.';
        location.href=address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent([message,name,email].join('\n\n'));
        return;
      }
      status.textContent='Direct delivery is not configured. Please use the email link.';
      return;
    }
    const submit=form.querySelector('button');
    submit.disabled=true;
    try {
      const response=await fetch(form.dataset.endpoint,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}});
      if(!response.ok) throw Error();
      form.reset();
      form.dispatchEvent(new Event('input'));
      document.querySelector('.message-count').textContent='0 characters';
      status.textContent='Message sent.';
    } catch {status.textContent='Delivery failed. Your message is still here. Please retry.'}
    finally {submit.disabled=false}

  });
}
if (homepage) footer.querySelector(':scope > a:last-child[href="/"]')?.addEventListener('click', event => {
  if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  header.querySelector('.logo').focus({preventScroll:true});
  window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
});
