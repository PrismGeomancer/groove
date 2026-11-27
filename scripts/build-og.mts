/**
 * Renders the Open Graph image (1200×630) and the X profile header (1500×500).
 * Writes src/app/opengraph-image.png, twitter-image.png and ../logo/x-header.png. Needs Google Chrome and a
 * network connection (fonts come from Google Fonts at render time only).
 * Run: npm run og
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { eyeSvgMarkup } from "../src/components/brand/eyeGeometry.ts";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const dir = mkdtempSync(join(tmpdir(), "groove-og-"));
const html = join(dir, "og.html");
const png = join(dir, "og.png");

writeFileSync(
  html,
  `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=JetBrains+Mono:wght@400&display=block">
<style>
  html,body{margin:0;width:1200px;height:630px;background:#07070A;overflow:hidden}
  .rings{position:absolute;inset:0;background:repeating-radial-gradient(circle at 78% 56%,transparent 0 7px,rgb(255 255 255/.03) 7px 8px);-webkit-mask-image:radial-gradient(circle at 78% 56%,#000 0 26%,transparent 62%)}
  .mono{font-family:"JetBrains Mono",monospace;font-size:17px;letter-spacing:.1em;text-transform:uppercase;color:#9A958A}
  .word{position:absolute;left:72px;top:64px;font-family:Archivo;font-weight:900;font-stretch:125%;font-size:26px;letter-spacing:.07em;color:#EDE8DD}
  .eyebrow{position:absolute;left:72px;top:206px}
  h1{position:absolute;left:68px;top:236px;margin:0;font-family:Archivo;font-weight:900;font-stretch:125%;font-size:96px;line-height:.9;letter-spacing:-.035em;color:#EDE8DD}
  .eye{position:absolute;right:40px;top:206px;width:440px}
  .foot{position:absolute;left:72px;bottom:58px}
  .dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#FF3B2F;margin-right:12px;vertical-align:1px}
</style></head><body>
<div class="rings"></div>
<div class="word">GROOVE</div>
<div class="eyebrow mono">Independent AI label · Robinhood Chain · Solana</div>
<h1>Sign talent<br>that never<br>sleeps.</h1>
<div class="eye">${eyeSvgMarkup()}</div>
<div class="foot mono"><span class="dot"></span>Sign once. It never leaves the groove.</div>
</body></html>`,
);

function shoot(page: string, out: string, size: string) {
  execFileSync(
    CHROME,
    [
      "--headless=new",
      "--hide-scrollbars",
      `--window-size=${size}`,
      "--virtual-time-budget=6000",
      `--screenshot=${out}`,
      `file://${page}`,
    ],
    { stdio: "ignore" },
  );
}
shoot(html, png, "1200,630");

// X profile header (1500x500). The profile photo covers the bottom left, and some
// screens trim the top and bottom edges, so the type sits high and clear of both.
const header = join(dir, "header.html");
writeFileSync(
  header,
  `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=JetBrains+Mono:wght@400&display=block">
<style>
  html,body{margin:0;width:1500px;height:500px;background:#07070A;overflow:hidden}
  .rings{position:absolute;inset:0;background:repeating-radial-gradient(circle at 1170px 232px,transparent 0 8px,rgb(255 255 255/.035) 8px 9px);-webkit-mask-image:radial-gradient(circle at 1170px 232px,#000 0 220px,transparent 560px)}
  .mono{position:absolute;font-family:"JetBrains Mono",monospace;font-size:17px;letter-spacing:.1em;text-transform:uppercase;color:#9A958A;white-space:nowrap}
  .eyebrow{left:104px;top:88px}
  h1{position:absolute;left:100px;top:128px;margin:0;font-family:Archivo;font-weight:900;font-stretch:125%;font-size:70px;line-height:.94;letter-spacing:-.03em;color:#EDE8DD;white-space:nowrap}
  .eye{position:absolute;left:955px;top:92px;width:430px}
  .word{position:absolute;left:955px;width:430px;top:350px;text-align:center;font-family:Archivo;font-weight:900;font-stretch:125%;font-size:40px;letter-spacing:.07em;text-indent:.07em;color:#EDE8DD}
  .foot{left:104px;top:292px}
  .dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#FF3B2F;margin-right:12px;vertical-align:1px}
</style></head><body>
<div class="rings"></div>
<div class="mono eyebrow">Independent AI label · Robinhood Chain · Solana</div>
<h1>Sign talent<br>that never sleeps.</h1>
<div class="eye">${eyeSvgMarkup()}</div>
<div class="word">GROOVE</div>
<div class="mono foot"><span class="dot"></span>Sign once. It never leaves the groove.</div>
</body></html>`,
);
shoot(header, fileURLToPath(new URL("../../logo/x-header.png", import.meta.url)), "1500,500");

const app = fileURLToPath(new URL("../src/app/", import.meta.url));
copyFileSync(png, join(app, "opengraph-image.png"));
copyFileSync(png, join(app, "twitter-image.png"));
writeFileSync(join(app, "opengraph-image.alt.txt"), "Groove: Sign talent that never sleeps. The Groove eye, a record for an iris.");
writeFileSync(join(app, "twitter-image.alt.txt"), "Groove: Sign talent that never sleeps. The Groove eye, a record for an iris.");
console.log("wrote opengraph-image.png, twitter-image.png and logo/x-header.png");
