#!/usr/bin/env python3
"""Build site/guides/*.html from tools/guides_content.py.

Header and footer are copied from site/about.html so the guides match the rest of the site.
Run from the repo root:  python3 tools/build_guides.py
"""
import html, json, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
from guides_content import GUIDES, UPDATED, UPDATED_TEXT  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), "..", "site")
SITE = "https://honestclaim.in"
V = "53"

about = open(os.path.join(ROOT, "about.html"), encoding="utf-8").read()
head_end = about.index("</head>")
pre_main = about[about.index("<body>"):about.index('  <main id="main"')]
post_main = about[about.index("  </main>") + len("  </main>"):]
# Assets and the theme toggle script: same as about.html, with absolute paths (guides live one folder down).
head_common = about[about.index('  <meta name="theme-color"'):head_end]
def absolute(s):
    s = re.sub(r'(href|src)="(css|js|assets)/', r'\1="/\2/', s)
    return re.sub(r"\?v=5\d\b", "?v=" + V, s)
head_common, pre_main, post_main = absolute(head_common), absolute(pre_main), absolute(post_main)
# Mark "Guides" as the current section in the header menu (footer links stay as they are).
pre_main = pre_main.replace('href="/guides/">', 'href="/guides/" aria-current="page">')

VERDICT = {"challengeable": ("amber", "Often challengeable"), "depends": ("lav", "Depends on your papers"), "valid": ("green", "Usually valid")}
ARROW = '<svg class="arr" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-arrow"/></svg>'
CHECK_URL = "/check?utm_source=guide"

def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "</script>"

def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

def page(title, desc, path, body, schema):
    url = SITE + path
    return f"""<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title)}</title>
  <link rel="canonical" href="{url}">
  <meta name="description" content="{html.escape(desc)}">
  <meta property="og:title" content="{html.escape(title)}">
  <meta property="og:description" content="{html.escape(desc)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="{url}">
{head_common}  {''.join(ld(s) for s in schema)}
</head>
{pre_main}  <main id="main" class="band legal guide">
    <div class="wrap">
{body}
    </div>
  </main>
{post_main}"""

def crumbs(items):
    """items: list of (name, path or None). Returns (html, schema)."""
    parts = []
    for i, (name, path) in enumerate(items):
        if path and i < len(items) - 1:
            parts.append(f'<li><a href="{path}">{html.escape(name)}</a></li>')
        else:
            parts.append(f'<li aria-current="page">{html.escape(name)}</li>')
    schema = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + (p or "")} for i, (n, p) in enumerate(items)]}
    return '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + "".join(parts) + "</ol></nav>", schema

def cta(kind="guide"):
    return f"""<aside class="gcta card">
          <div><p class="gcta__t">Not sure if your cut was fair?</p><p>Answer four quick questions about your letter. You’ll see which cuts are often challengeable and which are usually valid. Free, no uploads.</p></div>
          <a class="btn" href="{CHECK_URL}&amp;utm_campaign={kind}">Start the free check {ARROW}</a>
        </aside>"""

def refs(text, n_sources):
    """Turn [[n]] markers into superscript links to the Sources list."""
    def one(m):
        n = int(m.group(1))
        assert 1 <= n <= n_sources, f"marker [[{n}]] has no source"
        return f'<sup class="ref"><a href="#src-{n}" aria-label="Source {n}">{n}</a></sup>'
    return re.sub(r"\[\[(\d+)\]\]", one, text)

def sources_html(srcs):
    items = []
    for i, x in enumerate(srcs, 1):
        quote = f'<q>{html.escape(x["quote"])}</q>' if x["quote"] else ""
        items.append(f'<li id="src-{i}"><a href="{html.escape(x["url"])}" target="_blank" rel="noopener">{html.escape(x["title"])}</a>'
                     f'<span class="gsrc__ref">{html.escape(x["ref"])} · {html.escape(x["clause"])}</span>{quote}</li>')
    return ('<section id="sources" class="gsrc"><h2>Sources</h2><p class="gsrc__note">Official government pages. Quotes are the exact wording of each document; '
            'numbers in the text above point here.</p><ol>' + "".join(items) + "</ol></section>")

