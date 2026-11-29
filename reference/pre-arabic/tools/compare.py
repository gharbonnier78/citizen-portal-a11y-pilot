# Compares what one language produces now with the reference captured just before
# Arabic was added (reference/pre-arabic/data/<locale>). The comparison is exact;
# only the deviations listed in ACCEPTED are neutralised. Exit status 1 otherwise.
# Usage: python3 compare.py <locale> <reference-dir> <run-dir>
import json, re, sys, difflib, os

LOC, REF, RUN = sys.argv[1], sys.argv[2], sys.argv[3]
load = lambda d, f: json.load(open(os.path.join(d, f), encoding='utf-8'))
read = lambda d, f: open(os.path.join(d, f), encoding='utf-8').read()

ACCEPTED = [
    'Language switcher: one more link, "العربية" (lang="ar"), in the header of every page',
    'Footer: the version and the commit of the build change with every release and commit ("Version x.y.z · commit abcdef0"; 0.3.0 since Arabic)',
    'GitHub summary: one more section, for the Arabic site; the sections of the other languages are compared',
    'Unit tests: one more language checked (more assertion steps in the catalogue tests)',
    'Deck v0.5 (intended): 3 new slides (Arabic, manual evaluation, browsers); slide on the rule catalogue (+ Arabic) and next steps (5 instead of 4) edited, diffs printed above',
]

def norm(s):
    # language switcher, ARIA snapshot: the list items of the language navigation
    s = re.sub(r'\n( +)- listitem:\n\1  - link "العربية":\n\1    - /url: [^\n]+', '', s)
    # language switcher, visible text
    s = s.replace('Français\nالعربية', 'Français')
    # build commit in the footer
    s = re.sub(r'Version \d+\.\d+\.\d+ · commit (?:[0-9a-f]{7}|n/a)', 'Version <x.y.z> · commit <sha>', s)
    return s

unexpected = []
def check(level, item, a, b):
    d = [l for l in difflib.unified_diff(a.splitlines(), b.splitlines(), lineterm='', n=0) if not l.startswith(('---', '+++', '@@'))]
    if d: unexpected.append(f'[{level}] {item}\n    ' + '\n    '.join(d[:12]))
    return not d

# 1. Site states (title, lang, dir, accessibility tree, visible text)
ref, run = load(REF, 'site.json'), load(RUN, 'site.json')
ok = sum(all(check('site', f'{k}.{f}', norm(str(o[f])), norm(str(run.get(k, {}).get(f, '<missing>')))) for f in ('path', 'title', 'lang', 'dir', 'aria', 'text')) for k, o in ref.items())
print(f'Site: {ok}/{len(ref)} states identical')

# 2. axe per step, 3. tests, 4. summaries per step
ra, rb = load(REF, 'tests-and-axe.json'), load(RUN, 'tests-and-axe.json')
ok = sum(check('axe', s, json.dumps(v, sort_keys=True, indent=0), json.dumps(rb['axe'].get(s), sort_keys=True, indent=0)) for s, v in ra['axe'].items())
print(f'axe: {ok}/{len(ra["axe"])} steps identical (passes, violations, incomplete)')
# Catalogue unit tests loop over every language: with one more language they have more
# assertion steps. For them, status and labels are compared, not the number of assertions.
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
_rep = json.load(open(os.path.join(ROOT, 'i18n', 'report', f'{LOC}.json'), encoding='utf-8'))
UNIT = {m.replace('{domain}', d) for k, m in _rep.items() if k.startswith('unit.') for d in ('site', 'report', 'deck')}
def comparable(t, v):
    return {'status': v['status'], 'labels': v['labels']} if v is not None and t in UNIT else v
ok = sum(check('tests', t, json.dumps(comparable(t, v), sort_keys=True, indent=0), json.dumps(comparable(t, rb['tests'].get(t)), sort_keys=True, indent=0)) for t, v in ra['tests'].items())
print(f'Tests: {ok}/{len(ra["tests"])} identical (status, steps, labels); {len(rb["tests"])} in the run')
ok = sum(check('summary', n, v, rb['synth'].get(n, '')) for n, v in ra['synth'].items())
print(f'Summaries: {ok}/{len(ra["synth"])} identical')

# 5. Initial baselines
files = sorted(os.listdir(os.path.join(REF, 'baseline')))
ok = sum(check('baseline', f, read(os.path.join(REF, 'baseline'), f), read(os.path.join(RUN, 'baseline'), f) if os.path.exists(os.path.join(RUN, 'baseline', f)) else '') for f in files)
print(f'Baselines: {ok}/{len(files)} identical')

# 6. Simulated regression: failure message and axe result
ok = check('regression', 'message', read(REF, 'regression-message.txt'), read(RUN, 'regression-message.txt'))
ok &= check('regression', 'axe', json.dumps(load(REF, 'regression-tests-and-axe.json')['axe'], sort_keys=True, indent=0), json.dumps(load(RUN, 'regression-tests-and-axe.json')['axe'], sort_keys=True, indent=0))
print(f'Regression: {"identical" if ok else "DIFFERENT"}')

# 7. GitHub summary: every section of the reference is still there, unchanged
sections = lambda s: {m.group(1): m.group(2) for m in re.finditer(r'^(### .*)\n((?:(?!### ).*\n?)*)', s, re.M)}
rs, ns = sections(read(REF, 'summary.md')), sections(read(RUN, 'summary.md'))
ok = all(check('github-summary', h, v.strip(), ns.get(h, '').strip()) for h, v in rs.items())
print(f'GitHub summary: {len(rs)} reference section(s) {"identical" if ok else "DIFFERENT"}; {len(ns) - len(rs)} new')

# 8. Deck text
if os.path.exists(os.path.join(REF, 'deck.txt')):
    sys.path.insert(0, os.path.dirname(__file__))
    from deckdiff import compare as deck_compare
    ok = deck_compare(LOC, read(REF, 'deck.txt'), read(RUN, 'deck.txt'), check)
    print(f'Deck (slides, tables, charts, notes): {"identical apart from the intended v0.5 changes" if ok else "DIFFERENT"}')

print('\nAccepted deviations (neutralised above):')
for a in ACCEPTED: print(f'  - {a}')
if unexpected:
    print(f'\nUNEXPECTED deviations ({LOC}): {len(unexpected)}')
    for u in unexpected: print(f'  {u}')
    sys.exit(1)
print(f'\nUNEXPECTED deviations ({LOC}): 0 — identical to the reference captured before Arabic.')
