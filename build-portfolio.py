from pathlib import Path
from copy import deepcopy
from skills_section import render_skills
from html import escape
from urllib.parse import urlsplit
from lxml import html
from PIL import Image, ImageDraw, ImageFont, ImageOps
import os, json, textwrap

root = Path(__file__).resolve().parent
out = root / 'portfolio'
origin = os.environ.get('SITE_URL', 'http://127.0.0.1:4818').rstrip('/')
url = urlsplit(origin)
if url.scheme not in ('http','https') or not url.hostname or url.path or url.query or url.fragment:
    raise ValueError('SITE_URL must be a full site origin')
data=json.loads((root/'content.json').read_text(encoding='utf-8'))
src = html.fromstring(data['section_markup'])
def markup(element):
    return html.tostring(element, encoding='unicode')
def first(xpath):
    return src.xpath(xpath)[0]
name = 'Purum Vamsi Prasad'
linkedin = 'https://www.linkedin.com/in/vamsiprasadpurum/'
sections = {'about':'Meet Vamsi and explore his Salesforce background and education.', 'skills':'Explore Salesforce, Python, analytics, and automation skills.', 'experience':'Explore VamsiÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢s experience at Cognizant and Zidio Development.', 'projects':'Browse Salesforce, computer vision, and applied AI projects.', 'contact':'Contact Vamsi about project collaborations and career opportunities.'}
slugs = ['salesforce-vehicle-booking-system','ai-virtual-interaction-system','she-shield-women-safety-system','attention-monitoring-system']
alts = ['Vehicle in front of a Salesforce booking dashboard','Robotic hand reaching toward a virtual cursor','Shield symbol beside a woman in a city scene','Person viewing an attention-monitoring dashboard']
data=json.loads((root/'content.json').read_text(encoding='utf-8'))
def resource(value,label):
    if value.startswith('[ADD:'):
        return ''
    return '<a href="'+escape(value,quote=True)+'">'+escape(label)+'</a>'
pages = {}
for element in src.xpath('//*[@src]'):
    val=element.get('src')
    if val.startswith('assets/'): element.set('src','/'+val)
def size_images(tree):
    for img in tree.xpath('.//img'):
        if img.get('class')=='hero-photo':
            img.set('fetchpriority','high')
            continue  # The two responsive hero compositions reserve their own dimensions.
        if img.get('src','').endswith('/vamsi-portrait.svg'):
            img.set('width','660')
            img.set('height','719')
            img.set('loading','lazy')
            continue
        with Image.open(out/img.get('src').lstrip('/')) as asset:
            w,h=asset.size
        img.set('width',str(w))
        img.set('height',str(h))
        img.set('loading','lazy')
        img.set('decoding','async')
