// Vygeneruje sdílecí obrázky 1200×630 v nové identitě. Spuštění: node tools/og.mjs
// og.png (výchozí) + og-rozjezd.png, og-rozvoj.png, og-nastupnictvi.png pro stránky služeb.
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { writeFileSync, unlinkSync } from 'node:fs';
const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const IMGS = [
  ['og.png', '', 'Připraveni na<br><span>budoucnost</span>?', 'Rozjezd · Rozvoj · Nástupnictví'],
  ['og-rozjezd.png', 'rozjezd.svg', 'Rozjeďte firmu<br><span>bez slepých uliček</span>.', '01 · Rozjezd · Venture Studio'],
  ['og-rozvoj.png', 'rozvoj.svg', 'Méně rutiny,<br><span>víc času</span> na firmu.', '02 · Rozvoj · AI implementace'],
  ['og-nastupnictvi.png', 'nastupnictvi.svg', 'Předejte firmu<br><span>v klidu</span>.', '03 · Nástupnictví'],
];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [out, ico, h, sub] of IMGS) {
  const tmp = `${ROOT}/tools/.og-tmp.html`;
  writeFileSync(tmp, `<html><head><style>
@font-face{font-family:M;src:url(file://${ROOT}/assets/fonts/manrope-wght.woff2)}
@font-face{font-family:I;src:url(file://${ROOT}/assets/fonts/inter-wght.woff2)}
body{margin:0;width:1200px;height:630px;background:#F6F5F1;color:#0D0D0D;font-family:I;display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px;box-sizing:border-box;position:relative}
h1{font:800 84px/1 M;letter-spacing:-.035em;margin:0}span{background:linear-gradient(#BEC2C8,#BEC2C8) no-repeat 0 88%/100% .26em;color:#2E3C4E}
p{font-size:28px;color:#5F6672;margin:0;letter-spacing:.12em;text-transform:uppercase;font-family:M;font-weight:600}
.logo{width:300px}.ico{position:absolute;right:80px;top:60px;width:180px}</style></head><body><img class="logo" src="file://${ROOT}/assets/img/legent-grafit.svg">
${ico ? `<img class="ico" src="file://${ROOT}/assets/img/${ico}">` : ''}<h1>${h}</h1><p>${sub}</p></body></html>`);
  await p.goto('file://' + tmp, { waitUntil: 'load' }); unlinkSync(tmp);
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${ROOT}/assets/img/${out}` });
}
await b.close();
