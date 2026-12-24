# Legacy Enterprises – web legacyenterprises.cz

Statický web v nové identitě LEGENT. Konverzní stránky pro majitele firem, kteří řeší předání nebo prodej.

| Stránka | Účel |
|---|---|
| `index.html` | Úvod se šipkou (Rozjezd · Rozvoj · Nástupnictví), důkazy z výzkumu, FAQ, formulář |
| `diagnostika.html` | Hlavní konverzní stránka služby „Připraveno k předání“ s 3krokovým formulářem |
| `test-pripravenosti.html` | 10 otázek → skóre po oblastech (lidé, procesy, čísla, plán) → odeslání výsledku |
| `pripadova-studie.html` | Výzkum 74 respondentů (CZ/EN/VN), režim prezentace klávesou P |
| `vi/` | Vietnamská verze s formulářem |
| `ochrana-osobnich-udaju.html`, `podekovani.html`, `404.html` | Právní informace, poděkování, chyba |

```bash
npm install && npx playwright install chromium   # jednou
npm test        # kontrola odkazů, zakázaného obsahu a smoke test v prohlížeči
npm start       # http://localhost:8000
npm run og      # přegeneruje assets/img/og.png
python3 tools/faq-jsonld.py   # po změně otázek a odpovědí
```

Testy hlídají: odkazy, zakázaný obsah, mobil i desktop, JS chyby a CSP, formuláře (i bez JS), přístupnost (axe).

Pravidla obsahu a identity: [CLAUDE.md](CLAUDE.md). Nasazení: `.github/workflows/pages.yml` (jen větev `main`).
