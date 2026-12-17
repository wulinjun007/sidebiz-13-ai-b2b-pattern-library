// t3：ant-design/x 组件在本机 Chrome 渲染：读回各生成状态的 DOM（加载、打字、出错、中止、思考链、引用来源），点击 Sender 的停止按钮，并用 axe-core 做可访问性扫描
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const t0 = Date.now();
execFileSync('node_modules/.bin/esbuild', ['t3_app.jsx', '--bundle', '--minify', '--format=iife', '--jsx=automatic', '--define:process.env.NODE_ENV="production"', '--outfile=out/t3_bundle.js', '--log-level=error']);
const bundleMs = Date.now() - t0;
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const CHROME = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => existsSync(p));
const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 900, height: 1200 } }); const errs = [];
p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
await p.setContent('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>t3</title></head><body><div id="root"></div></body></html>');
await p.addScriptTag({ content: readFileSync('out/t3_bundle.js', 'utf8') }); await p.waitForTimeout(1500);
const dom = await p.evaluate(() => {
  const q = s => document.querySelector(s);
  const cls = el => el ? el.className.toString().split(/\s+/).filter(c => /loading|typing|error|abort|status|success/.test(c)).slice(0, 6) : null;
  const sb = [...document.querySelectorAll('#sender button')].map(x => ({ text: x.textContent.trim(), aria: x.getAttribute('aria-label'), cls: x.className.toString().slice(0, 80) }));
  return { bubbleLoading: { cls: cls(q('#b-loading')), text: q('#b-loading') && q('#b-loading').textContent.trim().slice(0, 20), ariaBusy: q('#b-loading') && q('#b-loading').getAttribute('aria-busy') },
    bubbleError: { cls: cls(q('#b-error')) }, bubbleAbort: { cls: cls(q('#b-abort')) },
    chain: [...document.querySelectorAll('#chain [class*="status"], #chain [class*="-item"]')].length, chainText: q('#chain').textContent.trim().slice(0, 60),
    sources: [...document.querySelectorAll('#sources a')].map(a => a.textContent.trim()), think: q('#think').textContent.trim().slice(0, 30),
    senderButtons: sb, liveRegions: document.querySelectorAll('[aria-live]').length };
});
const typedEarly = await p.textContent('#b-typing'); await p.waitForTimeout(1500); const typedLate = await p.textContent('#b-typing');
const btns = await p.locator('#sender button').all(); let clicked = null;
for (const x of btns) { const before = await p.textContent('#cancelled'); await x.click().catch(() => {}); await p.waitForTimeout(200); if ((await p.textContent('#cancelled')) !== before) { clicked = await x.evaluate(e => e.outerHTML.slice(0, 120)); break; } }
const axe = await p.evaluate(async (src) => { eval(src); const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }); return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, sample: v.nodes[0] && v.nodes[0].target.join(' ') })); }, AXE);
await p.screenshot({ path: '../screenshots/t3-antx.png', fullPage: true });
await b.close();
const out = { x: JSON.parse(readFileSync('node_modules/@ant-design/x/package.json', 'utf8')).version, antd: JSON.parse(readFileSync('node_modules/antd/package.json', 'utf8')).version, react: JSON.parse(readFileSync('node_modules/react/package.json', 'utf8')).version,
  bundleMs, bundleKB: Math.round(readFileSync('out/t3_bundle.js').length / 1024), pageErrors: errs, dom, typing: { early: typedEarly.trim(), late: typedLate.trim() }, cancelClicked: clicked, cancelled: clicked ? 1 : 0, axe };
writeFileSync('t3_out.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1).slice(0, 4000));
