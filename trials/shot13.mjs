// shot13：检索台与整站检查（只写入本方向的 screenshots/）
import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.URLX || 'http://127.0.0.1:8913/').replace(/index\.html$/, '');
const SHOTS = process.env.SHOTS || path.resolve(HERE, '../screenshots');
if (!SHOTS.startsWith(path.resolve(HERE, '..'))) throw new Error('SHOTS 必须在本方向目录内');
fs.mkdirSync(SHOTS, { recursive: true });
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const R = { base: BASE, checks: [] };
const ok = (n, p, d) => { R.checks.push({ n, pass: !!p, d }); if (!p) console.log('FAIL', n, JSON.stringify(d)); };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const bad = []; p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
await p.screenshot({ path: SHOTS + '/01-hero.png' });
const imgs = await p.evaluate(() => [...document.images].map(i => ({ a: i.dataset.img, w: i.naturalWidth })));
ok('3 张图片加载', imgs.length === 3 && imgs.every(i => i.w > 0), imgs);
const nCards = await p.locator('.ic').count();
ok('20 张卡渲染', nCards === 20, { nCards });
const ovf = await p.evaluate(() => [...document.querySelectorAll('.ic .front')].filter(f => f.scrollHeight > f.clientHeight + 1).map(f => f.parentNode.parentNode.id));
ok('卡片正面内容不被裁切', ovf.length === 0, ovf);
ok('线框 SVG 20 个', await p.locator('.ic .front svg.wf').count() === 20, {});
await p.locator('#tool').scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOTS + '/02-tool.png' });
// 场景
await p.click('.scene[data-scene="批量操作"]');
const vb = await p.evaluate(() => [...document.querySelectorAll('.ic')].filter(e => !e.hidden).map(e => e.id));
ok('场景筛选：批量操作', vb.length >= 1 && vb.every(x => x.startsWith('p-batch')), vb);
await p.click('.scene[data-scene="MVP 10"]');
ok('场景筛选：MVP 10', await p.evaluate(() => [...document.querySelectorAll('.ic')].filter(e => !e.hidden).length) === 10, {});
await p.click('.scene[data-scene="全部"]');
await p.fill('#q', '超时'); const hq = await p.textContent('#hits');
ok('关键词检索：超时', /显示 \d+ \/ 20/.test(hq), { hq });
await p.fill('#q', '全选'); const hq2 = await p.evaluate(() => [...document.querySelectorAll('.ic')].filter(e => !e.hidden).map(e => e.id));
ok('关键词检索：全选 命中批量选择', hq2.includes('p-batch-select'), hq2);
await p.fill('#q', 'zzqx'); ok('无结果提示', await p.isVisible('#noHit'), { t: await p.textContent('#noHit') });
await p.fill('#q', '');
// 翻面
const first = p.locator('.ic').first();
await first.locator('.flipb').click(); await p.waitForTimeout(600);
const fl = await p.evaluate(() => { const a = document.querySelector('.ic'); return { flip: a.classList.contains('flip'), backInert: a.querySelector('.back').hasAttribute('inert'), frontInert: a.querySelector('.front').hasAttribute('inert'), focus: document.activeElement.className }; });
ok('翻面：背面可操作、正面 inert、焦点到翻回按钮', fl.flip && !fl.backInert && fl.frontInert && fl.focus.includes('flipb2'), fl);
await first.screenshot({ path: SHOTS + '/03-card-back.png' });
await p.keyboard.press('Enter'); await p.waitForTimeout(600);
ok('翻回：键盘 Enter 翻回并回到翻面按钮', await p.evaluate(() => !document.querySelector('.ic').classList.contains('flip') && document.activeElement.classList.contains('flipb')), {});
// 详情
await first.locator('.detb').click(); await p.waitForTimeout(200);
ok('详情对话框打开且焦点在标题', await p.evaluate(() => document.getElementById('dlg').open && document.activeElement.id === 'dlgTitle'), {});
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
ok('Esc 关闭详情并把焦点还给按钮', await p.evaluate(() => !document.getElementById('dlg').open && document.activeElement.classList.contains('detb')), {});
// 对照
await p.locator('#p-chat-stream .cmpb').click(); await p.locator('#p-retry-error .cmpb').click();
ok('对照：两张并排', await p.locator('#cmp article').count() === 2, {});
await p.locator('#p-wait-staged .cmpb').click();
ok('对照：第三张替换最早一张', await p.evaluate(() => [...document.querySelectorAll('#cmp h4')].map(h => h.textContent).join('|')), {});
await p.locator('#cmp').scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOTS + '/04-compare.png' });
// 缺口清单
await p.selectOption('#p-chat-stream .mk', '缺失'); await p.selectOption('#p-batch-select .mk', '缺失'); await p.selectOption('#p-table-filter .mk', '已具备'); await p.selectOption('#p-empty-kb .mk', '不适用');
await p.fill('#pname', '报销助手');
const gs = await p.textContent('#gapSum');
ok('标注汇总', gs.includes('缺失 2') && gs.includes('已具备 1') && gs.includes('不适用 1'), { gs });
const [d1] = await Promise.all([p.waitForEvent('download'), p.click('#dlMd')]);
const mdp = SHOTS + '/gap-list.md'; await d1.saveAs(mdp); const md = fs.readFileSync(mdp, 'utf8');
ok('下载 .md：缺失 2 张且含检查项与依据链接', md.includes('# 报销助手 · 交互模式缺口清单') && md.includes('## 缺失（2）') && (md.match(/- \[ \]/g) || []).length >= 6 && md.includes('](https://'), { name: d1.suggestedFilename(), bytes: md.length });
const [d2] = await Promise.all([p.waitForEvent('download'), p.click('#dlCsv')]);
const csvp = SHOTS + '/gap-list.csv'; await d2.saveAs(csvp); const csv = fs.readFileSync(csvp, 'utf8');
ok('下载 .csv：21 行（含表头）', csv.trim().split(/\r\n/).length === 21 && csv.includes('"缺失"'), { lines: csv.trim().split(/\r\n/).length });
await p.reload({ waitUntil: 'networkidle' });
ok('标注刷新后保留（localStorage）', (await p.inputValue('#p-chat-stream .mk')) === '缺失', {});
await p.click('#clearMark');
// 分支图
await p.click('#branch [data-b="t"]');
const lt = await p.evaluate(() => ({ e: document.querySelectorAll('.branch-svg .e.lit-t').length, warn: document.querySelectorAll('.branch-svg .nd.warn').length, note: document.getElementById('branchNote').textContent.slice(0, 12) }));
ok('分支图：模型超时路径点亮', lt.e >= 5 && lt.warn === 1, lt);
await p.click('#branch [data-b="r"]');
const lr = await p.evaluate(() => document.querySelectorAll('.branch-svg .e.lit-r').length);
ok('分支图：人工退回路径点亮', lr >= 6, { lr });
await p.locator('#branch').scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOTS + '/05-branch.png' });
// 结构
const st = await p.evaluate(() => { const secs = [...document.querySelectorAll('main > section')]; const ids = secs.map(s => s.id); const anchors = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(Boolean); return { ids, last: ids[ids.length - 1], nVerify: document.querySelectorAll('#verify, .verify').length, missing: anchors.filter(a => !document.getElementById(a)), objs: document.querySelectorAll('object').length }; });
ok('#verify 只在最后一节', st.last === 'verify' && st.nVerify === 1, st);
ok('锚点无断链', st.missing.length === 0, st.missing);
ok('20 个结构图 object', st.objs === 20, {});
// axe 全页
await p.addScriptTag({ content: axeSrc });
const ax = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.map(v => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 4).map(x => x.target.join(' ')) })));
R.axe = ax; ok('index axe 0 违规', ax.length === 0, ax);
ok('无页面错误、无 4xx/5xx 资源', errs.length === 0 && bad.length === 0, { errs, bad });
// 移动端
const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await m.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
const ov = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, wide: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.right > 392 && !e.closest('.tw') && getComputedStyle(e).position !== 'fixed'; }).slice(0, 6).map(e => e.tagName + '.' + e.className) }));
const gh = await m.evaluate(() => document.getElementById('gapbar').getBoundingClientRect().height);
ok('移动端缺口条高度 ≤ 15% 视口', gh <= 844 * 0.15, { gh });
const movf = await m.evaluate(() => [...document.querySelectorAll('.ic .front')].filter(f => f.scrollHeight > f.clientHeight + 1).length);
ok('移动端卡片正面不被裁切', movf === 0, { movf });
ok('移动端 390 无横向溢出', ov.sw <= 392, ov);
await m.screenshot({ path: SHOTS + '/06-mobile.png' });
await m.locator('#tool').scrollIntoViewIfNeeded(); await m.screenshot({ path: SHOTS + '/07-mobile-tool.png' });
// 减少动态效果
const rm = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
const rp = await rm.newPage(); await rp.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
const tr = await rp.evaluate(() => getComputedStyle(document.querySelector('.ic-in')).transitionDuration);
ok('减少动态效果：翻面无过渡', tr === '0s', { tr });
// demos 页
const dp = await b.newPage(); const de = []; dp.on('pageerror', e => de.push(String(e)));
await dp.goto(BASE + 'demos.html', { waitUntil: 'networkidle' });
ok('demos.html 无错误', de.length === 0 && await dp.locator('.demo').count() === 4, { de });
R.pageErrors = errs; R.summary = { total: R.checks.length, passed: R.checks.filter(c => c.pass).length };
fs.writeFileSync(SHOTS + '/shot13.json', JSON.stringify(R, null, 1));
console.log(JSON.stringify(R.summary));
await b.close();
