# -*- coding: utf-8 -*-
import json, html, base64, sys, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from _content import REPOS, EXCLUDED
from _sections import S, RISKS, MODELS, EXTRA
import _patterns as PT
E = html.escape
BT = chr(96)
C = dict(paper="#fbf6ea", paper2="#efe4cc", ink="#1f1d1a", teal="#127a73", teal2="#0b5953", red="#b3403a", muted="#4f4a42", rule="#bfae8a", ok="#1d6b3a", tealL="#d6ece9")
MONO = "Courier Prime,IBM Plex Mono,Courier New,ui-monospace,monospace"

repos = []
for r in REPOS:
    name, sha, date, stars, lic, fit, collab, track, maint, status, mech, borrow, where, ev, cmd, ctrl = r
    repos.append(dict(name=name, sha=sha, date=date, stars=stars, lic=lic, fit=fit, collab=collab, track=track, maint=maint,
                      score=fit+collab+track+maint, status=status, mech=mech, borrow=borrow, where=where, ev=ev, cmd=cmd, ctrl=ctrl))
repos.sort(key=lambda x: (-x["score"], -x["stars"]))
for i, r in enumerate(repos, 1): r["rank"] = i
(ROOT/"samples"/"ranked-repos.json").write_text(json.dumps(repos, ensure_ascii=False, indent=1), encoding="utf-8")

def wrap(t, n):
    toks = re.findall(r'[A-Za-z0-9_.\-/+:()=]+ ?|.', t)
    out, cur, w = [], "", 0.0
    for tk in toks:
        tw = sum(0.56 if ord(c) < 128 else 1 for c in tk)
        if w + tw > n and cur:
            out.append(cur.rstrip()); cur, w = "", 0.0
        cur += tk; w += tw
    if cur: out.append(cur.rstrip())
    return out

def repo_svg(r):
    lanes = [x.split("：", 1)[-1] for x in r["where"].split(" / ")]
    heads = ["输入", "生成", "结果", "异常"]
    st_col = C["ok"] if r["status"] == "实测通过" else (C["red"] if r["status"] == "实测受限" else C["muted"])
    g = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 300" role="img" aria-label="{E(r["name"])} 结构图" font-family="PingFang SC,Noto Sans SC,Microsoft YaHei,sans-serif">',
         f'<rect width="720" height="300" fill="{C["paper"]}"/>',
         f'<rect x="0" y="0" width="720" height="44" fill="{C["ink"]}"/>',
         f'<rect x="560" y="0" width="160" height="44" fill="{C["teal"]}"/>',
         f'<text x="18" y="28" fill="{C["paper"]}" font-size="15" font-weight="600" font-family="{MONO}">#{r["rank"]:02d}  {E(r["name"])}</text>',
         f'<text x="702" y="28" fill="#ffffff" font-size="12" text-anchor="end" font-family="{MONO}">{r["sha"]} · {r["date"]}</text>']
    for k in range(4):
        x = 18 + k * 176
        g.append(f'<rect x="{x}" y="62" width="156" height="104" fill="#fffdf7" stroke="{C["rule"]}"/>')
        g.append(f'<rect x="{x+8}" y="56" width="44" height="12" fill="{C["teal"]}"/>')
        g.append(f'<text x="{x+30}" y="66" fill="#ffffff" font-size="10" text-anchor="middle" font-weight="700">{heads[k]}</text>')
        for j, ln in enumerate(wrap(lanes[k] if k < len(lanes) else "—", 11)[:4]):
            g.append(f'<text x="{x+10}" y="{92+j*17}" fill="{C["ink"]}" font-size="12">{E(ln)}</text>')
        if k < 3:
            g.append(f'<path d="M{x+158} 114 l14 0 m-5 -5 l5 5 l-5 5" stroke="{C["ink"]}" fill="none" stroke-width="1.4"/>')
    cx = 18
    for c in r["ctrl"]:
        w = 14 + len(c) * 7.4
        g.append(f'<rect x="{cx}" y="182" width="{w:.0f}" height="22" fill="none" stroke="{C["teal2"]}"/>')
        g.append(f'<text x="{cx+7}" y="197" fill="{C["teal2"]}" font-size="12" font-family="{MONO}">{E(c)}</text>')
        cx += w + 8
    bx = 18
    for lab, v, mx in [("适配", r["fit"], 40), ("协同", r["collab"], 30), ("追踪", r["track"], 20), ("维护", r["maint"], 10)]:
        g.append(f'<text x="{bx}" y="232" fill="{C["muted"]}" font-size="11">{lab} {v}/{mx}</text>')
        g.append(f'<rect x="{bx}" y="240" width="120" height="8" fill="{C["paper2"]}"/><rect x="{bx}" y="240" width="{120*v/mx:.0f}" height="8" fill="{C["teal"]}"/>')
        bx += 140
    g.append(f'<text x="590" y="250" fill="{C["ink"]}" font-size="26" font-weight="700" font-family="{MONO}">{r["score"]}</text>')
    g.append(f'<rect x="560" y="262" width="142" height="26" fill="none" stroke="{st_col}" stroke-width="2" transform="rotate(-3 631 275)"/>')
    g.append(f'<text x="631" y="280" fill="{st_col}" font-size="13" font-weight="700" text-anchor="middle" transform="rotate(-3 631 275)">{E(r["status"])}</text>')
    g.append(f'<text x="18" y="282" fill="{C["muted"]}" font-size="11">★{r["stars"]} · {E(r["lic"])}</text>')
    g.append('</svg>')
    return "\n".join(g)
