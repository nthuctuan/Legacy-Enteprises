// Vygeneruje assets/img/og.png (1200×630) v nové identitě. Spuštění: node tools/og.mjs
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<html><head><style>
@font-face{font-family:M;src:url(file://${ROOT}/assets/fonts/manrope-wght.woff2)}
@font-face{font-family:I;src:url(file://${ROOT}/assets/fonts/inter-wght.woff2)}
body{margin:0;width:1200px;height:630px;background:#F6F5F1;color:#0D0D0D;font-family:I;display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px;box-sizing:border-box}
h1{font:800 84px/1 M;letter-spacing:-.035em;margin:0}span{background:linear-gradient(#BEC2C8,#BEC2C8) no-repeat 0 88%/100% .26em;color:#2E3C4E}
p{font-size:28px;color:#5F6672;margin:0;letter-spacing:.12em;text-transform:uppercase;font-family:M;font-weight:600}
img{width:300px}</style></head><body><img src="file://${ROOT}/assets/img/legent-grafit.svg">
<h1>Připraveni na<br><span>budoucnost</span>?</h1><p>Rozjezd · Rozvoj · Nástupnictví</p></body></html>`, { waitUntil: 'load' });
await p.waitForTimeout(300);
await p.screenshot({ path: `${ROOT}/assets/img/og.png` }); await b.close();
