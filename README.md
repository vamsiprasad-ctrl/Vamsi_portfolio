# Vamsi Salesforce Portfolio

## Run locally
Extract the entire folder, open a terminal in it and run:

    python serve-portfolio.py

Open http://127.0.0.1:4818/ . Serving the included site needs only Python 3.
The portfolio/ directory contains the ready-to-serve HTML, styles, JavaScript, images, PDF and SEO files.
To regenerate it, install Pillow and lxml into your Python environment and run python build-portfolio.py.
The social image builder uses the Windows Arial Bold font. Set SITE_URL to your real origin before building for deployment.

## Engineering handoff
The previous build already provided responsive pages, masked heading reveals, scrollspy, bounded sticky headings, a scroll-linked timeline, milestone counters, structured credential rows and an email-draft form. Project and skill tags previously had no functional relationship.

Implemented and verified: skills link to projects with matching actual technology tags; filters show counts and reset to All; Back restores the filter; the profile PDF opens in a keyboard-dismissable dialog and downloads separately; contact supports copying its email address and counts message characters. No additional runtime dependencies. The generated pages stay readable without JavaScript. The existing template, build script and assets remain the editable source.

Already existed and verified by the regression suite: navigation, mobile menu and Escape handling, native PDF download, encoded email draft, validation, section navigation, internal targets and responsive layouts.

Implemented but not fully verified: FLIP filter motion and progressive cross-document view transitions. Filter results and history were checked; animation quality was not benchmarked on physical devices. No framework or animation-library migration. Project cards remain sequential to keep summaries readable.

Missing assets: no personal certificate documents or verified individual credential URLs for a certificate viewer; the Agentblazer Champion 2026 row retains its temporary icon. No genuine project screenshot galleries or verified repository/demo links were added. No production domain was assumed. The hero uses the existing portfolio illustration.

## Verification
Build and JavaScript syntax checks passed. Existing Playwright regression suite passed on Chrome and Edge, 11 routes and 12 widths per browser. The additional final-check suite passed on both browsers at 1440x900, 390x844, 393x852 and 844x390. It exercises filters, back navigation, PDF dialog focus restoration, clipboard, character counts and overflow.
Local desktop regression sample: Chrome LCP 60 ms; Edge LCP 116 ms; CLS 0 in both runs. These are local samples, not production measurements. Lighthouse, field INP, physical Android/iOS, Safari and Firefox were not tested. No configured lint or type-check script.
Tests and screenshots are in portfolio-qa/. With Node, Playwright and the Chrome/Edge channels available, start the server and run node portfolio-qa/verify.cjs and node portfolio-qa/final-check.cjs.

## Recruiter portfolio setup

Install Python 3, lxml and Pillow on Windows. Run `python build-portfolio.py` and then `python serve-portfolio.py`. Open http://127.0.0.1:4818/. Deploy the contents of portfolio/ as static files. Set SITE_URL to the production HTTPS origin before building.

Edit content.json for integration links, screenshots, metrics and credential evidence. Replace every [ADD: ...] value with your own information. The five verification entries follow the displayed certificate order. Use local screenshot paths starting with /assets/ and place the actual images in portfolio/assets/. Use a verified Formspree HTTPS endpoint and test delivery to your inbox. Main biography and section markup live in about-section.html and portfolio-template.html; skill categories live in skills_section.py.

Before publishing, check real screenshots, project outcomes, CGPA, GitHub, demo, verification and contact destinations. Test form validation, delivery and failure, keyboard navigation, mobile overflow, PDF preview, canonical origin and Lighthouse on the deployed site.
The build now reads the section_markup, about_markup and skills fields in content.json as its editable content source.

## Current deployment and editable links
Connect this repository to Netlify using the `cinematic-portfolio` branch. The root `netlify.toml` publishes the prebuilt `portfolio` directory without a cloud build. Regenerate and commit that directory after source/content changes.

Edit the existing placeholders in `content.json`: `form` (verified Formspree endpoint), `verification` (credential URLs in the existing order), and project repository/demo fields. Unset links stay hidden; the contact form continues to open an email draft. Rebuild with `python build-portfolio.py` after editing.

Once the public domain is assigned, rebuild locally with `SITE_URL` set to that full origin and push again to update canonical URLs and the sitemap. No account tokens belong in the repository.