for r in repos:
    (ROOT/"diagrams"/f"repo-{r['rank']:02d}.svg").write_text(repo_svg(r), encoding="utf-8")

NODES = {"in":(20,150,"场景清单|9 个场景"),"gen":(170,150,"remote LLM|补遗漏状态"),"human":(320,150,"人写反例|画线框"),
         "chk":(500,150,"自动检查|axe·键盘·链接"),"gate":(660,150,"interrupt|人工评审"),"out":(820,150,"发布卡片|数据 + 清单"),
         "local":(170,40,"fallback|本地状态模板"),"regen":(500,270,"只重写|被退回的卡")}
EDGES = [("in","gen","n r"),("gen","human","n r"),("human","chk","n t r"),("chk","gate","n t r"),("gate","out","n t r"),
         ("in","local","t"),("local","human","t"),("gate","regen","r"),("regen","chk","r")]
def branch_svg():
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 340" role="img" aria-label="正常执行 / 模型超时 / 人工退回 三分支总图" class="branch-svg" font-family="PingFang SC,Noto Sans SC,sans-serif">',
         f'<rect width="960" height="340" fill="{C["paper"]}"/>']
    for a, b, cls in EDGES:
        x1, y1, _ = NODES[a]; x2, y2, _ = NODES[b]
        if y1 == y2: X1, Y1, X2, Y2 = x1+120, y1+20, x2, y2+20
        elif y2 < y1: X1, Y1, X2, Y2 = x1+60, y1, x2+60 if x2 == x1 else x2, y2+40 if x2 == x1 else y2+20
        else:
            if x2 > x1 or x2 == x1: X1, Y1, X2, Y2 = x1+60, y1+40, x2+60, y2
            else: X1, Y1, X2, Y2 = x1, y1+20, x2+120, y2+20
        if a == "local": X1, Y1, X2, Y2 = x1+120, y1+20, x2+60, y2
        if a == "regen": X1, Y1, X2, Y2 = x1+60, y1, x2+60, y2+40
        if a == "gate" and b == "regen": X1, Y1, X2, Y2 = x1+60, y1+40, x2+120, y2+20
        o.append(f'<line class="e {cls}" data-a="{a}" data-b="{b}" x1="{X1}" y1="{Y1}" x2="{X2}" y2="{Y2}" stroke="{C["rule"]}" stroke-width="2"/>')
    for k, (x, y, t) in NODES.items():
        o.append(f'<g class="nd" data-n="{k}"><rect x="{x}" y="{y}" width="120" height="40" fill="#fffdf7" stroke="{C["rule"]}" stroke-width="1.6"/>')
        for j, ln in enumerate(t.split("|")[:2]):
            o.append(f'<text x="{x+60}" y="{y+17+j*15}" text-anchor="middle" font-size="12" fill="{C["ink"]}">{E(ln)}</text>')
        o.append('</g>')
    o.append(f'<text x="20" y="325" font-size="12" fill="{C["muted"]}">青绿＝正常 · 红＝模型超时 · 虚线＝人工退回 ｜ 自动检查为本机实测（t1）；模型只用来补遗漏状态，卡片结论由人定</text></svg>')
    return "\n".join(o)
(ROOT/"diagrams"/"branch-flows.svg").write_text(branch_svg(), encoding="utf-8")

def score_chart():
    h = 26 * len(repos) + 30
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 {h}" role="img" aria-label="20 个项目加权得分" font-family="PingFang SC,Noto Sans SC,sans-serif">']
    cols = [C["teal2"], C["teal"], "#7fb8b1", "#c9b995"]
    for i, r in enumerate(repos):
        y = 10 + i * 26
        o.append(f'<text x="250" y="{y+14}" text-anchor="end" font-size="12" fill="{C["ink"]}" font-family="{MONO}">{r["rank"]:02d} {E(r["name"])}</text>')
        x = 260
        for v, col in zip([r["fit"], r["collab"], r["track"], r["maint"]], cols):
            w = v * 5.6
            o.append(f'<rect x="{x:.1f}" y="{y+2}" width="{w:.1f}" height="16" fill="{col}"/>'); x += w
        o.append(f'<text x="{x+8:.1f}" y="{y+15}" font-size="12" fill="{C["ink"]}" font-weight="700">{r["score"]}</text>')
        sc = C["red"] if r["status"]=="实测受限" else (C["ok"] if r["status"]=="实测通过" else C["muted"])
        o.append(f'<text x="890" y="{y+15}" text-anchor="end" font-size="11" fill="{sc}">{E(r["status"])}</text>')
    y = 10 + len(repos) * 26
    for j, (lab, col) in enumerate(zip(["业务适配", "本地远程协同", "运行追踪恢复", "维护许可"], cols)):
        o.append(f'<rect x="{260+j*120}" y="{y+4}" width="10" height="10" fill="{col}"/><text x="{274+j*120}" y="{y+13}" font-size="11" fill="{C["muted"]}">{lab}</text>')
    o.append('</svg>')
    return "\n".join(o)

