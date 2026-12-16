// t2：Vercel AI SDK（ai 包）用官方 MockLanguageModelV3 + simulateReadableStream 模拟流式输出，
// 测 5 种生成状态：正常 / 用户停止 / 首字超时 / 中途出错 / 内容过滤拒答。读回首字时间、保留的部分文本、回调与结束原因。不调用任何真实模型。
import { streamText } from 'ai';
import { MockLanguageModelV3, simulateReadableStream } from 'ai/test';
import { readFileSync, writeFileSync } from 'node:fs';
const ver = JSON.parse(readFileSync('node_modules/ai/package.json', 'utf8')).version;
const words = '先确认审批人和金额上限，再提交。超过五万元需要二级审批，系统会在两个工作日内通知你结果。'.split('');
const usage = { inputTokens: { total: 20, noCache: 20, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: words.length, text: words.length, reasoning: 0 } };
function model({ initial = 300, gap = 25, errorAfter = null, finish = 'stop', text = words } = {}) {
  const chunks = [{ type: 'stream-start', warnings: [] }, { type: 'text-start', id: 't' }];
  text.forEach((w, i) => { if (errorAfter !== null && i === errorAfter) chunks.push({ type: 'error', error: new Error('upstream 529 overloaded') }); chunks.push({ type: 'text-delta', id: 't', delta: w }); });
  chunks.push({ type: 'text-end', id: 't' }, { type: 'finish', finishReason: { unified: finish, raw: finish }, usage });
  return new MockLanguageModelV3({ doStream: async () => ({ stream: simulateReadableStream({ chunks: errorAfter !== null ? chunks.slice(0, chunks.findIndex(c => c.type === 'error') + 1) : chunks, initialDelayInMs: initial, chunkDelayInMs: gap }) }) });
}
async function run(name, opts, signal) {
  const t0 = performance.now(); let first = null, text = '', events = [], err = null, finishReason = null;
  try {
    const r = streamText({ model: model(opts), prompt: '报销怎么审批？', abortSignal: signal,
      onError: ({ error }) => events.push('onError:' + (error && error.message)), onAbort: () => events.push('onAbort'), onFinish: (e) => { events.push('onFinish'); finishReason = e.finishReason; } });
    for await (const d of r.textStream) { if (first === null) first = Math.round(performance.now() - t0); text += d; }
    try { finishReason = finishReason || await r.finishReason; } catch (e) { events.push('finishReason 读取失败'); }
  } catch (e) { err = (e && (e.name + ': ' + e.message)).slice(0, 120); }
  return { name, firstTokenMs: first, totalMs: Math.round(performance.now() - t0), chars: text.length, of: words.length, partial: text.slice(0, 18), finishReason, events, error: err };
}
const out = { ai: ver, cases: [] };
out.cases.push(await run('正常', {}));
{ const ac = new AbortController(); setTimeout(() => ac.abort(), 700); out.cases.push(await run('用户点停止（700 ms）', {}, ac.signal)); }
out.cases.push(await run('首字超时（上限 200 ms，模型 600 ms 才出字）', { initial: 600 }, AbortSignal.timeout(200)));
out.cases.push(await run('中途出错（第 12 个字后）', { errorAfter: 12 }));
out.cases.push(await run('内容过滤拒答', { finish: 'content-filter', text: '这个问题我不能回答。'.split('') }));
writeFileSync('t2_out.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
