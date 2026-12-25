"""Vygeneruje/aktualizuje JSON-LD FAQPage z <details> v .faq. Spuštění: python3 tools/faq-jsonld.py"""
import re, html, json
for f in ['index.html', 'diagnostika.html', 'venture-studio.html', 'ai-implementace.html', 'nastupnictvi.html']:
    s = open(f, encoding='utf-8').read()
    faq = re.search(r'<div class="faq">(.*?)\n\s*</div>', s, re.S).group(1)
    items = []
    for q, a in re.findall(r'<summary>(.*?)</summary>\s*<p>(.*?)</p>', faq, re.S):
        clean = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', t))).replace('\xa0', ' ').strip()
        items.append({"@type": "Question", "name": clean(q), "acceptedAnswer": {"@type": "Answer", "text": clean(a)}})
    block = '<script type="application/ld+json" id="faq-ld">\n' + json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": items}, ensure_ascii=False) + '\n</script>'
    s = re.sub(r'<script type="application/ld\+json" id="faq-ld">.*?</script>', block, s, flags=re.S) if 'id="faq-ld"' in s else s.replace('</head>', block + '\n</head>', 1)
    open(f, 'w', encoding='utf-8').write(s)
    print(f, len(items), 'otázek')