def render_blocks(blocks, md=False):
    out = []
    for b in blocks:
        t = b[0]
        if t == "h3": out.append(f"### {b[1]}" if md else f"<h3>{E(b[1])}</h3>")
        elif t == "p": out.append(b[1] if md else f"<p>{E(b[1])}</p>")
        elif t == "note": out.append(f"> {b[1]}" if md else f'<p class="note">{E(b[1])}</p>')
        elif t in ("ul", "ol"):
            if md: out.append("\n".join((f"{i+1}. " if t == "ol" else "- ") + x for i, x in enumerate(b[1])))
            else: out.append(f"<{t}>" + "".join(f"<li>{E(x)}</li>" for x in b[1]) + f"</{t}>")
        elif t == "table":
            hd, rows = b[1], b[2]
            if md:
                out.append("| " + " | ".join(hd) + " |\n|" + "---|" * len(hd) + "\n" + "\n".join("| " + " | ".join(str(c).replace("|", "/") for c in r) + " |" for r in rows))
            else:
                out.append('<div class="tw"><table class="ledger"><thead><tr><th class="n">#</th>' + "".join(f"<th>{E(h)}</th>" for h in hd) + "</tr></thead><tbody>" +
                           "".join(f'<tr><td class="n">{i+1:02d}</td>' + "".join(f"<td>{E(str(c))}</td>" for c in r) + "</tr>" for i, r in enumerate(rows)) + "</tbody></table></div>")
        md and out.append("")
    return "\n".join(out)

for key, fn in [("hero", "hero-cabinet-sm.jpg"), ("desk", "review-desk-sm.jpg"), ("hmi", "cockpit-card-sm.jpg")]:
    b = base64.b64encode((ROOT/"assets"/fn).read_bytes()).decode()
    (ROOT/f"assets-data-{key}.js").write_text("window.IMG=window.IMG||{};window.IMG['" + key + "']='data:image/jpeg;base64," + b + "';", encoding="utf-8")

FULL = json.loads((ROOT/"samples"/"full-shas.json").read_text(encoding="utf-8"))
TR = {k: json.loads((ROOT/"trials"/f"{k}_out.json").read_text(encoding="utf-8")) for k in ["t1","t2","t3","t4","t5"]}
T1, T2, T3, T4, T5 = (TR[k] for k in ["t1","t2","t3","t4","t5"])
REFCHK = json.loads((ROOT/"samples"/"ref-check.json").read_text(encoding="utf-8"))
CARDS = PT.P
NCARD = len(CARDS)
NREF = len(PT.REF)
(ROOT/"patterns-data.js").write_text("window.PAT=" + json.dumps(dict(scenes=PT.SCENES, mvp=PT.MVP10, cards=CARDS), ensure_ascii=False, separators=(",", ":")) + ";", encoding="utf-8")
(ROOT/"samples"/"patterns.json").write_text(json.dumps(dict(scenes=PT.SCENES, mvp=PT.MVP10, cards=CARDS), ensure_ascii=False, indent=1), encoding="utf-8")
T1S = T1["summary"]
t2c = {c["name"][:4]: c for c in T2["cases"]}
t4big = T4["runs"][-1]
refok = sum(1 for v in REFCHK["res"].values() if str(v["s"]).startswith("200"))

UNIFIED = dict(
  task=f"输入：一个 AI 报销助手的需求（对话问制度、AI 代填工单、批量审批、按部门筛选）。处理：按 9 个场景列出要用的模式 → 每个模式填问题、标准解法、四个异常状态、反例、可访问性要点、HMI 迁移、检查项 → 关键模式做成可运行线框 → axe + 键盘脚本检查 → 引用链接核验。用 20 个项目各自的机制去完成其中一段，看它们能借给这条流程什么。",
  deliver=[f"{NCARD} 张模式卡（9 个场景，MVP 10 张）", "6 个可运行线框（demos.html）", "自家产品模式缺口清单（Markdown / CSV 下载）", "检查脚本 t1 与引用核验结果"],
  passc=["每张卡 6 栏 + 检查项全部填写，四个异常状态无空项", f"可运行线框 axe 0 违规，APG 键盘与行为检查 {T1S['passed']}/{T1S['checks']}", f"引用链接全部可访问（当前 {refok}/{NREF}）", "不含任何产品截图与公司内部信息"])

rounds_path = ROOT/"iterations"/"rounds.json"
ROUNDS = json.loads(rounds_path.read_text(encoding="utf-8")) if rounds_path.exists() else []

