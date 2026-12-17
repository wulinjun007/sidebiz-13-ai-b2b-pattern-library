# 方向 13｜AI 产品与 B 端交互模式库

在线：https://wulinjun007.github.io/sidebiz-13-ai-b2b-pattern-library/

20 张模式卡、9 个场景、每张必填 4 个异常状态。深色画廊 + Bento 预览，每张卡配一张自绘界面缩略图；支持检索、详情抽屉、两张并排对照和可下载的缺口清单。另有 GitHub 20 个项目评分榜、19 条全球公开规范参考、6 个可运行线框与完整研究档案。

## 页面

| 文件 | 内容 |
|---|---|
| `index.html` | 首页画廊：Hero Bento、四个异常状态、20 张模式卡（检索 / 场景筛选 / 详情抽屉 / 对照 / 缺口语义标记）、GitHub 20 项目评分榜、全球规范参考、可运行线框入口 |
| `styles.css` | 全站样式：深色画廊、自绘 UI 缩略图（container query 缩放）、抽屉、响应式、减少动态效果 |
| `app.js` | 首页交互（无依赖）：筛选、详情导航、对照、缺口清单、Markdown / CSV 下载、键盘与焦点管理 |
| `thumbs.js` | 20 张模式卡的纯 HTML/CSS 自绘缩略图，无产品截图 |
| `patterns-data.js` | 20 张模式卡数据（`window.PAT`） |
| `projects-data.js` | GitHub 20 个项目评估数据（`window.PROJECTS`，由 `report.md` 结构化） |
| `demos.html` / `demos.js` | 6 个可运行线框：流式停止、行内引用、执行前确认、批量选择、筛选条件、无结果空状态 |
| `research.html` | 完整研究档案（10 节，由 `report.md` 生成） |
| `report.md` | 研究工作底稿原文 |
| `samples/` | GitHub 核验数据、卡片 JSON、引用核验结果 |
| `diagrams/` | 早期研究结构图（报告正文中引用） |
| `trials/` | t1–t5 实测脚本与结果、`shot13.mjs` 整站自动检查 |
| `iterations/` | 早期 5 轮去 AI 味记录 |

## 设计与交互

- **参考方向**：Apple Keynote / [appleslides.com](https://appleslides.com/) 的深色画廊、Bento 拼贴和 slide 缩略图节奏；GitHub Primer 的边框、层级和焦点处理。状态色取自 Apple 系统色（蓝 / 绿 / 橙 / 红 / 黄 / 紫 / 青 / 靛 / 灰）。
- **图像化但不堆图**：用 20 张针对具体模式手绘的 UI 缩略图替代泛化配图；卡面只留场景、编号、标题、问题与操作，所有长文本放进详情抽屉，保证一眼可辨。
- **信息层级**：首屏只讲三件事：是什么、四个异常状态、20 张卡；往下依次是 GitHub 项目与全球规范，最后收束到可运行线框、研究档案和仓库。
- **动效克制**：统一 `cubic-bezier(.32,.72,0,1)`，过渡 180–320ms（抽屉 400ms），只改变 `transform` 与 `opacity`；卡片入场 580ms 内错峰 24ms，无跑马灯、无视差、无滚动劫持、无自动播放。`prefers-reduced-motion: reduce` 下全部停用。
- **无障碍**：语义化按钮与链接、跳过导航链接、抽屉 `role="dialog"` + `aria-modal` + `inert` 背景 + Tab 循环 + Esc 关闭并把焦点还给触发按钮；缩略图作为 `role="img"` 描述，交互热区是独立按钮；axe-core（WCAG 2.0/2.1/2.2 A/AA + best-practice）在首页、详情、对照、缺口抽屉、档案页与线框页均为 0 违规。
- **本地存储**：标注存在 `pat13-marks-v2`（兼容读取旧的 `pat13-marks`），产品名存在 `pat13-product-v2`；不上传。

## 快捷键

- `⌘K` / `Ctrl+K` 或 `/`：跳到模式库并聚焦搜索（`Esc` 清空）。
- 抽屉内 `Esc` 关闭；`Tab` / `Shift+Tab` 在抽屉内循环。
- 详情内「上一张 / 下一张」循环浏览 20 张卡。

## 数据口径

- 模式卡：20 张，9 个场景，MVP 10 张；每张 4 个异常状态（前台统一显示为：超时 / 拒答 / 可能不准确 / 转人工）、反例、可访问性要点、座舱迁移、检查项与依据链接。
- GitHub 项目：检索于 2026-12-17 06:03 前（上海时间），每个项目取默认分支最新 commit；评分 = 业务适配 40 + 协同 30 + 追踪恢复 20 + 维护许可 10，Stars 只在同分时排序；实测 6 个，其余 14 个为源码或文档可见。
- 全球参考：19 条公开规范链接在 2026-12-17 核验，19/19 返回 200；来源包括 W3C APG、WCAG 2.2、GOV.UK、Carbon for AI、Microsoft HAX、Google PAIR、NN/g 与组件文档。
- 可运行线框：键盘与行为检查 17/17，axe 扫描 0 违规；含反向对照。

## 本地预览与检查

```bash
python3 -m http.server 8913 --bind 127.0.0.1
# 另开终端
cd trials && npm i && cd ..
node trials/shot13.mjs          # 首页 / 档案 / 线框 / 移动端 / axe / 下载全量检查
node trials/t1_a11y_demos.mjs   # 线框 APG 键盘 + axe
node trials/t2_ai_sdk_states.mjs
node trials/t4_tanstack_table.mjs
```

`shot13.mjs` 默认使用系统 Chrome，可用 `CHROME_PATH` 指定；先启动本地 `http://127.0.0.1:8913/`，或用 `URLX` 指定地址。结果写入 `trials/shot13_out.json`。

更新研究档案：

```bash
python3 _gen_research.py   # 读取 report.md，生成 research.html
```

## 部署

仅用 GitHub Pages 的 `gh-pages` 分支，不使用 GitHub Actions：

```bash
git push origin gh-pages
```

`.nojekyll` 保留，确保下划线开头的文件可直接访问。首页、线框页、档案页全部是静态文件，无构建步骤、无第三方运行时依赖。

## 说明

线框与模式卡缩略图全部自绘，示例数据与员工姓名均为虚构，不含任何产品截图与公司内部信息；公开规范只给链接和短评，版权归原作者。价格、成功线与止损线是建议值或假设，不代表已验证的市场数据。
