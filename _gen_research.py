#!/usr/bin/env python3
"""把 report.md 转成与主页同一视觉语言的 research.html（无第三方依赖）。"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "report.md"
OUT = ROOT / "research.html"

SECTIONS = [
    ("01", "sec-01", "重写需求"),
    ("02", "sec-02", "四档年薪的 AI 用法"),
    ("03", "github", "GitHub 20 个项目"),
    ("04", "principles", "第一性原理 7 问"),
    ("05", "site", "网站与检索台"),
    ("06", "scale", "100 倍能力提升"),
    ("07", "risks", "20 项风险"),
    ("08", "models", "思维模型"),
    ("09", "rounds", "五轮迭代"),
    ("10", "verify", "价值与数据验证"),
]
ID_BY_NO = {no: sid for no, sid, _ in SECTIONS}
SHORT_BY_NO = {no: label for no, _, label in SECTIONS}


def inline(text):
    """Escape + a deliberately small Markdown subset: code, links, bold."""
    t = html.escape(text, quote=False)
    codes = []

    def code_repl(m):
        codes.append(m.group(1))
        return "\x00%d\x00" % (len(codes) - 1)

    t = re.sub(r"`([^`]+)`", code_repl, t)

    def link_repl(m):
        label = m.group(1)
        url = html.unescape(m.group(2)).strip()
        safe = html.escape(url, quote=True)
        if url.startswith("http"):
            return '<a href="%s" target="_blank" rel="noopener">%s</a>' % (safe, label)
        return '<a href="%s">%s</a>' % (safe, label)

    t = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", link_repl, t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
    for i, code in enumerate(codes):
        t = t.replace("\x00%d\x00" % i, "<code>%s</code>" % code)
    return t


def render_table(rows):
    header = rows[0]
    body = rows[1:]
    out = ['<div class="table-scroll" tabindex="0"><table><thead><tr>']
    head_nowrap = {"#", "commit", "日期", "★", "总分", "状态"}
    for cell in header:
        cls = ' class="nw"' if cell in head_nowrap else ""
        out.append("<th%s>%s</th>" % (cls, inline(cell)))
    out.append("</tr></thead><tbody>")
    nowrap = {"日期", "commit", "★", "#", "总分", "状态"}
    for row in body:
        out.append("<tr>")
        for idx, cell in enumerate(row):
            cls = ' class="nw"' if idx < len(header) and header[idx] in nowrap else ""
            out.append("<td%s>%s</td>" % (cls, inline(cell)))
        out.append("</tr>")
    out.append("</tbody></table></div>")
    return "".join(out)


def split_row(line):
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|"):
        line = line[:-1]
    return [c.strip() for c in line.split("|")]


def render_list(items):
    out = []
    stack = []  # [indent, tag]
    for indent, ordered, text in items:
        tag = "ol" if ordered else "ul"
        while stack and indent < stack[-1][0]:
            out.append("</li></%s>" % stack.pop()[1])
        if not stack or indent > stack[-1][0]:
            out.append("<%s>" % tag)
            stack.append([indent, tag])
            out.append("<li>" + inline(text))
        elif stack[-1][1] != tag:
            out.append("</li></%s>" % stack.pop()[1])
            out.append("<%s>" % tag)
            stack.append([indent, tag])
            out.append("<li>" + inline(text))
        else:
            out.append("</li><li>" + inline(text))
    while stack:
        out.append("</li></%s>" % stack.pop()[1])
    return "".join(out)


def convert_section(lines):
    out = []
    i = 0
    para = []

    def flush_para():
        if para:
            out.append("<p>%s</p>" % inline("".join(para)))
            para.clear()

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        if not stripped:
            flush_para()
            i += 1
            continue
        if stripped.startswith("#### "):
            flush_para()
            out.append("<h4>%s</h4>" % inline(stripped[5:].strip()))
            i += 1
            continue
        if stripped.startswith("### "):
            flush_para()
            out.append("<h3>%s</h3>" % inline(stripped[4:].strip()))
            i += 1
            continue
        if stripped.startswith("|"):
            flush_para()
            rows = []
            raw = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                raw.append(lines[i].strip())
                i += 1
            for idx, row_line in enumerate(raw):
                if idx == 1 and re.match(r"^\|[\s:|-]+\|?$", row_line):
                    continue
                rows.append(split_row(row_line))
            if rows:
                out.append(render_table(rows))
            continue
        if stripped.startswith(">"):
            flush_para()
            quote = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                quote.append(re.sub(r"^>\s?", "", lines[i].strip()))
                i += 1
            out.append("<blockquote><p>%s</p></blockquote>" % inline("".join(quote)))
            continue
        m = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", line)
        if m:
            flush_para()
            items = []
            while i < len(lines):
                mm = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", lines[i])
                if not mm:
                    break
                indent = len(mm.group(1).replace("\t", "  "))
                ordered = mm.group(2)[0].isdigit()
                items.append((indent, ordered, mm.group(3).strip()))
                i += 1
            out.append(render_list(items))
            continue
        # paragraph
        para.append(stripped)
        i += 1
    flush_para()
    return "\n".join(out)


def main():
    text = SRC.read_text(encoding="utf-8")
    raw_sections = re.split(r"^## ", text, flags=re.M)[1:]
    body = []
    for raw in raw_sections:
        first, _, rest = raw.partition("\n")
        first = first.strip()
        m = re.match(r"^(\d{2})\s+(.+)$", first)
        if not m:
            continue
        no, title = m.group(1), m.group(2)
        sid = ID_BY_NO.get(no, "sec-" + no)
        html_body = convert_section(rest.splitlines())
        body.append('<section id="%s" aria-labelledby="h-%s">\n<h2 id="h-%s">%s %s</h2>\n%s\n</section>' % (
            sid, sid, sid, no, inline(title), html_body))
    toc = "\n".join(
        '      <a href="#%s"><span>%s</span>%s</a>' % (sid, no, html.escape(short))
        for no, sid, short in SECTIONS
    )
    page = """<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>研究档案 · 方向 13 · AI 产品与 B 端交互模式库</title>
  <meta name="description" content="方向 13 完整研究档案：需求重写、四档年薪、GitHub 20 个项目评估、第一性原理、20 项风险、思维模型、五轮去 AI 味迭代与数据验证。">
  <meta name="theme-color" content="#f5f5f7">
  <link rel="icon" type="image/svg+xml" href="favicon.svg">
  <link rel="stylesheet" href="styles.css">
