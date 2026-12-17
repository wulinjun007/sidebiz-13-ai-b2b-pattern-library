// shot13：整站自动检查（首页 / 抽屉 / 对照 / 缺口清单下载 / 档案 / 线框 / 移动端 / 减少动效 / axe）
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = (process.env.URLX || 'http://127.0.0.1:8913/').replace(/index\.html$/, '');
const CHROME = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const R = { base: BASE, checked_at: new Date().toISOString(), checks: [], axe: {} };
const ok = (n, pass, d) => { R.checks.push({ n, pass: !!pass, d }); if (!pass) console.log('FAIL', n, JSON.stringify(d)); };
const visibleIds = (p) => p.evaluate(() => [...document.querySelectorAll('.pcard')].filter(e => !e.hidden).map(e => e.dataset.id));

const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const bad = []; p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });

async function axe(label) {
  await p.addScriptTag({ content: axeSrc });
  const res = await p.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, target: v.nodes.slice(0, 4).map(n => n.target.join(' ')) }));
  });
  R.axe[label] = res;
  ok('axe ' + label + ' 0 违规', res.length === 0, res);
}

/* ---------- index ---------- */
await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
await p.evaluate(() => localStorage.clear());
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(1500); // 等 20 张卡的入场动画结束再扫对比度

const data = await p.evaluate(() => ({
  cards: window.PAT.cards.length, scenes: window.PAT.scenes.length, mvp: window.PAT.mvp.length,
  fourStates: window.PAT.cards.every(c => c.states.length === 4 && c.checks.length >= 3 && c.solution.length >= 3 && c.refs.length >= 1),
  projects: window.PROJECTS.length, sorted: window.PROJECTS.every((x, i, a) => i === 0 || a[i - 1].total >= x.total),
  refs: (() => { const s = new Set(); window.PAT.cards.forEach(c => c.refs.forEach(r => s.add(r.url))); return s.size; })()
}));
ok('数据：20 张卡 / 9 场景 / 10 MVP / 每张 4 状态与 ≥3 检查项', data.cards === 20 && data.scenes === 9 && data.mvp === 10 && data.fourStates, data);
ok('数据：GitHub 20 项按总分降序；规范链接 19 条', data.projects === 20 && data.sorted && data.refs === 19, data);

ok('首屏渲染 20 张模式卡', await p.locator('#deck .pcard').count() === 20, {});
ok('20 个自绘缩略图已渲染（非空）', await p.evaluate(() => [...document.querySelectorAll('#deck .pcard .slide')].filter(s => s.textContent.trim().length > 20).length) === 20, {});
ok('20 个缩略图有可访问图像名称 + 独立点击热区', await p.locator('#deck .pcard-visual-art[role="img"]').count() === 20 && await p.locator('#deck .pcard-visual-hit').count() === 20, {});
ok('首屏 Bento 3 张预览', await p.locator('.mosaic-tile .slide').count() === 3, {});

await p.click('.filter-pill[data-scene="批量操作"]');
ok('场景筛选：批量操作 = 2 张', JSON.stringify(await visibleIds(p)) === JSON.stringify(['batch-select', 'batch-progress']), await visibleIds(p));
await p.click('.filter-pill[data-scene="MVP 10"]');
ok('场景筛选：MVP 10 = 10 张', (await visibleIds(p)).length === 10, {});
await p.click('.filter-pill[data-scene="全部"]');
await p.fill('#q', '全选');
ok('关键词检索：全选命中批量选择', JSON.stringify(await visibleIds(p)) === JSON.stringify(['batch-select']), await visibleIds(p));
await p.fill('#q', 'zzqx');
ok('无结果提示与建议词', await p.isVisible('#noHit') && await p.locator('#noHit [data-suggest]').count() === 3, {});
await p.click('#noHitClear');
ok('清除筛选后恢复 20 张', (await visibleIds(p)).length === 20 && await p.inputValue('#q') === '', {});
await p.click('#topSearch'); await p.waitForTimeout(500);
ok('顶栏搜索：聚焦搜索框', await p.evaluate(() => document.activeElement.id === 'q'), {});
await p.fill('#q', '');

await axe('index');
ok('首屏底部缺口按钮初始隐藏', await p.locator('#bottomDock').isHidden(), {});

