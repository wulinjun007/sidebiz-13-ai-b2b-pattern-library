import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bubble, Sender, ThoughtChain, Sources, Think, Prompts } from '@ant-design/x';
function App() {
  const [loading, setLoading] = useState(true); const [cancelled, setCancelled] = useState(0);
  return (<main style={{ maxWidth: 720, margin: '20px auto', fontFamily: 'sans-serif' }}>
    <h1>ant-design/x 状态样例</h1>
    <section id="bubbles">
      <Bubble id="b-loading" content="" loading placement="start" />
      <Bubble id="b-typing" content="超过五万元需要二级审批。" typing={{ effect: 'typing', step: 2, interval: 40 }} placement="start" />
      <Bubble id="b-error" content="生成失败，请重试" status="error" placement="start" />
      <Bubble id="b-abort" content="先确认审批人和金额上限，再提" status="abort" placement="start" />
    </section>
    <section id="think"><Think title="思考中" loading defaultExpanded>正在检索报销制度…</Think></section>
    <section id="chain"><ThoughtChain items={[{ key: 'a', title: '检索制度文件', status: 'success' }, { key: 'b', title: '核对金额上限', status: 'loading' }, { key: 'c', title: '调用审批接口', status: 'error', description: '超时' }]} /></section>
    <section id="sources"><Sources title="引用来源" defaultExpanded items={[{ key: 1, title: '报销管理办法（2026 版）', url: 'https://example.com/a' }, { key: 2, title: '审批权限表', url: 'https://example.com/b' }]} /></section>
    <section id="prompts"><Prompts title="你可以问" items={[{ key: 'p1', description: '差旅报销上限是多少？' }, { key: 'p2', description: '审批多久出结果？' }]} /></section>
    <section id="sender"><Sender loading={loading} onCancel={() => { setCancelled(c => c + 1); setLoading(false); }} placeholder="输入问题" />
      <output id="cancelled">{cancelled}</output></section>
  </main>);
}
createRoot(document.getElementById('root')).render(<App />);