VERIFY = [
 ("h3","这个网站的价值"),
 ("ul",[ "把方向 13 从「整理一份交互模式合集」改写成「评审前 10 分钟能查出缺口的模式卡片库」，并给出 7 天验证方法和止损线。",
        f"提供一个可用的检索台：按 9 个场景或关键词找到 {NCARD} 张模式卡，翻面看解法、状态、反例、可访问性和 HMI 迁移，两张卡并排对照，勾选自家产品情况后下载缺口清单。",
        "6 个关键模式做成可运行线框，按 W3C APG 键盘规范实现并用 axe-core 检查，结果文件公开在 trials/。",
        "每张卡附座舱语音助手的迁移说明，可以直接改写成 HMI 作品集里的「AI 交互状态设计」案例。"]),
 ("h3","有效性怎么验证"),
 ("table",["要验证什么","指标","数据从哪里来","当前状态"],[
  ["卡片完整",f"{NCARD} 张卡 6 栏 + 检查项全部非空；每张 4 个异常状态","_patterns.py 构建时检查","已实测"],
  ["线框可访问",f"axe 扫描 {len([k for k in T1['axe'] if k!='negative-control'])} 种页面状态 0 违规；反向对照检出 button-name；键盘与行为 {T1S['passed']}/{T1S['checks']}","trials/t1_out.json","已实测"],
  ["引用可信",f"{NREF} 条公开规范链接 {refok}/{NREF} 返回 200（首次核验 1 条 404，已更换）","samples/ref-check.json","已实测"],
  ["状态判断有依据","停止与超时同走 onAbort；全选选中 8,230 条筛选结果；加载态无 aria-busy","t2 / t3 / t4","已实测"],
  ["买家觉得有用","样章收藏、「想要完整版」评论数","平台后台（本人查看）","未发布"],
  ["有人愿意付费","7 天购买意向 / 成交","平台后台（本人查看）","未上架"]]),
 ("h3","必要性怎么判断"),
 ("ul",["已知证据（需求原文，邻近外推，第三方榜单「累计已售」口径）：SOOdesign「品牌判断系统 / 品牌方案库」199 元，累计 6,108；设计读心术「36 个设计策略思维模型」199 元，累计 189。",
        "未知：没有交互模式库的直接成交样本；买家更愿意为卡片、Figma 组件还是检查清单付钱。",
        "成功线与止损线见 01 ④，都是建议值，不是已验证的市场数据。"]),
 ("h3","数据、版权与隐私"),
 ("ul",["所有线框都是自己用 SVG 画的，没有使用任何产品截图；示例数据（员工、金额、制度条款）全部虚构。",
        "规范只给链接和一句话要点，不搬运原文。链接的可访问性在 2026-12-17 上海时间核验。",
        "卡片里的「标准解法」标明依据；没有公开依据的写成经验做法，不称为行业标准。",
        "缺口清单在浏览器本地生成，勾选状态只存在本机 localStorage，不上传。",
        "ant-design/x 试跑的截图只留在本机，不放进仓库。"]),
 ("h3","证据口径"),
 ("ul",["GitHub 数据取自 2026-12-17 06:03 前（上海时间；samples/raw-info.json 写入于 06:02:58）的查询，Stars 会变化。",
        "试跑耗时为本机单次运行；无头 Chrome 的结果在不同机器上会有差异。",
        "定价、倍数和耗时估算都是建议值或推断，已在原处标注。"])
]

def H(s):
    return f'<header class="sh"><span class="no">{s["no"]}</span><div><h2>{E(s["title"])}</h2><p class="lead">{E(s["lead"])}</p></div></header>'
def stcls(s): return {"实测通过": "ok", "实测受限": "lim"}.get(s, "doc")
def drawer(inner): return f'<div class="drawer">{inner}</div>'