size_images(src)
for i, card in enumerate(src.xpath('//*[@id="work"]/article')):
    title=card.xpath('.//h3')[0].text_content()
    desc=card.xpath('.//p')[0].text_content()
    path='/projects/'+slugs[i]+'/'
    img=card.xpath('.//img')[0]
    img.set('alt',alts[i])
    link=card.xpath('.//button')[0]
    link.tag='a'
    link.attrib.clear()
    link.set('href',path)
    link.set('aria-label','View '+title)
    caption, arrow = link.text.rsplit(' ', 1)
    link.text = caption + ' '
    symbol = html.Element('span', {'class':'project-arrow', 'aria-hidden':'true'})
    symbol.text = arrow
    link.append(symbol)
    content='<article class="detail-page"><h1>'+escape(title)+'</h1>'+markup(img)+markup(card.xpath('.//p')[0])+markup(card.xpath('.//*[@class="tags"]')[0])+'<p><a href="/projects/">Explore all projects</a></p></article>'
    if slugs[i] == 'salesforce-vehicle-booking-system':
        stages = [
            ('Customer enquiry', 'Capture the lead and the vehicle that interests the customer.'),
            ('Test drive', 'Schedule a test drive as the enquiry progresses.'),
            ('Booking approval', 'Route the booking for approval before proceeding to payment.'),
            ('Payment', 'Track payment for the approved booking.'),
        ]
        rows = ''.join('<li><strong>'+stage+'</strong><p>'+detail+'</p></li>' for stage,detail in stages)
        content = (
            '<article class="detail-page booking-study"><h1>'+escape(title)+'</h1>'
            '<div class="booking-overview"><div><h2>The booking problem</h2>'
            '<p>A test drive starts with a sales enquiry. Approvals and payments come later. '
            'This project brings those steps into one Salesforce application so the booking can be followed from enquiry to payment.</p>'
            +markup(card.xpath('.//*[@class="tags"]')[0])+'</div>'+markup(img)+'</div>'
            '<h2>Booking workflow</h2><ol class="booking-stages">'+rows+'</ol>'
            '<p><a href="/projects/">Explore all projects</a></p></article>'
        )
    record=data['projects'][i]
    scan=record['screenshot']
    visual=resource(scan,'Screenshot') if scan.startswith('[ADD:') else '<img src="'+escape(scan,quote=True)+'" alt="'+escape(title)+' application screenshot">'
    notes=[]
    if not record['architecture'].startswith('[ADD:'):
        notes.append('<h2>Architecture</h2><p>'+escape(record['architecture'])+'</p>')
    if visual:
        notes.append('<h2>Screenshots</h2>'+visual)
    if not record['outcome'].startswith('[ADD:'):
        notes.append('<h2>Outcome</h2><p>'+escape(record['outcome'])+'</p>')
    details='<section class="study-notes">'+''.join(notes)+'</section>' if notes else ''
    if i:
        problems=['','Traditional mouse input requires physical interaction.','People at risk need to share their location quickly.','Signs of drowsiness can be difficult to monitor continuously.']
        details='<h2>Problem</h2><p>'+problems[i]+'</p><h2>Solution</h2><p>'+escape(desc)+'</p>'+details
    content=content.replace('<p><a href="/projects/">',details+'<p><a href="/projects/">')
    link.text='Case Study '
    actions=html.fragment_fromstring('<div class="project-actions">'+resource(record['repo'],'GitHub')+resource(record['demo'],'Live Demo')+'</div>')
    link.addnext(actions)
    if not scan.startswith('[ADD:'): img.set('src',scan)
    pages[path]=(title,desc,content,img.get('src'),'CreativeWork')
# Derive skill links from the technology tags already attached to project cards.
def connect_skills(section):
    aliases = {'Lightning Web Components':'LWC', 'Flow Builder':'Flows'}
    projects = []
    for slug,card in zip(slugs,src.xpath('//*[@id="work"]/article')):
        projects.append({'title':card.xpath('.//h3')[0].text_content(),'href':'/projects/'+slug+'/',
                         'tags':[tag.text_content() for tag in card.xpath('.//*[@class="tags"]/small')]})
    for tag in section.xpath('.//li'):
        name=tag.text_content()
        matches=[{'title':p['title'],'href':p['href']} for p in projects if aliases.get(name,name) in p['tags']]
        tag.set('data-projects',json.dumps(matches))
    return section

for link in src.xpath('//header//a|//footer//a|//*[@id="home"]//a'):
    href=link.get('href','')
    if href.startswith('#'): link.set('href','/' if href=='#home' else '/'+href[1:]+'/')
    if href.startswith('assets/'):link.set('href','/'+href)
    link.attrib.pop('class',None) if link.get('class')=='active' else None
# Keep common controls and image hints identical across generated routes.
nav=first('//header/nav')
nav.set('id','primary-navigation')
nav.xpath('./a[@href="/skills/"]')[0].set('href','/#skills')
download=deepcopy(first('//header/a[@download]'))
download.set('class','mobile-download')
nav.append(download)
preview=html.Element('a',href='/assets/profile.pdf',attrib={'class':'mobile-download','target':'_blank','rel':'noopener'})
preview.text='Preview resume PDF'
nav.append(preview)
menu=first('//header/button')
menu.set('aria-controls','primary-navigation')
menu.text=None
menu.append(html.fragment_fromstring('<span class="menu-bars" aria-hidden="true"></span>'))
for control in src.xpath('//form/input|//form/textarea'):
    error_id=control.get('id')+'-error'
    control.set('aria-describedby',error_id)
    control.addnext(html.fragment_fromstring('<small class="field-error" id="'+error_id+'"></small>'))
