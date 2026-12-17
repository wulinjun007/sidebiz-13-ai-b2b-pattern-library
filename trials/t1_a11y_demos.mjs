// t1：自制 6 个可运行线框的 APG 键盘行为 + axe-core 扫描（含反向对照）
import { chromium } from 'playwright-core';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const URL0 = process.env.URLX || 'http://127.0.0.1:8913/demos.html';
const out = { url: URL0, axe_version: require('axe-core/package.json').version, checks: [], axe: {} };
const ok = (name, pass, detail) => { out.checks.push({ name, pass: !!pass, detail }); };
const CHROME = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(URL0, { waitUntil: 'networkidle' });
async function axe(label) { await p.addScriptTag({ content: axeSrc }); const r = await p.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }); return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, target: v.nodes.slice(0, 3).map(n => n.target.join(' ')) })); }); out.axe[label] = r; return r; }
await axe('initial');
// 1 流式 + 停止
await p.click('#sendBtn'); await p.waitForTimeout(700); await p.click('#sendBtn');
const partial = (await p.textContent('#answer')).length; const st1 = await p.textContent('#streamStatus');
ok('流式：停止后保留已生成内容', partial > 0 && partial < 48 && st1.includes('已停止'), { partial, status: st1 });
ok('流式：状态行在 aria-live 区域内', await p.getAttribute('#streamStatus', 'aria-live') === 'polite', {});
await p.click('#contBtn'); await p.waitForTimeout(2600);
ok('流式：继续生成接着写完', (await p.textContent('#streamStatus')) === '回答完成', { len: (await p.textContent('#answer')).length });
await p.check('#slowCk'); await p.click('#sendBtn'); await p.waitForTimeout(1800);
const st2 = await p.textContent('#streamStatus');
ok('流式：首字超时显示超时而非“已停止”', st2.includes('超时') && !st2.includes('已停止'), { status: st2 });
await p.uncheck('#slowCk');
// 2 引用
await p.click('#c1');
ok('引用：展开后 aria-expanded=true 且面板可见', (await p.getAttribute('#c1', 'aria-expanded')) === 'true' && await p.isVisible('#src1'), {});
await p.keyboard.press('Enter');
ok('引用：键盘 Enter 可收起', (await p.getAttribute('#c1', 'aria-expanded')) === 'false', {});
// 3 对话框（APG Dialog Modal）
await p.focus('#openDlg'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
const a0 = await p.evaluate(() => document.activeElement.id);
ok('对话框：打开后焦点进入对话框', a0 === 'dlgT', { active: a0 });
await axe('dialog-open');
const seq = []; for (let i = 0; i < 5; i++) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(() => document.activeElement.id)); }
ok('对话框：Tab 在框内循环', seq.every(x => x === 'dlgOk' || x === 'dlgNo'), { seq });
await p.keyboard.press('Shift+Tab'); const sb = await p.evaluate(() => document.activeElement.id);
ok('对话框：Shift+Tab 也不出框', sb === 'dlgOk' || sb === 'dlgNo', { active: sb });
await p.keyboard.press('Escape'); await p.waitForTimeout(100);
const a1 = await p.evaluate(() => ({ id: document.activeElement.id, open: !!document.querySelector('[role=dialog]'), status: document.getElementById('approveStatus').textContent }));
ok('对话框：Esc 关闭并且焦点回到触发按钮', !a1.open && a1.id === 'openDlg' && a1.status.includes('取消'), a1);
// 4 批量
await p.check('#pageAll');
const bn = await p.textContent('#selBanner');
ok('批量：本页全选后出现“选择全部 N 条筛选结果”', /选择全部 \d+ 条筛选结果/.test(bn), { banner: bn });
await p.click('#selAllFiltered');
const bn2 = await p.textContent('#selBanner'); const btn = await p.textContent('#batchOk');
ok('批量：范围扩大后横幅和按钮都写明条数', /已选全部 (\d+) 条/.test(bn2) && /批量通过 \d+ 条/.test(btn), { banner: bn2, button: btn });
await p.locator('#tb input').first().uncheck();
ok('批量：部分选中时表头复选框为 mixed', (await p.getAttribute('#pageAll', 'aria-checked')) === 'mixed' && await p.evaluate(() => document.getElementById('pageAll').indeterminate), {});
await axe('batch-selected');
// 5/6 筛选与空结果
await p.click('#addFilter'); await p.waitForTimeout(100);
const emp = await p.evaluate(() => ({ hidden: document.getElementById('empty').hidden, text: document.getElementById('empty').textContent, count: document.getElementById('count').textContent, chips: document.querySelectorAll('#chips .chip').length }));
ok('筛选：新增条件后条件标签和条数同步', emp.chips === 2, emp);
if (!emp.hidden) { ok('空结果：说明是哪个条件导致，并给出去掉后的条数', /去掉「.+」有 \d+ 条/.test(emp.text), emp); await axe('empty'); await p.click('#empty button'); ok('空结果：一键去掉条件后恢复', await p.evaluate(() => document.getElementById('empty').hidden), {}); }
else ok('空结果：本数据下新增条件仍有结果（未触发空状态）', true, emp);
await p.keyboard.press('Tab');
// 反向对照：故意插入一个没有名称的按钮
await p.evaluate(() => { const x = document.createElement('button'); x.id = 'neg'; document.querySelector('main').appendChild(x); });
const neg = await axe('negative-control');
ok('反向对照：无名称按钮被 axe 检出（button-name）', neg.some(v => v.id === 'button-name'), { ids: neg.map(v => v.id) });
out.pageErrors = errs;
out.summary = { checks: out.checks.length, passed: out.checks.filter(c => c.pass).length, axe_violations: Object.fromEntries(Object.entries(out.axe).map(([k, v]) => [k, v.length])) };
fs.writeFileSync(new URL('./t1_out.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary), errs.length ? errs : '');
for (const c of out.checks) if (!c.pass) console.log('FAIL', c.name, JSON.stringify(c.detail));
for (const [k, v] of Object.entries(out.axe)) for (const x of v) console.log('AXE', k, x.id, x.impact, x.nodes, x.target.join(' | '));
await b.close();
