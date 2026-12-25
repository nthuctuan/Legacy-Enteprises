# Pravidla projektu – web legacyenterprises.cz

Závazná pravidla pro každou úpravu (lidé i AI). Při rozporu platí tento soubor.

## Identita (závazné od 15. 12. 2026)
- Hlavní web je **vždy v nové identitě LEGENT**: logo 120 (šipky L → · G ↻ · T ↑ a proužky E E N),
  písma **Manrope** (nadpisy) + **Inter** (text), barvy Černá #0D0D0D, Papír #F6F5F1, Bílá, Kouř #5F6672,
  Stříbro #BEC2C8, Půlnoc #2E3C4E. Stará modro-zlatá identita sem **nepatří** (je jen v archivu repozitáře Legent).
- Šipky = **Rozjezd · Rozvoj · Nástupnictví**. Pracovní slogan „Připraveni na budoucnost?“, CTA „Připraveni na změnu“.
- Tokeny barev jsou jen v `assets/koncept.css` (`--c-*`). Doplňky v `assets/site.css`. **Žádné inline styly.**

## Obsah
- Česky (primárně), vietnamsky `vi/`. Jen ověřitelná čísla se zdrojem, žádné nepodložené sliby.
- **První služba = diagnostika „Připraveno k předání“** (pevná cena předem, cena zatím neuvedena – čeká na majitele).
  Starý ceník (retainer, success fee) **nepoužívat**, dokud ho majitel znovu nepotvrdí.
- Nikdy nejmenovat bývalého spoluzakladatele ani zrušené produktové projekty Venture Studia.
- IČO **30341884** v patičce každé stránky. Doména jen **legacyenterprises.cz** (a legent.cz), nikdy legent.ai.
- Kontakt: `legacyenterprises.cz@gmail.com` (schránka contact@legacyenterprises.cz neexistuje).

## Technika
- Čisté HTML/CSS/JS, písma self-hosted, žádné cookies, žádné externí skripty ani analytika.
- Formuláře: Web3Forms (veřejný access_key v HTML je v pořádku), honeypot `botcheck`, záloha mailto.
  Je to externí služba → uvedeno v `ochrana-osobnich-udaju.html`.
- Šipku kreslí `assets/koncept.js` podle kotev `[data-a]` v `index.html` – při úpravách struktury úvodní stránky
  zachovat třídy a kotvy (`hero`, `axis`, `stripe`, `gen`, `key`, `clock`, `.ch--layers`, `#otazky`, `#generace`).
- Před každým pushem `npm test` (statická kontrola + Playwright). Interní a obchodní dokumenty patří na Google Drive,
  ne do tohoto veřejného repozitáře.
- Do `main` (= ostrý web) jen se souhlasem majitele. GitHub Pages: Source = **GitHub Actions**.

## Bezpečnost a kvalita (doplněno 24. 12. 2026)
- Každá stránka má `<meta http-equiv="Content-Security-Policy">`: jen vlastní soubory, `connect-src` a `form-action`
  jen `https://api.web3forms.com`. Nová externí služba = upravit CSP na **všech** stránkách a uvést ji v ochraně údajů.
  Inline `<script>` (kromě JSON-LD) a inline styly CSP zablokuje.
- FAQ: po změně otázek v `.faq` spustit `python3 tools/faq-jsonld.py` (test hlídá soulad JSON-LD s otázkami).
- Přístupnost WCAG 2 A/AA (axe) a funkčnost bez JavaScriptu jsou součástí `npm test`.
- Text souhlasu ve formuláři musí být v jednom `<span>` (jinak se na mobilu rozpadne).

## Ceník a administrace
- Ceny jen v `assets/data/cenik.json` (žádné ceny natvrdo v HTML). Navrhované ceny jsou hypotéza – zveřejnit až se souhlasem majitele (`"zverejnit": true`).
- Plán, skutečnost a náklady nikdy do repozitáře (je veřejný) – jen localStorage v /admin/ a export na Drive.
- Novou stránku přidej do `tools/layout.py`, `sitemap.xml`, `pages.yml` (seznam souborů) a případně do `tools/faq-jsonld.py`.