first('//form').append(html.fragment_fromstring('<small class="draft-status" role="status"></small>'))
profile_link=html.Element('a',href=linkedin)
profile_link.text='LinkedIn'
first('//*[@id="home"]//div[@class="hero-connect"]').append(profile_link)
contact_info=html.fragment_fromstring('<div class="contact-options"><a href="mailto:vamsiprasadpurum@gmail.com">vamsiprasadpurum@gmail.com</a> <a href="'+linkedin+'">LinkedIn</a></div>')
first('//*[@id="contact"]/div').append(contact_info)
hero=first('//*[@class="hero-docs"]')
hero.insert(0,html.fragment_fromstring('<a class="btn" href="/#projects">View Projects</a>'))
hero.xpath('.//a[@download]')[0].text='Download CV'
hero.xpath('.//a[@download]')[0].set('class','btn light')
intro=hero.getparent()
if not data['proof'].startswith('[ADD:'): intro.xpath('./p')[0].append(html.fragment_fromstring('<small class="proof">'+escape(data['proof'])+'</small>'))
intro.xpath('./strong')[0].append(html.fragment_fromstring('<span class="role-cycle">Apex</span>'))
for key in ['github','trailhead']:
    if data[key].startswith('[ADD:'): continue
    intro.xpath('./div[@class="hero-connect"]')[0].append(html.fragment_fromstring(resource(data[key],key.title())))
for key in ['github','whatsapp']:
    if data[key].startswith('[ADD:'): continue
    contact_info.append(html.fragment_fromstring(resource(data[key],key.title())))
top=first('//header/a[@download]')
top.attrib.pop('download');top.set('href','/contact/');top.text='Hire me'
form=first('//form');form.set('data-endpoint',data['form'] if data['form'].startswith('https://formspree.io/f/') else '')
form.xpath('./small')[0].text='Send a message directly.' if not data['form'].startswith('[ADD:') else 'Review your draft in your email app before sending.'
form.xpath('./button')[0].text='Send message' if data['form'].startswith('https://formspree.io/f/') else 'Open email draft'
for field in form.xpath('./input|./textarea'):field.set('name',{'contact-your-name':'name','contact-your-email':'email','contact-subject':'subject','contact-your-message':'message'}[field.get('id')])
job=first('//*[@class="job-meta"]');job.attrib.pop('aria-hidden',None);job.text='2026 - present'
for row,metric in zip(src.xpath('//*[@id="timeline"]/article'),data['metrics']):
    if not metric.startswith('[ADD:'):
        row.xpath('.//li')[0].append(html.fragment_fromstring('<small class="proof">'+escape(metric)+'</small>'))
for row,url in zip(src.xpath('//ul[@aria-label="Learning"]/li'),data['verification']):
    if url.startswith('[ADD:'): continue
    row.xpath('./div')[0].append(html.fragment_fromstring(resource(url,'Verify')))
first('//ul[@aria-label="Learning"]').set('aria-label','Certifications')
first('//h2[text()="Learning"]').text='Certifications'
if not data['trailhead'].startswith('[ADD:'): first('//*[@class="ranger-row" or contains(@class,"ranger-row")]/div').append(html.fragment_fromstring(resource(data['trailhead'],'Trailhead profile')))
toggle=html.fragment_fromstring('<button type="button" class="theme-toggle" aria-label="Dark mode" aria-pressed="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.985 13.486a9 9 0 0 1-10.471-10.47 9 9 0 1 0 10.47 10.47Z"/></svg></button>')
first('//header/button').addprevious(toggle)
social=first('//footer/p/a')
social.set('aria-label','LinkedIn')
social.text=None
social.append(html.fragment_fromstring('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/><path d="M10 21V9h4v2c3-4 8-2 8 3v7h-4v-7c0-3-4-3-4 0v7z"/></svg>'))
identity=social.getparent()
identity.text=name
identity.insert(0,html.fragment_fromstring('<strong>Salesforce Developer</strong>'))
identity[0].tail=' '+name+' '
social.append(html.fragment_fromstring('<span>LinkedIn</span>'))
for section, key in zip(first('//*[@id="credentials"]').xpath('./div'), ('milestones','certifications')):
    section.tag='section'
    section.set('id',key)
    section.set('aria-labelledby',key+'-title')
    section.xpath('./h2')[0].set('id',key+'-title')
certifications=first('//*[@id="certifications"]')
milestones=first('//*[@id="milestones"]')
certifications.xpath('./label')[0].text='CREDENTIALS'
certifications.xpath('./h2')[0].text='Certifications'
milestones.xpath('./label')[0].getparent().remove(milestones.xpath('./label')[0])
for group in (certifications,milestones):
    group.xpath('./ul')[0].set('class','credential-list')
