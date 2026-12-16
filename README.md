# 方向 13｜AI 产品与 B 端后台标准交互模式拆解库

在线：https://wulinjun007.github.io/sidebiz-13-ai-b2b-pattern-library/

- index.html：十件事全文 + 模式检索与对照台（20 张卡、9 个场景、翻面、对照、缺口清单下载）
- demos.html / demos.js：6 个可运行线框（APG 键盘规范 + axe 检查）
- report.md：完整报告
- samples/：GitHub 核验数据（verified-repos.json、ranked-repos.json、full-shas.json）、卡片数据 patterns.json、引用核验 ref-check.json
- trials/：t1（APG + axe）、t2（Vercel AI SDK 状态）、t3（Ant Design X）、t4（TanStack Table）、t5（GOV.UK 模式结构）、shot13（整站检查）
- iterations/：5 轮去 AI 味记录
- 生成：python3 _gen_site.py（读 _content.py、_sections.py、_patterns.py）

本地复现：
```
cd trials && npm i && cd ..
python3 -m http.server 8913 --bind 127.0.0.1 &
node trials/t1_a11y_demos.mjs && node trials/t2_ai_sdk_states.mjs && node trials/t4_tanstack_table.mjs
node trials/shot13.mjs
```

说明：线框全部自绘，示例数据虚构，不含任何产品截图；规范仅链接引用。价格与成功 / 止损线均为建议值。仅用 GitHub Pages（gh-pages 分支），不使用 Actions。