def page():
    sec = {s["id"]: s for s in S}
    gh = sec["github"]
    rows = "".join(f'<tr class="{"hot" if r["rank"]<=3 else ""}"><td class="n">{r["rank"]:02d}</td><td><a href="#r{r["rank"]:02d}">{E(r["name"])}</a><br><span class="small">★{r["stars"]} · {E(r["lic"])}</span></td><td class="mono">{r["sha"]}<br><span class="small">{r["date"]}</span></td><td class="mono"><b>{r["score"]}</b></td><td><span class="st st-{stcls(r["status"])}">{E(r["status"])}</span></td><td>{E(r["mech"])}</td></tr>' for r in repos)
    cards = "".join(f'<article class="card" id="r{r["rank"]:02d}"><object data="diagrams/repo-{r["rank"]:02d}.svg" type="image/svg+xml" aria-label="{E(r["name"])} 结构图"></object><dl><dt>仓库</dt><dd><a href="https://github.com/{r["name"]}">github.com/{E(r["name"])}</a> · <a href="https://github.com/{r["name"]}/commit/{FULL.get(r["name"], r["sha"])}">commit {r["sha"]}</a></dd><dt>核心机制</dt><dd>{E(r["mech"])}</dd><dt>能借给本库什么</dt><dd>{E(r["borrow"])}</dd><dt>证据</dt><dd>{E(r["ev"])}</dd><dt>试跑指令</dt><dd><code>{E(r["cmd"])}</code></dd></dl></article>' for r in repos)
    c0 = T2["cases"]
    gh_html = H(gh) + f'''
<div class="unified"><h3>统一样题</h3><p>{E(UNIFIED["task"])}</p>
<div class="two"><div><h4>交付物</h4><ul>{"".join(f"<li>{E(x)}</li>" for x in UNIFIED["deliver"])}</ul></div>
<div><h4>通过标准</h4><ol>{"".join(f"<li>{E(x)}</li>" for x in UNIFIED["passc"])}</ol></div></div>
<ul class="small"><li>查询方式：按 AI 界面组件、AI SDK、开源 AI 聊天应用、B 端组件库与后台框架、表格引擎、可访问性规范与检测、公共设计系统七类列候选，再用 repo: 精确核验 Stars、许可证和归档状态，并用 listCommits 取最新 commit。</li><li>候选 26 个，实纳 20 个。排除 6 个：<ul>{"".join(f"<li>{E(k)}：{E(v)}</li>" for k, v in EXCLUDED.items())}</ul></li><li>评分：业务适配 40 + 本地远程协同 30 + 运行追踪恢复 20 + 维护许可 10；Stars 只在同分时排序。「协同」在本方向指：组件或规范能不能同时用在本地线框和线上产品里；「追踪恢复」指：有没有明确的状态、错误和中止处理。</li></ul></div>
<h3>加权得分</h3><div class="chart">{score_chart()}</div>
<h3>排名总表</h3>
<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>项目</th><th>commit</th><th>得分</th><th>状态</th><th>核心机制</th></tr></thead><tbody>{rows}</tbody></table></div>
<h3>三分支总图：做一张模式卡</h3>
<div class="branch" id="branch"><div class="tabs" role="tablist" aria-label="分支">
<button class="on" data-b="n" role="tab" aria-selected="true">正常执行</button><button data-b="t" role="tab" aria-selected="false">模型超时</button><button data-b="r" role="tab" aria-selected="false">人工退回</button>
</div><div class="tabs"><button class="step" id="stepBtn" type="button">逐步播放 ▸</button></div>
<div class="svgwrap">{branch_svg()}</div>
<p id="branchNote" class="note" aria-live="polite"></p></div>
<h3>Top 3 试跑结果（另补测 2 个）</h3>
<div class="tw"><table class="ledger"><thead><tr><th class="n">#</th><th>项目</th><th>做了什么</th><th>结果</th></tr></thead><tbody>
<tr><td class="n">01</td><td>ant-design/x {E(T3["x"])}（antd {E(T3["antd"])}，React {E(T3["react"])}）</td><td>用 esbuild 打包（{T3["bundleMs"]} ms，{T3["bundleKB"]} KB），在 Chrome 渲染 Bubble 的加载 / 出错 / 中止、ThoughtChain、Sources、Think、Sender；点击停止按钮；axe 扫描</td><td><span class="st st-ok">实测通过</span> 组件都能渲染，停止按钮触发 onCancel {T3["cancelled"]} 次。可访问性缺口：加载气泡没有 aria-busy、没有文字；error / abort 状态在 DOM 上没有标记；页面 aria-live 区域 {T3["dom"]["liveRegions"]} 个；停止按钮可见文字为英文「Stop loading」；axe 报 color-contrast（{T3["axe"][0]["nodes"]} 处，.ant-think-content）。</td></tr>
<tr><td class="n">02</td><td>vercel/ai {E(T2["ai"])}</td><td>用官方 MockLanguageModelV3 + simulateReadableStream 模拟 5 种情况，记录首字时间、保留字数、finishReason 和触发的回调</td><td><span class="st st-ok">实测通过</span> 正常：首字 {c0[0]["firstTokenMs"]} ms，{c0[0]["chars"]}/{c0[0]["of"]} 字。用户停止：保留 {c0[1]["chars"]} 字，只触发 onAbort。首字超时：{c0[2]["totalMs"]} ms 中止，同样只触发 onAbort。中途出错：保留 {c0[3]["chars"]} 字，finishReason=error。拒答：finishReason=content-filter。结论：停止和超时在回调层面分不开，界面要自己记原因。</td></tr>
<tr><td class="n">03</td><td>w3c/aria-practices（APG）+ dequelabs/axe-core {E(T1["axe_version"])}</td><td>按 APG 规范自制 6 个可运行线框（demos.html），Playwright 驱动键盘和点击，在 5 种页面状态下跑 axe；另插入一个无名称按钮做反向对照</td><td><span class="st st-ok">实测通过</span> 键盘与行为检查 {T1S["passed"]}/{T1S["checks"]}：对话框打开后焦点进入、Tab / Shift+Tab 不出框、Esc 关闭且焦点回到触发按钮；停止后保留已生成内容；首字超时显示「超时」而不是「已停止」；表头复选框部分选中为 mixed。axe 违规：{"、".join(f"{k} {v}" for k, v in T1S["axe_violations"].items())}（反向对照的 1 条是 button-name，说明检测有效）。</td></tr>
<tr><td class="n">+</td><td>TanStack/table（table-core {E(T4["table_core"])}）</td><td>1 千 / 1 万 / 10 万行，筛选「财务 + 待审批」，排序、分页、本页全选、全选后批量</td><td><span class="st st-ok">实测通过</span> 10 万行：筛选 {t4big["ms"]["filter"]} ms、排序 {t4big["ms"]["sort"]} ms。本页全选 {t4big["selectPage"]} 条；「全选所有行」选中 {t4big["selectAllAfterFilter"]:,} 条，是筛选结果而不是 10 万条，界面必须写明范围。</td></tr>
<tr><td class="n">+</td><td>alphagov/govuk-design-system（commit {T5["commit"][:7]}）</td><td>浅克隆后统计 {T5["patterns"]} 个模式文档的固定小节</td><td><span class="st st-ok">实测通过</span> When to use {T5["fixed_sections"]["When to use this pattern"]}、How it works {T5["fixed_sections"]["How it works"]}、Research {T5["fixed_sections"]["Research on this pattern"]}、When not to use 只有 {T5["fixed_sections"]["When not to use this pattern"]}；四节齐全的 {len(T5["all_four"])} 个。</td></tr>
</tbody></table></div>
<p class="note">最值得移植的一项机制：<b>GOV.UK 的「固定小节」模式文档结构</b>（何时用 / 何时不要用 / 怎么做 / 研究依据）。它把一个模式从「一张好看的图」变成「可以对照检查的说明」。本库把它改成 6 栏必填，并把 GOV.UK 最常缺的「何时不要用」（35 个里只写了 8 个）和 AI 产品特有的四个异常状态设为不能留空的字段；同时吸收 AI SDK 的实测结论，在「超时」一栏要求写明界面如何区分超时和用户停止。</p>
<h3>逐项图解与试跑指令</h3><div class="cards">{cards}</div>
'''
    risks_html = H(dict(no="07", title="20 项风险：方向 13 × HMI 主线", lead="每一项给出在本方向上的具体做法和可检测信号。")) + '<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>风险</th><th>本方向做法</th><th>检测信号</th></tr></thead><tbody>' + "".join(f'<tr><td class="n">{i+1:02d}</td><td><b>{E(a)}</b></td><td>{E(b)}</td><td>{E(c)}</td></tr>' for i, (a, b, c) in enumerate(RISKS)) + '</tbody></table></div>'
    models_html = H(dict(no="08", title="20 个思维模型核对", lead="逐项对照网站内容；原清单缺少交互状态和可访问性方面的模型，补充 6 个。")) + '<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>模型</th><th>在方向 13 的落点</th><th>在哪里看</th></tr></thead><tbody>' + "".join(f'<tr><td class="n">{i+1:02d}</td><td><b>{E(a)}</b></td><td>{E(b)}</td><td>{E(c)}</td></tr>' for i, (a, b, c) in enumerate(MODELS)) + '</tbody></table></div><h3>补充模型</h3><ul>' + "".join(f"<li><b>{E(a)}</b>：{E(b)}</li>" for a, b in EXTRA) + '</ul>'
    rounds_html = H(dict(no="09", title="去 AI 味：5 轮迭代记录", lead="每轮写发现、改动和检查结果。检查由脚本或截图完成，原始记录见 iterations/ROUND_LOG.md。")) + '<ol class="rounds">' + "".join(f'<li><b>R{x["r"]} · {E(x["title"])}</b><p>发现：{E(x["found"])}</p><p>改动：{E(x["change"])}</p><p class="mono small">检查：{E(x["check"])} → {E(x["result"])}</p></li>' for x in ROUNDS) + '</ol>'
    scenes = "".join(f'<button class="scene" type="button" data-scene="{E(s)}" aria-pressed="{"true" if s == "全部" else "false"}">{E(s)}</button>' for s in ["全部"] + PT.SCENES + ["MVP 10"])
    tool_html = f'''<header class="sh"><span class="no">05</span><div><h2>模式检索与对照台</h2><p class="lead">{NCARD} 张模式卡，按场景或关键词找。点「翻面」看标准解法、四个异常状态、反例、可访问性和座舱迁移；选两张「对照」并排看；在每张卡右下角标出自家产品的情况，最后下载缺口清单。全部在浏览器本地运行。</p></div></header>
<div class="search"><label for="q" class="mono">检索</label><input type="search" id="q" placeholder="例如：超时、全选、引用、转人工" autocomplete="off"><span class="small mono" id="hits" aria-live="polite"></span></div>
<div class="scenes" role="group" aria-label="按场景筛选">{scenes}</div>
<div class="deck" id="deck" aria-label="模式卡片"></div>
<div class="cmp" id="cmp" aria-live="polite"></div>
<div class="gapbar" id="gapbar"><span id="gapSum">尚未标注</span><label class="small" style="color:inherit">产品名 <input id="pname" type="text" placeholder="可选" style="font:13px var(--mono);width:9em"></label><button type="button" id="dlMd">下载缺口清单 .md</button><button type="button" id="dlCsv">下载 .csv</button><button type="button" class="ghost" id="clearMark">清空标注</button></div>
<dialog class="detail-dlg" id="dlg" aria-labelledby="dlgTitle"><div class="dlg-in" id="dlgBody"></div></dialog>
<div class="rel"><h3>可运行线框</h3><p>流式回答与停止、行内引用、AI 执行前确认（模态对话框）、批量选择范围、筛选条件、无结果空状态，这 6 个模式做成了能点的线框：<a href="demos.html">打开 demos.html</a>。它们按 W3C APG 键盘规范实现，axe 扫描 0 违规（t1）。</p>
<p class="small">线框全部自绘，示例数据全部虚构；没有使用任何产品截图。规范链接只作引用，版权归原作者。</p></div>'''
    toc = "".join(f'<a href="#{a}">{b}</a>' for a, b in [("tool","05 检索台"),("brief","01 需求"),("salary","02 年薪"),("github","03 GitHub"),("principles","04 七问"),("scale","06 百倍"),("risks","07 风险"),("models","08 模型"),("rounds","09 迭代"),("verify","10 验证")])
    body = [f'''<section id="top" class="hero"><div class="hero-txt"><p class="kicker">SIDEBIZ · 13 · PATTERN CATALOG</p>
<h1>评审前，<br>先<span class="cu">抽一张卡</span>。</h1>
<p>AI 功能评审时最常被问的不是「正常怎么走」，而是「超时了怎么办、它拒答了怎么办、用户不信怎么办」。这里研究的是：一套<b>把状态写全、带反例和检查项的交互模式卡片库</b>能不能卖，并用 7 天验证有没有人愿意付钱。</p>
<ul class="facts"><li><b>{NCARD}</b><span>张模式卡<br>9 个场景</span></li><li><b>4</b><span>个异常状态<br>每张必填</span></li><li><b>20</b><span>个 GitHub 项目<br>{sum(1 for r in repos if r["status"] == "实测通过")} 个本机实测</span></li></ul>
<nav class="toc" aria-label="目录">{toc}</nav></div>
<figure class="hero-img"><img data-img="hero" alt="浅橡木卡片柜，一个抽屉拉开，奶白索引卡带青绿标签，抽出的一张卡上画着对话气泡和按钮线框" width="1280" height="720"><figcaption>示意图（AI 生成）</figcaption></figure></section>''']
    body.append(f'<section id="tool">{drawer(tool_html)}</section>')
    body.append(f'<section id="brief">{drawer(H(sec["brief"]) + render_blocks(sec["brief"]["blocks"]) + chr(10) + "<figure class=" + chr(34) + "inline-img" + chr(34) + "><img data-img=" + chr(34) + "desk" + chr(34) + " alt=" + chr(34) + "桌上排成九宫格的索引卡，每张画着表格、对话框或步骤条线框，几张被青绿铅笔打了勾" + chr(34) + " width=" + chr(34) + "720" + chr(34) + " height=" + chr(34) + "540" + chr(34) + "><figcaption>评审前逐张对照（示意图，AI 生成）</figcaption></figure>")}</section>')
    body.append(f'<section id="salary">{drawer(H(sec["salary"]) + render_blocks(sec["salary"]["blocks"]))}</section>')
    body.append(f'<section id="github">{drawer(gh_html)}</section>')
    body.append(f'<section id="principles">{drawer(H(sec["principles"]) + render_blocks(sec["principles"]["blocks"]))}</section>')
    body.append(f'<section id="scale">{drawer(H(sec["scale"]) + render_blocks(sec["scale"]["blocks"]) + chr(10) + "<figure class=" + chr(34) + "inline-img" + chr(34) + "><img data-img=" + chr(34) + "hmi" + chr(34) + " alt=" + chr(34) + "黄昏车内，中控屏只显示一段声波和两个圆形按钮，仪表台边夹着一张带青绿标签的索引卡" + chr(34) + " width=" + chr(34) + "720" + chr(34) + " height=" + chr(34) + "540" + chr(34) + "><figcaption>同一套状态清单，用在座舱语音助手上（示意图，AI 生成）</figcaption></figure>")}</section>')
    body.append(f'<section id="risks">{drawer(risks_html)}</section>')
    body.append(f'<section id="models">{drawer(models_html)}</section>')
    body.append(f'<section id="rounds">{drawer(rounds_html)}</section>')
    body.append(f'<section id="verify" class="verify">{drawer(H(dict(no="10", title="价值、有效性与数据验证", lead="本页是全站唯一的验证说明页。")) + render_blocks(VERIFY) + "<p class=" + chr(34) + "small" + chr(34) + ">长文：<a href=" + chr(34) + "report.md" + chr(34) + ">report.md</a> · 卡片数据：<a href=" + chr(34) + "samples/patterns.json" + chr(34) + ">patterns.json</a> · 线框：<a href=" + chr(34) + "demos.html" + chr(34) + ">demos.html</a> · 试跑：<a href=" + chr(34) + "trials/t1_out.json" + chr(34) + ">t1</a> / <a href=" + chr(34) + "trials/t2_out.json" + chr(34) + ">t2</a> / <a href=" + chr(34) + "trials/t3_out.json" + chr(34) + ">t3</a> / <a href=" + chr(34) + "trials/t4_out.json" + chr(34) + ">t4</a> / <a href=" + chr(34) + "trials/t5_out.json" + chr(34) + ">t5</a> · 仓库数据：<a href=" + chr(34) + "samples/verified-repos.json" + chr(34) + ">verified-repos.json</a> · 引用核验：<a href=" + chr(34) + "samples/ref-check.json" + chr(34) + ">ref-check.json</a></p>")}</section>')
    return f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>13 · AI 产品与 B 端后台交互模式拆解库</title>