milestones.getparent().remove(milestones)
certifications.getparent().set('class','creds credential-showcase credential-register')
headline=first('//*[@id="home"]//*[@class="hero-title"]/small')
role_word=html.Element('span',attrib={'class':'hero-word'})
role_word.text=headline.tail
headline.tail=None
headline.addnext(role_word)
download_action=hero.xpath('.//a[@download]')[0]
download_action.text=None
for label,kind in [('Download CV','desktop-resume-label'),('Download Resume','mobile-resume-label')]:
    part=html.Element('span',attrib={'class':kind})
    part.text=label
    download_action.append(part)
header=markup(first('//header'))
footer=markup(first('//footer')).replace('Back to top ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬Ëœ','Home')
main=deepcopy(first('//main'))
about_section=html.fromstring(data['about_markup'])
size_images(about_section)
main.replace(main.get_element_by_id('about'), deepcopy(about_section))
main.get_element_by_id('about').addnext(connect_skills(html.fromstring(render_skills(categories=data['skills']))))
pages['/']=('Salesforce Developer Portfolio','Explore Purum Vamsi PrasadÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢s Salesforce projects, professional experience, certifications, and technical skills.', ''.join(map(markup,main)), '/assets/vamsi-social.webp','ProfilePage')
for slug,desc in sections.items():
    if slug=='skills':
        element=connect_skills(html.fromstring(render_skills(standalone=True,categories=data['skills'])))
    else:
        element=deepcopy(first('//*[@id="'+slug+'"]'))
        heading=element.xpath('.//h2')[0]
        heading.tag='h1'
        if slug=='about':
            element=deepcopy(about_section)
            element.set('class','about-profile')
            heading=element.get_element_by_id('about-title')
            heading.tag='h1'
            heading.text='Purum Vamsi Prasad'
            focus=element.xpath('.//*[@id="about-focus"]/label')[0]
            focus.tag='h2'
            focus.text='Areas of focus'
            element.append(deepcopy(first('//*[contains(@class,"creds")]')))
    title={'about':'About Vamsi','skills':'Technical Skills','experience':'Professional Experience','projects':'Developer Projects','contact':'Contact Vamsi'}[slug]
    pages['/'+slug+'/']=(title,desc,markup(element),'/assets/vamsi-social.webp',{'about':'AboutPage','projects':'CollectionPage','contact':'ContactPage'}.get(slug,'WebPage'))
pages['/404.html']=('Page not found','This portfolio page could not be found. Browse projects or return home.','<section class="detail-page"><h1>Page not found</h1><p>This link may have moved.</p><a class="btn" href="/">Home</a> <a href="/projects/">Browse projects</a></section>', '/assets/vamsi-social.webp','WebPage')
def share_card(path,title,img):
    asset='share-'+(path.strip('/').split('/')[-1] or 'home')+'.jpg'
    card=Image.new('RGB',(1200,630),'#f5f7fc')
    pic=ImageOps.fit(Image.open(out/img.lstrip('/')).convert('RGB'),(465,500))
    card.paste(pic,(680,65))
    draw=ImageDraw.Draw(card)
    def font(size):return ImageFont.truetype('arialbd.ttf',size)
    draw.text((50,70),'VP.',font=font(70),fill='#074cf2')
    draw.multiline_text((50,200),'\n'.join(textwrap.wrap(title,20)),font=font(46),fill='#101622',spacing=8)
    draw.text((50,525),name,font=font(32),fill='#324357')
    card.save(out/'assets'/asset,quality=89)
    return '/assets/'+asset
from hashlib import sha256
def asset_version(name):
    return sha256((out/name).read_bytes()).hexdigest()[:12]
