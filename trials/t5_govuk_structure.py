# t5：浅克隆 GOV.UK Design System，统计 35 个「模式」文档用了哪些固定小节，作为本库卡片字段的对照
import subprocess, os, re, json, collections
REPO = '/tmp/govuk13'
if not os.path.isdir(REPO):
    subprocess.run(['git', 'clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/alphagov/govuk-design-system', REPO], check=True)
    subprocess.run(['git', '-C', REPO, 'sparse-checkout', 'set', 'src/patterns'], check=True)
sha = subprocess.run(['git', '-C', REPO, 'log', '-1', '--format=%H %cI'], capture_output=True, text=True).stdout.split()
base = os.path.join(REPO, 'src', 'patterns')
pats = sorted(d for d in os.listdir(base) if os.path.isdir(os.path.join(base, d)))
cnt = collections.Counter(); per = {}
for p in pats:
    f = os.path.join(base, p, 'index.md')
    if not os.path.exists(f): continue
    hs = re.findall(r'^## (.+)$', open(f, encoding='utf-8').read(), flags=re.M)
    per[p] = hs; cnt.update(set(hs))
fixed = ['When to use this pattern', 'When not to use this pattern', 'How it works', 'Research on this pattern']
out = dict(repo='alphagov/govuk-design-system', commit=sha[0], commit_time=sha[1], patterns=len(per),
           fixed_sections={h: cnt[h] for h in fixed},
           all_four=[p for p, hs in per.items() if all(h in hs for h in fixed)],
           missing_when_not=len([p for p, hs in per.items() if 'When not to use this pattern' not in hs]),
           note='本库卡片字段对照：问题≈When to use，反例≈When not to use，标准解法≈How it works，证据≈Research on this pattern')
json.dump(out, open('t5_out.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in out.items() if k != 'all_four'}, ensure_ascii=False), len(out['all_four']))