<meta name="description" content="{NCARD} 张 AI 产品与 B 端后台交互模式卡：问题、标准解法、超时 / 拒答 / 可能不准确 / 转人工四个异常状态、反例、可访问性和座舱迁移；可下载缺口清单；20 个 GitHub 项目核验。">
<link rel="icon" href="data:,"><link rel="stylesheet" href="styles.css"></head><body>
<main>
{"".join(body)}
</main>
<footer><span>方向 13 · 2026-12-17 · 证据口径见 #verify</span><a href="#top">回到顶部 ↑</a></footer>
<script src="patterns-data.js"></script><script src="assets-data-hero.js"></script><script src="assets-data-desk.js"></script><script src="assets-data-hmi.js"></script><script src="app.js"></script></body></html>'''
(ROOT/"index.html").write_text(page(), encoding="utf-8")

md = ["# 方向 13｜AI 产品与 B 端后台标准交互模式拆解库 — 完整报告", "", "在线：https://wulinjun007.github.io/sidebiz-13-ai-b2b-pattern-library/", ""]
for s in S:
    md.append(f"## {s['no']} {s['title']}"); md.append(s["lead"]); md.append("")
    if s["id"] == "github":
        md.append("### 统一样题"); md.append(UNIFIED["task"]); md.append(""); md.append("**交付物**"); md += [f"- {x}" for x in UNIFIED["deliver"]]
        md.append(""); md.append("**通过标准**"); md += [f"{i+1}. {x}" for i, x in enumerate(UNIFIED["passc"])]
        md.append("\n候选 26 个，排除：" + "；".join(f"{k}（{v}）" for k, v in EXCLUDED.items()) + "。实纳 20 个。\n")
        md.append("| # | 项目 | commit | 日期 | ★ | 许可 | 适配/协同/追踪/维护 | 总分 | 状态 |\n|---|---|---|---|---|---|---|---|---|")
        md += [f"| {r['rank']} | {r['name']} | {r['sha']} | {r['date']} | {r['stars']} | {r['lic']} | {r['fit']}/{r['collab']}/{r['track']}/{r['maint']} | {r['score']} | {r['status']} |" for r in repos]
        md.append(f"\n### Top 3 试跑（另补测 2 个）\n- ant-design/x {T3['x']}：组件可渲染，onCancel {T3['cancelled']} 次；加载气泡无 aria-busy，aria-live 区域 {T3['dom']['liveRegions']}，停止按钮文字英文；axe color-contrast {T3['axe'][0]['nodes']} 处\n- vercel/ai {T2['ai']}：5 种情况；停止与首字超时都只触发 onAbort；出错 finishReason=error；拒答 finishReason=content-filter\n- APG + axe-core {T1['axe_version']}：6 个自制线框，键盘与行为 {T1S['passed']}/{T1S['checks']}，axe {T1S['axe_violations']}\n- TanStack table-core {T4['table_core']}：10 万行筛选 {t4big['ms']['filter']} ms，全选所有行 = 筛选结果 {t4big['selectAllAfterFilter']}\n- GOV.UK：{T5['patterns']} 个模式，When not to use 仅 {T5['fixed_sections']['When not to use this pattern']}")
        for r in repos:
            md += ["", f"#### #{r['rank']:02d} {r['name']}", f"- 核心机制：{r['mech']}", f"- 可借用：{r['borrow']}", f"- 位置：{r['where']}", f"- 证据：{r['ev']}", f"- 图：diagrams/repo-{r['rank']:02d}.svg", f"- 试跑：{BT}{r['cmd']}{BT}"]
        md.append("\n最值得移植：GOV.UK 的固定小节模式文档结构，本库改为 6 栏必填，反例和四个异常状态不能留空。三分支总图：diagrams/branch-flows.svg。\n")
    else:
        md.append(render_blocks(s["blocks"], md=True)); md.append("")
    if s["id"] == "principles":
        md.append("## 05 网站与检索台"); md.append(f"模式检索与对照台：{NCARD} 张卡，9 个场景 + MVP 10 筛选，关键词检索；卡片翻面；两张对照；每张标注 已具备 / 缺失 / 不适用，下载缺口清单（Markdown / CSV）。6 个可运行线框：demos.html。\n")
        md.append("### 卡片目录"); md += [f"- [{c['scene']}] {c['title']}{'（MVP）' if c['id'] in PT.MVP10 else ''}" for c in CARDS]; md.append("")
md.append("## 07 20 项风险\n\n| # | 风险 | 做法 | 检测信号 |\n|---|---|---|---|"); md += [f"| {i+1} | {a} | {b} | {c} |" for i, (a, b, c) in enumerate(RISKS)]
md.append("\n## 08 思维模型\n\n| # | 模型 | 落点 | 在哪里看 |\n|---|---|---|---|"); md += [f"| {i+1} | {a} | {b} | {c} |" for i, (a, b, c) in enumerate(MODELS)]
md.append("\n补充："); md += [f"- {a}：{b}" for a, b in EXTRA]
md.append("\n## 09 五轮迭代"); md += [f"- R{x['r']} {x['title']}：{x['change']}（检查：{x['check']} → {x['result']}）" for x in ROUNDS]
md.append("\n## 10 价值、有效性与数据验证\n"); md.append(render_blocks(VERIFY, md=True))
(ROOT/"report.md").write_text("\n".join(md), encoding="utf-8")
# 构建时检查卡片完整性
bad = [c["id"] for c in CARDS if not (c["problem"] and c["solution"] and len(c["states"]) == 4 and all(s[1] for s in c["states"]) and c["anti"] and c["a11y"] and c["hmi"] and len(c["checks"]) >= 3 and c["refs"])]
print("built", len(repos), NCARD, "bad", bad, (ROOT/"index.html").stat().st_size, (ROOT/"report.md").stat().st_size)
