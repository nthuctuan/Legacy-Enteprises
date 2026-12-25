// Kontrola webu: statické odkazy, zakázaný obsah, smoke test v Chromiu (Playwright).
// Spuštění: node tests/check.mjs   (Playwright musí být k dispozici: require('playwright'))
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve, extname } from 'node:path';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const errors = [];
const fail = (m) => errors.push(m);

const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  if (['.git', 'node_modules', 'tests', 'tools', 'docs'].includes(f)) return [];
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const files = walk(ROOT);
const html = files.filter((f) => f.endsWith('.html'));

// 1) statické kontroly
const FORBIDDEN = [
  [/style="/, 'inline styl (použijte třídu v assets/site.css)'],
  [/Matěj|Klíma/i, 'jméno bývalého spoluzakladatele'],
  [/legent\.ai/i, 'neplatná doména legent.ai'],
  [/success fee|retainer|15–35 tis/i, 'starý neschválený ceník'],
  [/contact@legacyenterprises\.cz/i, 'neexistující schránka contact@'],
  [/<script[^>]+src="https?:/i, 'externí skript'],
  [/fonts\.googleapis|fonts\.gstatic/i, 'externí písma'],
];
for (const f of html) {
  const s = readFileSync(f, 'utf8');
  const rel = f.slice(ROOT.length + 1);
  for (const [re, why] of FORBIDDEN) if (re.test(s)) fail(`${rel}: ${why}`);
  if (!/<html lang="(cs|vi)">/.test(s)) fail(`${rel}: chybí lang`);
  if (!/<title>[^<]{10,}<\/title>/.test(s)) fail(`${rel}: chybí title`);
  if (!/name="description"/.test(s)) fail(`${rel}: chybí description`);
  if (!/IČO 30341884/.test(s)) fail(`${rel}: chybí IČO 30341884 v patičce`);
  for (const m of s.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(u)) continue;
    let p = u.startsWith('/') ? join(ROOT, u) : join(dirname(f), u);
    if (u.endsWith('/') || existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
    if (!existsSync(p)) fail(`${rel}: nefunkční odkaz ${u}`);
  }
  for (const m of s.matchAll(/href="#([^"]+)"/g)) if (!s.includes(`id="${m[1]}"`)) fail(`${rel}: kotva #${m[1]} neexistuje`);
}
if (readFileSync(join(ROOT, 'CNAME'), 'utf8').trim() !== 'legacyenterprises.cz') fail('CNAME musí být legacyenterprises.cz');
const idx = readFileSync(join(ROOT, 'index.html'), 'utf8');
if (!idx.includes('legent-grafit.svg') || !idx.includes('class="arrow"')) fail('index.html: hlavní stránka musí být v nové identitě (logo LEGENT + šipka)');

for (const f of ['index.html', 'diagnostika.html', 'venture-studio.html', 'ai-implementace.html', 'nastupnictvi.html']) {
  const s = readFileSync(join(ROOT, f), 'utf8');
  const ld = s.match(/<script type="application\/ld\+json" id="faq-ld">([\s\S]*?)<\/script>/);
  const n = (s.match(/<details>\s*<summary>/g) || []).length;
  try { if (!ld || JSON.parse(ld[1]).mainEntity.length !== n) fail(`${f}: FAQ JSON-LD neodpovídá otázkám – spusťte python3 tools/faq-jsonld.py`); }
  catch { fail(`${f}: FAQ JSON-LD není platný JSON`); }
}

// 2) smoke test v prohlížeči
const TYPES = { '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
  let p = join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); return res.end(readFileSync(join(ROOT, '404.html'))); }
  res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' });
  res.end(readFileSync(p));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;

let chromium;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { console.warn('Playwright není k dispozici – přeskakuji testy v prohlížeči'); }
if (chromium) {
  const browser = await chromium.launch();
  const pages = html.map((f) => '/' + f.slice(ROOT.length + 1).replace(/index\.html$/, ''));
  for (const vp of [{ width: 390, height: 844 }, { width: 1366, height: 860 }]) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const jsErr = [];
    page.on('pageerror', (e) => jsErr.push(e.message));
    page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) jsErr.push('CSP: ' + m.text()); });
    await page.route('https://api.web3forms.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' }));
    for (const u of pages) {
      jsErr.length = 0;
      await page.goto(base + u, { waitUntil: 'load' });
      await page.mouse.wheel(0, 4000); await page.waitForTimeout(150);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 1) fail(`${u} @${vp.width}: vodorovné přetečení ${over}px`);
      if (jsErr.length) fail(`${u} @${vp.width}: JS chyba ${jsErr.join('; ')}`);
    }
    // zdroj kampaně z odkazu se přenese do formuláře
    await page.goto(base + '/diagnostika.html?utm_source=qr&utm_campaign=test');
    if ((await page.locator('input[name="kampan"]').inputValue().catch(() => '')) !== 'source=qr, campaign=test') fail('kampaň z odkazu se nepřenesla do formuláře');
    // test připravenosti
    await page.goto(base + '/test-pripravenosti.html');
    for (let i = 1; i <= 10; i++) await page.check(`input[name="q${i}"][value="${i % 3 === 0 ? 0 : i % 2 ? 2 : 1}"]`);
    await page.click('#quiz button[type="submit"]');
    const score = await page.textContent('[data-score]');
    const summary = await page.inputValue('[data-summary]');
    if (!/^\d+$/.test(score) || !summary.startsWith('Celkem')) fail(`test připravenosti nespočítal výsledek (${score}, ${summary})`);
    // vícekrokový formulář diagnostiky
    await page.goto(base + '/diagnostika.html');
    await page.click('[data-step].is-active [data-next]');
    if (await page.locator('[data-step]').nth(1).evaluate((e) => e.classList.contains('is-active'))) fail('wizard: prošel bez vyplnění role');
    await page.check('input[name="role"][value="Majitel firmy"]');
    await page.click('[data-step].is-active [data-next]');
    await page.selectOption('select[name="velikost"]', '2–9');
    await page.selectOption('select[name="horizont"]', 'Za 3–5 let');
    await page.click('[data-step].is-active [data-next]');
    await page.fill('input[name="name"]', 'Test'); await page.fill('input[name="email"]', 'test@example.com');
    await page.check('input[name="souhlas"]');
    await Promise.all([page.waitForURL(/podekovani\.html/, { timeout: 5000 }).catch(() => fail('wizard: po odeslání nepřešel na poděkování')), page.click('button[type="submit"]')]);
    // ceník: skrytý, dokud není zveřejněn; náhled z administrace ho ukáže jen v tomto prohlížeči
    await page.goto(base + '/nastupnictvi.html'); await page.waitForTimeout(300);
    if (await page.locator('[data-cenik]').isVisible()) fail('ceník je vidět, ačkoli není zveřejněn');
    await page.goto(base + '/admin/');
    await page.waitForSelector('[data-s="2.2.cena"]');
    await page.fill('[data-s="2.2.cena"]', '12345');
    if (!/12\s345/.test(await page.textContent('[data-calc="oceneni.unit"]'))) fail('admin: změna ceny se nepromítla do výpočtu');
    await page.evaluate(() => document.querySelector('[data-act="nahled"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await page.goto(base + '/nastupnictvi.html'); await page.waitForSelector('[data-cenik]:not([hidden])', { timeout: 3000 }).catch(() => {});
    if (!/12\s345/.test(await page.locator('[data-cenik]').textContent())) fail('náhled ceníku: cena z administrace se na stránce neukázala');
    await page.evaluate(() => localStorage.clear());
    await ctx.close();
  }
  // bez JavaScriptu: formuláře mají fungovat klasickým odesláním, test má vysvětlení
  { const ctx = await browser.newContext({ javaScriptEnabled: false }); const p = await ctx.newPage();
    await p.goto(base + '/test-pripravenosti.html');
    if (!(await p.locator('noscript').count())) fail('test připravenosti: chybí <noscript> vysvětlení');
    await p.goto(base + '/diagnostika.html');
    if (!(await p.locator('input[name="email"]').isVisible())) fail('diagnostika bez JS: pole e-mail není vidět');
    await ctx.close(); }
  // přístupnost (axe-core, WCAG 2 A/AA) – jen pokud je nainstalovaný
  let axeSrc = null;
  try { axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'); } catch { console.warn('axe-core chybí – přeskakuji kontrolu přístupnosti'); }
  if (axeSrc) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 860 }, reducedMotion: 'reduce', bypassCSP: true });
    for (const u of pages) {
      await page.goto(base + u); await page.addScriptTag({ content: axeSrc });
      await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' });
      await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')));
      const v = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((x) => `${x.id}: ${x.nodes[0].target.join(' ')}`));
      for (const x of v) fail(`${u}: přístupnost ${x}`);
    }
  }
  await browser.close();
}
server.close();
if (errors.length) { console.error('✗ ' + errors.length + ' chyb:\n  ' + errors.join('\n  ')); process.exit(1); }
console.log(`✓ ${html.length} stránek v pořádku`);