// 详情抽屉
await p.evaluate(() => document.querySelector('#gallery').scrollIntoView({ behavior: 'instant', block: 'start' }));
await p.waitForTimeout(200);
await p.locator('#p-chat-stream .pcard-visual-hit').click();
await p.waitForTimeout(500);
const d0 = await p.evaluate(() => ({
  open: !document.getElementById('sheetRoot').hidden, cls: document.getElementById('sheetRoot').className,
  title: document.getElementById('sheetTitle')?.textContent, focusIn: document.querySelector('.sheet-panel').contains(document.activeElement),
  role: document.querySelector('.sheet-panel')?.getAttribute('role'), modal: document.querySelector('.sheet-panel')?.getAttribute('aria-modal'),
  inert: document.getElementById('app').hasAttribute('inert'), states: document.querySelectorAll('.dstate').length,
  sol: document.querySelectorAll('.solution-list li').length
}));
ok('详情抽屉：打开、标题、焦点进入、背景 inert', d0.open && d0.cls.includes('is-open') && d0.title === '流式回答与停止生成' && d0.focusIn && d0.role === 'dialog' && d0.modal === 'true' && d0.inert, d0);
ok('详情抽屉：4 个异常状态 + 标准解法', d0.states === 4 && d0.sol >= 3, d0);
await axe('detail');
await p.click('.seg-btn[data-mark-set="缺失"]'); await p.waitForTimeout(150);
const m1 = await p.evaluate(() => ({ top: document.getElementById('topGapCount').textContent, mark: document.querySelector('#p-chat-stream .pcard-mark').textContent, dock: !document.getElementById('bottomDock').hidden }));
ok('详情标记「缺失」：计数、卡片标记、底部条同步', m1.top === '1 / 20' && m1.mark === '缺失' && m1.dock, m1);
await p.click('[data-sheet-nav="1"]'); await p.waitForTimeout(200);
ok('详情上一张 / 下一张：切到下一张卡', await p.locator('#sheetTitle').textContent() === '多轮追问与上下文范围', {});
await p.click('[data-sheet-compare]'); await p.waitForTimeout(120);
ok('详情「加入对照」：aria-pressed=true', await p.getAttribute('[data-sheet-compare]', 'aria-pressed') === 'true', {});
await p.keyboard.press('Escape'); await p.waitForTimeout(450);
const afterEsc = await p.evaluate(() => ({ hidden: document.getElementById('sheetRoot').hidden, focus: document.activeElement.className, cmp: window.PAT13.state().cmp }));
ok('Esc 关闭详情并把焦点还给触发按钮', afterEsc.hidden && afterEsc.focus === 'pcard-visual-hit' && afterEsc.cmp.length === 1, afterEsc);

// 对照
await p.locator('#p-retry-error [data-action="compare"]').click(); await p.waitForTimeout(150);
ok('对照：底部条出现 2 张并可并排', !(await p.locator('#dockCompare').isHidden()) && await p.locator('#dockCompareGo').isEnabled() && (await p.locator('.dock-chip').count()) === 2, {});
await p.click('#dockCompareGo'); await p.waitForTimeout(500);
ok('对照抽屉：两张并排、7 组字段', await p.locator('.cmp-col').count() === 2 && await p.locator('.cmp-col').first().locator('.cmp-block').count() >= 6, {});
await axe('compare');
await p.keyboard.press('Escape'); await p.waitForTimeout(450);