def build_guide(g):
    path = "/guides/" + g["slug"]
    srcs = g["sources"]
    used = set(int(n) for _, b in g["sections"] for n in re.findall(r"\[\[(\d+)\]\]", b))
    assert used == set(range(1, len(srcs) + 1)), f"{g['slug']}: sources used {sorted(used)} vs {len(srcs)} listed"
    nav, bc = crumbs([("Home", "/"), ("Guides", "/guides/"), (g["short"], path)])
    toc = "".join(f'<li><a href="#s{i+1}">{html.escape(h)}</a></li>' for i, (h, _) in enumerate(g["sections"]))
    secs = "".join(f'\n        <section id="s{i+1}"><h2>{html.escape(h)}</h2>{refs(b.strip(), len(srcs))}</section>' for i, (h, b) in enumerate(g["sections"]))
    verdict = ""
    if g["verdict"]:
        c, label = VERDICT[g["verdict"][0]]
        verdict = f'<p class="gverdict"><span class="vchip vchip--{c}">{label}</span>{html.escape(g["verdict"][1])}</p>'
    faq = "".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q, a in g["faq"])
    related = "".join(f'<li><a class="card grel" href="/guides/{o["slug"]}"><b>{html.escape(o["short"])}</b><span>{html.escape(o["desc"][:110].rsplit(" ", 1)[0])}…</span></a></li>'
                      for o in GUIDES if o is not g)[:]
    body = f"""      {nav}
      <article class="legal__doc gdoc">
        <h1>{html.escape(g['h1'])}</h1>
        <p class="legal__meta">By the HonestClaim team · Updated {UPDATED_TEXT} · <a href="#sources">{len(srcs)} official sources</a> · <a href="/#method">How we check claims</a></p>
        <p class="legal__lead">{g['lead']}</p>
        {verdict}
        <nav class="gtoc" aria-label="On this page"><p>On this page</p><ol>{toc}</ol></nav>{secs}
        {cta(g['slug'])}
        <section id="faq-guide"><h2>Common questions</h2><div class="faq gfaq">{faq}</div></section>
        {sources_html(srcs)}
        <p class="gnote">General information based on the official sources listed above, as checked on {UPDATED_TEXT}. Not legal advice. Your policy wording decides, and your insurer or the Ombudsman makes the final decision. We don’t guarantee outcomes.</p>
      </article>
      <section class="gmore" aria-labelledby="more-h"><h2 id="more-h">More guides</h2><ul class="grels">{related}</ul></section>"""
    schema = [
        {"@context": "https://schema.org", "@type": "Article", "headline": g["title"], "description": g["desc"],
         "datePublished": UPDATED, "dateModified": UPDATED, "inLanguage": "en-IN", "mainEntityOfPage": SITE + path,
         "author": {"@type": "Organization", "name": "HonestClaim", "url": SITE + "/"},
         "citation": sorted({x["url"] for x in srcs}),
         "publisher": {"@type": "Organization", "name": "HonestClaim", "url": SITE + "/"}},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in g["faq"]]},
        bc,
    ]
    return path, page(g["title"] + ": HonestClaim", g["desc"], path, body, schema)

def build_index():
    path = "/guides/"
    nav, bc = crumbs([("Home", "/"), ("Guides", path)])
    cards = "".join(f'<li><a class="card grel" href="/guides/{g["slug"]}"><b>{html.escape(g["h1"])}</b><span>{html.escape(g["desc"])}</span></a></li>' for g in GUIDES)
    body = f"""      {nav}
      <article class="legal__doc gdoc">
        <h1>Health insurance claim guides</h1>
        <p class="legal__lead">Plain-language guides to the cuts and rejections that appear most often on Indian health insurance settlement letters: what each one means, when it’s fair, and when the rules support challenging it.</p>
      </article>
      <ul class="grels grels--index">{cards}</ul>
      <div class="legal__doc">{cta('index')}</div>"""
    schema = [bc, {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Health insurance claim guides", "url": SITE + path,
                   "hasPart": [{"@type": "Article", "headline": g["title"], "url": SITE + "/guides/" + g["slug"]} for g in GUIDES]}]
    return path, page("Health insurance claim guides: HonestClaim",
                      "Plain-language guides to health insurance claim deductions and rejections in India: proportionate deduction, consumables, waiting periods, “not required” rejections and how to complain.",
                      path, body, schema)

def check_csp_hashes():
    """Every inline <script> on the site must be allowed by its sha256 in site/_headers (Content-Security-Policy)."""
    import base64, glob, hashlib
    headers = open(os.path.join(ROOT, "_headers"), encoding="utf-8").read()
    for f in glob.glob(os.path.join(ROOT, "*.html")) + glob.glob(os.path.join(ROOT, "guides", "*.html")):
        for body in re.findall(r"<script>(.*?)</script>", open(f, encoding="utf-8").read(), re.S):
            h = base64.b64encode(hashlib.sha256(body.encode()).digest()).decode()
            assert f"'sha256-{h}'" in headers, f"{f}: inline script not allowed by the CSP in site/_headers (sha256-{h})"

def main():
    out = os.path.join(ROOT, "guides")
    os.makedirs(out, exist_ok=True)
    pages = [build_guide(g) for g in GUIDES] + [build_index()]
    for path, text in pages:
        name = "index.html" if path == "/guides/" else path.split("/")[-1] + ".html"
        open(os.path.join(out, name), "w", encoding="utf-8").write(text)
        print("wrote", path)
    check_csp_hashes()
    print("CSP hashes OK")

if __name__ == "__main__":
    main()
