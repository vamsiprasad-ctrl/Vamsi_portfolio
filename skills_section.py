"""Shared static Skills component for the homepage and the Skills route."""
from html import escape

CATEGORIES = [
    ("Salesforce Development", None,
     ("Salesforce Administration", "Apex", "SOQL", "Flow Builder", "REST APIs", "Salesforce Security")),
    ("Programming", "m8 6-6 6 6 6m8-12 6 6-6 6",
     ("Python",)),
    ("Web Development", "M3 4h18v16H3zM3 9h18M6 6.5h1m2 0h1",
     ("Lightning Web Components",)),
    ("AI & Automation", "M4 4h6v6H4zM15 15h6v6h-6zM7 10v8h8M10 7h8v8",
     ("Generative AI", "Machine Learning", "Business Process Automation")),
    ("Data & Analytics", "M3 3v18h18M7 17v-5m5 5V7m5 10v-8",
     ("Power BI", "Pandas", "NumPy", "Excel")),
]


def render_skills(standalone=False,categories=CATEGORIES):
    heading = "h1" if standalone else "h2"
    cards = []
    for number, (name, path, skills) in enumerate(categories, 1):
        icon = (f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
                f'stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" '
                f'aria-hidden="true"><path d="{path}"/></svg>' if path else
                '<img src="/assets/credentials/salesforce.png" alt="" width="32" height="32" loading="lazy">')
        tags = "".join(f'<li>{escape(skill)}</li>' for skill in skills)
        cards.append(f'<article class="skill-card card"><div class="skill-card-head">{icon}'
                     f'<h3>{escape(name)}</h3><small aria-hidden="true">{number:02}</small></div>'
                     f'<ul class="tags">{tags}</ul></article>')
    return (f'<section id="skills" class="expertise" aria-labelledby="skills-title">'
            f'<div class="expertise-intro"><p class="expertise-label">MY EXPERTISE</p>'
            f'<{heading} id="skills-title">Technical Skills That Drive Solutions.</{heading}>'
            f'<p>Technologies and tools I use to build scalable business solutions.</p></div>'
            f'<div class="expertise-grid">{"".join(cards)}</div></section>')