</head>
<body class="research-body">
  <header class="research-top">
    <div class="research-top-in">
      <a class="research-brand" href="index.html">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <span>Pattern 13 · 研究档案</span>
      </a>
      <nav class="research-top-links" aria-label="站内导航">
        <a href="index.html#gallery">20 张模式卡</a>
        <a href="index.html#repos">GitHub 20</a>
        <a href="index.html#refs">全球参考</a>
        <a href="demos.html">可运行线框</a>
        <a href="index.html" class="is-primary">回到模式库</a>
      </nav>
    </div>
  </header>
  <main class="research-shell">
    <header class="research-hero">
      <p class="eyebrow">RESEARCH ARCHIVE · 方向 13</p>
      <h1>把「交互模式库」<br>拆成可以检验的问题。</h1>
      <p>这是模式库背后的完整研究工作底稿：为什么是这四个异常状态、20 个 GitHub 项目怎么打分、哪些结论来自实测、哪些仍是待验证的假设。正文与 <a href="report.md" style="color:#0066d6">report.md</a> 保持一致。</p>
      <div class="research-meta-row">
        <span>10 节正文</span><span>20 个 GitHub 项目</span><span>6 个本机实测</span><span>19 / 19 引用可访问</span><span>更新 2026-12-17</span>
      </div>
    </header>
    <div class="research-layout">
      <aside class="research-toc" aria-label="档案目录">
        <p>目录</p>
%s
      </aside>
      <article>
%s
      </article>
    </div>
    <footer class="research-footer">
      <span>方向 13 · AI 产品与 B 端交互模式库 · 自绘线框，无产品截图；示例数据均为虚构。</span>
      <span><a href="index.html">回到模式库</a> · <a href="report.md">report.md</a> · <a href="https://github.com/wulinjun007/sidebiz-13-ai-b2b-pattern-library" target="_blank" rel="noopener">GitHub ↗</a></span>
    </footer>
  </main>
</body>
</html>
""" % (toc, "\n".join(body))
    OUT.write_text(page, encoding="utf-8")
    print("wrote %s (%d bytes, %d sections)" % (OUT.name, len(page.encode("utf-8")), len(body)))


if __name__ == "__main__":
    main()