// 缺口清单
await p.click('#sideGap'); await p.waitForTimeout(500);
ok('缺口抽屉：标题与概览', await p.locator('#gapTitle').textContent() === '我的缺口清单' && await p.locator('.gap-donut b').textContent() === '1', {});
await p.locator('[data-gap-set="缺失"][data-id="batch-select"]').click();
await p.locator('[data-gap-set="已具备"][data-id="table-filter"]').click();
await p.locator('[data-gap-set="不适用"][data-id="empty-kb"]').click();
await p.fill('#pname', '报销助手'); await p.waitForTimeout(150);
const st = await p.evaluate(() => window.PAT13.state());
const counts = await p.locator('#gapOverview').innerText();
ok('缺口清单：逐张标记同步到状态与概览', st.marks['chat-stream'] === '缺失' && st.marks['batch-select'] === '缺失' && st.marks['table-filter'] === '已具备' && st.marks['empty-kb'] === '不适用' && /缺失\s*2/.test(counts) && /已具备\s*1/.test(counts) && /不适用\s*1/.test(counts), { counts, marks: st.marks });
await axe('gap');
const [d1] = await Promise.all([p.waitForEvent('download'), p.click('#dlMd')]);
const mdPath = fileURLToPath(new URL('./gap-list.md', import.meta.url)); await d1.saveAs(mdPath);
const md = fs.readFileSync(mdPath, 'utf8');
ok('下载 .md：产品名、缺失 2 张、检查项与依据链接', md.includes('# 报销助手 · 交互模式缺口清单') && md.includes('## 缺失（2）') && (md.match(/- \[ \]/g) || []).length >= 6 && md.includes('](https://'), { file: d1.suggestedFilename(), bytes: md.length });
const [d2] = await Promise.all([p.waitForEvent('download'), p.click('#dlCsv')]);
const csvPath = fileURLToPath(new URL('./gap-list.csv', import.meta.url)); await d2.saveAs(csvPath);
const csv = fs.readFileSync(csvPath, 'utf8');
ok('下载 .csv：21 行（含表头）且含中文表头', csv.trim().split(/\r\n/).length === 21 && csv.includes('"缺失"'), { lines: csv.trim().split(/\r\n/).length });
await p.keyboard.press('Escape'); await p.waitForTimeout(450);
await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(500);
const persisted = await p.evaluate(() => ({ top: document.getElementById('topGapCount').textContent, mark: document.querySelector('#p-chat-stream .pcard-mark').textContent, state: window.PAT13.state() }));
ok('刷新后标注保留（localStorage）', persisted.top === '4 / 20' && persisted.mark === '缺失' && Object.keys(persisted.state.marks).length === 4, persisted);
await p.click('#topGap'); await p.waitForTimeout(500);
ok('刷新后产品名保留', await p.inputValue('#pname') === '报销助手', {});
await p.click('#clearMark'); await p.waitForTimeout(200);
const cleared = await p.evaluate(() => ({ n: Object.keys(window.PAT13.state().marks).length, top: document.getElementById('topGapCount').textContent, donut: document.querySelector('.gap-donut b').textContent }));
ok('清空标注：状态与计数归零', cleared.n === 0 && cleared.top === '0 / 20' && cleared.donut === '0', cleared);
await p.keyboard.press('Escape'); await p.waitForTimeout(450);
fs.rmSync(mdPath, { force: true }); fs.rmSync(csvPath, { force: true });

// GitHub 20 / 全球参考
ok('GitHub 项目：3 张领奖台 + 17 行列表', await p.locator('.repo-card').count() === 3 && await p.locator('.repo-row').count() === 17, {});
await p.locator('#moreRepos summary').click();
ok('GitHub 项目：折叠面板可展开', await p.evaluate(() => document.getElementById('moreRepos').open), {});
ok('全球参考：8 张来源卡（含 4 个组件文档）', await p.locator('.ref-card').count() === 8 && await p.locator('.ref-doc-links a').count() === 4, {});
ok('页面锚点无断链', await p.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(Boolean).every(id => document.getElementById(id))), {});

