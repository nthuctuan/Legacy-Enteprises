"""Sjednotí hlavní navigaci, mobilní menu a odkazy v patičce na všech českých stránkách.
Spuštění z kořene repozitáře: python3 tools/layout.py
Stránky přidávejte do seznamu NAV/FOOT; vietnamská verze (vi/) má vlastní navigaci."""
import re, glob

NAV = [('venture-studio.html', 'Rozjezd'), ('ai-implementace.html', 'AI a rozvoj'),
       ('nastupnictvi.html', 'Nástupnictví'), ('pripadova-studie.html', 'Výzkum')]
MENU_EXTRA = [('diagnostika.html', 'Diagnostika'), ('test-pripravenosti.html', 'Test připravenosti')]
FOOT = [('./', 'Úvod'), ('venture-studio.html', 'Rozjezd'), ('ai-implementace.html', 'AI a rozvoj'),
        ('nastupnictvi.html', 'Nástupnictví'), ('diagnostika.html', 'Diagnostika'),
        ('test-pripravenosti.html', 'Test připravenosti'), ('pripadova-studie.html', 'Výzkum'),
        ('vi/', 'Tiếng Việt'), ('ochrana-osobnich-udaju.html', 'Ochrana osobních údajů')]


def links(items, pre, cur, ind):
    out = []
    for href, label in items:
        a = f'<a href="{pre}{href}"'
        if href == cur:
            a += ' aria-current="page"'
        if href == 'vi/':
            a += ' hreflang="vi" lang="vi"'
        out.append(f'{ind}{a}>{label}</a>')
    return '\n'.join(out)


for f in sorted(glob.glob('*.html') + glob.glob('admin/*.html')):
    s = open(f, encoding='utf-8').read()
    if 'class="top__nav"' not in s:
        continue
    pre = '/' if f == '404.html' else '../' if f.startswith('admin/') else ''
    cur = f.split('/')[-1] if not f.startswith('admin/') else ''
    nav = ('<nav class="top__nav" aria-label="Hlavní navigace">\n' + links(NAV + [('vi/', 'Tiếng Việt')], pre, cur, '    ') + '\n  </nav>\n'
           '  <details class="top__menu"><summary>Menu</summary>\n    <nav aria-label="Menu">\n'
           + links(NAV + MENU_EXTRA + [('vi/', 'Tiếng Việt')], pre, cur, '      ') + '\n    </nav>\n  </details>')
    s = re.sub(r'<nav class="top__nav".*?</nav>(\s*<details class="top__menu">.*?</details>)?', lambda m: nav, s, count=1, flags=re.S)
    foot = '<nav aria-label="Odkazy v patičce">\n' + links(FOOT, pre, cur, '    ') + '\n  </nav>'
    s = re.sub(r'<nav aria-label="Odkazy v patičce">.*?</nav>', lambda m: foot, s, count=1, flags=re.S)
    open(f, 'w', encoding='utf-8').write(s)
    print('ok', f)