for path,(title,desc,body,img,kind) in pages.items():
    missing=path=='/404.html'
    canonical=origin+path
    trail=[('Home','/')]
    if path.startswith('/projects/') and path!='/projects/': trail.append(('Projects','/projects/'))
    if path!='/':trail.append((title,path))
    crumb='<nav class="crumbs" aria-label="Breadcrumb">'+ ' / '.join('<a href="'+p+'">'+escape(t)+'</a>' if i<len(trail)-1 else '<span aria-current="page">'+escape(t)+'</span>' for i,(t,p) in enumerate(trail))+'</nav>' if path!='/' else ''
    nodes=[{'@type':'Person','@id':origin+'/#person','name':name,'sameAs':[linkedin],'jobTitle':'Programmer Analyst Trainee'}]
    node={'@type':kind,'url':canonical,'name':title,'description':desc}
    node['mainEntity' if kind=='ProfilePage' else 'about']={'@id':origin+'/#person'}
    nodes.append(node)
    if len(trail)>1:nodes.append({'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':t,'item':origin+p} for i,(t,p) in enumerate(trail)]})
    business=os.environ.get('LOCAL_BUSINESS_JSON')
    if business and path=='/contact/':
        biz=json.loads(business)
        if not biz.get('name') or not biz.get('address'):raise ValueError('Provide public business name and address')
        nodes.append({**biz,'@type':'LocalBusiness','url':canonical})
        body+='<aside class="detail-page"><h2>'+escape(biz['name'])+'</h2><p>'+escape(', '.join(str(v) for k,v in biz['address'].items() if k!='@type') if isinstance(biz['address'],dict) else biz['address'])+'</p></aside>'
    fulltitle=escape(title+' | '+name)
    head=f'<title>{fulltitle}</title><meta name="description" content="{escape(desc)}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">'
    if missing: head+='<meta name="robots" content="noindex">'
    else:
        image=origin+share_card(path,title,img)
        head+=f'<link rel="canonical" href="{canonical}"><meta property="og:type" content="website"><meta property="og:url" content="{canonical}"><meta property="og:title" content="{fulltitle}"><meta property="og:description" content="{escape(desc)}"><meta property="og:image" content="{image}"><meta property="og:image:alt" content="{fulltitle}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{image}"><script type="application/ld+json">'+json.dumps({'@context':'https://schema.org','@graph':nodes})+'</script>'
    page_footer = footer
    if path != '/':
        footer_tree = html.fromstring(footer)
        last = footer_tree.xpath('./a[last()]')[0]
        last.set('href','#main-content')
        last.text = 'Back to top'
        page_footer = markup(footer_tree)
    file=out/(path.strip('/') if missing else path.strip('/')+'/index.html' if path!='/' else 'index.html')
    file.parent.mkdir(parents=True,exist_ok=True)
    motion_scripts='<script defer src="/assets/gsap.min.js"></script><script defer src="/assets/ScrollTrigger.min.js"></script>' if path in ('/','/projects/','/about/','/skills/') else ''
    if path in ('/','/skills/'):
        head+='<link rel="stylesheet" href="/skills-network.css?v='+asset_version('skills-network.css')+'">'
        motion_scripts+='<script defer src="/skills-network.js?v='+asset_version('skills-network.js')+'"></script>'
    if path=='/':
        motion_scripts+='<script defer src="/mobile-hero.js?v='+asset_version('mobile-hero.js')+'"></script>'
    if path=='/':
        head+='<link rel="stylesheet" href="/cinematic.css?v='+asset_version('cinematic.css')+'">'
        motion_scripts+='<script defer src="/cinematic.js?v='+asset_version('cinematic.js')+'"></script>'
    if path in ('/','/experience/'):
        head+='<link rel="stylesheet" href="/journey.css?v='+asset_version('journey.css')+'">'
        motion_scripts+='<script type="module" src="/journey.js?v='+asset_version('journey.js')+'"></script>'
    file.write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+head+'<link rel="stylesheet" href="/style.css?v='+asset_version('style.css')+'"></head><body><a class="skip-main" href="#main-content">Skip to content</a>'+header+'<main id="main-content" tabindex="-1">'+crumb+body+'</main><a class="mobile-contact" href="/contact/">Contact</a>'+page_footer+'<script src="/app.js?v='+asset_version('app.js')+'"></script>'+motion_scripts+'<script type="module" src="/portfolio-tools.js?v='+asset_version('portfolio-tools.js')+'"></script></body></html>',encoding='utf-8')
urls=[p for p in pages if p!='/404.html']
(out/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+escape(origin+p)+'</loc></url>' for p in urls)+'</urlset>',encoding='utf-8')
(out/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n',encoding='utf-8')
(out/'llms.txt').write_text('# '+name+'\n\n> Salesforce developer portfolio.\n\n## Pages\n'+''.join('- ['+pages[p][0]+']('+origin+p+'): '+pages[p][1]+'\n' for p in urls),encoding='utf-8')