/* ---------- research ---------- */
await p.goto(BASE + 'research.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
const rs = await p.evaluate(() => ({ sections: document.querySelectorAll('article > section').length, tables: document.querySelectorAll('table').length, h2: document.querySelectorAll('article h2').length, badScroll: [...document.querySelectorAll('.table-scroll')].filter(t => t.scrollWidth > t.clientWidth + 1).every(t => t.tabIndex === 0) }));
ok('研究档案：10 节、14 张表、宽表可键盘滚动', rs.sections === 10 && rs.tables === 14 && rs.h2 === 10 && rs.badScroll, rs);
ok('研究档案：#github 锚点存在', await p.locator('#github').count() === 1, {});
await axe('research');

/* ---------- demos ---------- */
await p.goto(BASE + 'demos.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
ok('线框页：4 个容器、6 个模式', await p.locator('.demo').count() === 4 && await p.locator('.demo-num').count() === 4, {});
ok('线框页：初始筛选 8 条、本页 5 行', await p.locator('#count').textContent() === '共 8 条' && await p.locator('#tb tr').count() === 5, {});
await p.check('#pageAll');
ok('线框页：全选本页后可扩到全部筛选结果', (await p.locator('#selBanner').innerText()).includes('选择全部 8 条筛选结果'), {});
await axe('demos');
await p.click('#openDlg'); await p.waitForTimeout(150);
const modal = await p.evaluate(() => ({ open: !!document.querySelector('.modal'), focus: document.activeElement.id, inert: document.querySelector('main').hasAttribute('inert') }));
ok('线框页：确认弹窗打开、焦点进入、背景 inert', modal.open && modal.focus === 'dlgT' && modal.inert, modal);
await axe('demos-modal');
await p.keyboard.press('Escape'); await p.waitForTimeout(100);
ok('线框页：Esc 关闭弹窗并还焦点', await p.evaluate(() => !document.querySelector('.modal') && document.activeElement.id === 'openDlg'), {});

ok('桌面端无页面错误、无 4xx/5xx 资源', errs.length === 0 && bad.length === 0, { errs, bad });

/* ---------- mobile ---------- */
const mctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const m = await mctx.newPage();
const merrs = []; m.on('pageerror', e => merrs.push(String(e)));
await m.goto(BASE + 'index.html', { waitUntil: 'networkidle' }); await m.waitForTimeout(1200);
const mo = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, cards: document.querySelectorAll('.pcard').length, kbd: getComputedStyle(document.querySelector('.search-box kbd')).display }));
ok('移动端 390：无横向溢出、20 张卡、隐藏 ⌘K 提示', mo.sw <= 390 && mo.iw === 390 && mo.cards === 20 && mo.kbd === 'none', mo);
await m.evaluate(() => document.querySelector('#gallery').scrollIntoView({ behavior: 'instant', block: 'start' }));
await m.waitForTimeout(150);
await m.locator('#p-chat-stream .pcard-visual-hit').click(); await m.waitForTimeout(500);
const mdet = await m.evaluate(() => { const panel = document.querySelector('.sheet-panel').getBoundingClientRect(); return { w: panel.width, h: panel.height, iw: innerWidth, ih: innerHeight, title: document.getElementById('sheetTitle')?.textContent }; });
ok('移动端详情：全屏抽屉贴合视口', mdet.title === '流式回答与停止生成' && Math.round(mdet.w) === mdet.iw && Math.round(mdet.h) <= mdet.ih + 1, mdet);
await m.keyboard.press('Escape'); await m.waitForTimeout(450);
await m.evaluate(() => document.querySelector('#repos').scrollIntoView({ behavior: 'instant', block: 'start' })); await m.waitForTimeout(250);
const mrepo = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, cards: document.querySelectorAll('.repo-card').length }));
ok('移动端 GitHub 榜：无横向溢出、3 张领奖台卡', mrepo.sw <= 390 && mrepo.cards === 3, mrepo);
await m.goto(BASE + 'research.html', { waitUntil: 'networkidle' }); await m.waitForTimeout(200);
const mrs = await m.evaluate(() => document.documentElement.scrollWidth);
ok('移动端研究档案：无横向溢出', mrs <= 390, { mrs });
await m.goto(BASE + 'demos.html', { waitUntil: 'networkidle' }); await m.waitForTimeout(200);
const mdemo = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, demos: document.querySelectorAll('.demo').length }));
ok('移动端线框页：无横向溢出、4 个容器', mdemo.sw <= 390 && mdemo.demos === 4, mdemo);
ok('移动端无页面错误', merrs.length === 0, merrs);
await mctx.close();

/* ---------- reduced motion ---------- */
const rctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const rp = await rctx.newPage();
await rp.goto(BASE + 'index.html', { waitUntil: 'networkidle' }); await rp.waitForTimeout(200);
const rm = await rp.evaluate(() => ({
  scroll: getComputedStyle(document.documentElement).scrollBehavior,
  cardAnim: getComputedStyle(document.querySelector('.pcard')).animationDuration,
  panelTrans: getComputedStyle(document.createElement('div')).transitionDuration
}));
await rp.locator('#p-chat-stream .pcard-visual-hit').click(); await rp.waitForTimeout(80);
const rpOpen = await rp.evaluate(() => ({ open: !document.getElementById('sheetRoot').hidden, trans: getComputedStyle(document.querySelector('.sheet-panel')).transitionDuration }));
ok('prefers-reduced-motion：取消平滑滚动与过渡', rm.scroll === 'auto' && parseFloat(rm.cardAnim) < 0.01 && rpOpen.open && parseFloat(rpOpen.trans) < 0.01, { rm, rpOpen });
await rctx.close();

R.pageErrors = errs;
R.summary = { total: R.checks.length, passed: R.checks.filter(c => c.pass).length, axe: Object.fromEntries(Object.entries(R.axe).map(([k, v]) => [k, v.length])) };
fs.writeFileSync(new URL('./shot13_out.json', import.meta.url), JSON.stringify(R, null, 1));
console.log(JSON.stringify(R.summary));
for (const [k, v] of Object.entries(R.axe)) for (const x of v) console.log('AXE', k, x.id, x.impact, x.nodes, x.target.join(' | '));
await b.close();
if (R.summary.passed !== R.summary.total) process.exitCode = 1;
