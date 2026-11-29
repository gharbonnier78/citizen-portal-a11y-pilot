# Compares a fresh French run of the pilot with the frozen pre-i18n French reference.
# Known, justified deviations (ACCEPTED below) are neutralised; anything else is reported
# as UNEXPECTED and makes the script exit with status 1.
# Usage: python3 compare.py <reference-data-dir> <run-dir>
#   <run-dir> must contain: site.json, tests-and-axe.json, regression-tests-and-axe.json,
#   regression-message.txt, summary.md, deck.txt, baseline/ (copy of a11y/baseline/fr)
import json, re, sys, difflib, os

REF, RUN = sys.argv[1], sys.argv[2]
load = lambda d, f: json.load(open(os.path.join(d, f), encoding='utf-8'))
read = lambda d, f: open(os.path.join(d, f), encoding='utf-8').read()

ACCEPTED = [
    'URLs prefixed by the language and language-neutral (/fr/news instead of /actualites)',
    'Identifiers made language-neutral (news, documents, steps, attachments, #main-content)',
    'Real ICU plurals: "1 résultat" instead of "1 résultat(s)", "4 erreurs", "1 nouveau défaut"',
    'Article date formatted with Intl ("2 novembre 2026" instead of "2026-11-02")',
    'New language switcher in the header (English, Français, then العربية since phase 2); adds the passing axe rule valid-lang on AA/AAA steps',
    'GitHub summary: one section per site language',
    'Footer shows the build version and commit ("Version x.y.z · commit abcdef0"), for matching manual and automated evaluations',
    'Deck: guide path docs/manual-verification.fr.md; slide 12 note sentence announced in v0.3 now present',
    'Deck v0.5 (intended): 3 new slides (Arabic, manual evaluation, browsers); slide on the rule catalogue (+ Arabic) and next steps (5 instead of 4) edited, diffs printed above',
]

STEPS = {'accueil': 'home', 'accueil-recherche': 'home-search', 'actualites-liste': 'news-list', 'actualites-article': 'news-article',
         'acte-etape1': 'bc-step1', 'acte-etape1-erreurs': 'bc-step1-errors', 'acte-etape2': 'bc-step2', 'acte-etape3': 'bc-step3',
         'acte-confirmation': 'bc-confirmation', 'connexion': 'sign-in', 'mon-espace-demarches': 'my-account-requests',
         'mon-espace-documents': 'my-account-documents', 'contact-formulaire': 'contact-form'}
PATHS = [('/demarches/acte-naissance', '/fr/services/birth-certificate'), ('/actualites/calendrier-fiscal-2027', '/fr/news/tax-calendar-2027'),
         ('/actualites/carte-identite-delais', '/fr/news/id-card-appointments'), ('/actualites/aides-energie-hiver', '/fr/news/winter-energy-support'),
         ('/actualites', '/fr/news'), ('/connexion', '/fr/sign-in'), ('/mon-espace', '/fr/my-account'), ('/accessibilite', '/fr/accessibility'),
         ('/page-inexistante', '/fr/does-not-exist'), ('/contact', '/fr/contact'), ('#contenu', '#main-content'),
         ('/documents/avis-imposition-2026.pdf', '/documents/tax-notice-2026.pdf'), ('/documents/attestation-droits.pdf', '/documents/benefits-certificate.pdf')]

def legacy_to_new(s, step_ids=False):
    """Applies the accepted structural deviations to a reference text."""
    for a, b in PATHS: s = s.replace(a, b)
    s = re.sub(r'(/url: )/$', r'\1/fr/', s, flags=re.M)
    s = re.sub(r'\(zone (A+), /\)', r'(zone \1, /fr/)', s)
    s = s.replace('`/`', '`/fr/`')
    s = s.replace('1 résultat(s)', '1 résultat').replace('erreur(s) à corriger', 'erreurs à corriger')
    s = re.sub(r'(\d+) erreurs à corriger', r'\1 erreurs à corriger', s)
    s = s.replace('1 nouveau(x) défaut(s)', '1 nouveau défaut').replace('0 nouveau(x) défaut(s)', '0 nouveau défaut')
    s = s.replace('-defaut-N-', '-defect-N-')
    s = s.replace('time: 2026-11-02', 'time: 2 novembre 2026').replace('Publié le 2026-11-02', 'Publié le 2 novembre 2026')
    if step_ids:  # step identifiers only appear in the GitHub summary table
        for a, b in STEPS.items(): s = re.sub(rf'(?<=\| ){re.escape(a)}(?= \|)', b, s)
    return s

def without_switcher(s):
    s = re.sub(r'  - navigation "Langue":\n(    .*\n)+', '', s)
    s = re.sub(r'\n *- paragraph: Version \S+ · commit \S+', '', s)   # footer build version (aria)
    s = re.sub(r'\n\nVersion \S+ · commit \S+(?=\n)', '', s)          # footer build version (text)
    return s.replace('\nEnglish\nFrançais\nالعربية', '').replace('\nEnglish\nFrançais', '')

unexpected = []
def check(level, item, a, b):
    d = [l for l in difflib.unified_diff(a.splitlines(), b.splitlines(), lineterm='', n=0) if not l.startswith(('---', '+++', '@@'))]
    if d: unexpected.append(f'[{level}] {item}\n    ' + '\n    '.join(d[:12]))
    return not d

# 1. Site states
ref_site, run_site = load(REF, 'site.json'), load(RUN, 'site.json')
ok = 0
for k, o in ref_site.items():
    n = run_site.get(k)
    if n is None: unexpected.append(f'[site] missing state {k}'); continue
    ref_path = '/fr/' if o['path'] == '/' else legacy_to_new(o['path'])
    same = check('site', f'{k}.path', ref_path, n['path']) and all(check('site', f'{k}.{f}', legacy_to_new(o[f]) if f in ('aria', 'text') else o[f], without_switcher(n[f]) if f in ('aria', 'text') else n[f])
               for f in ('title', 'lang', 'dir', 'aria', 'text'))
    ok += same
print(f'Site: {ok}/{len(ref_site)} states identical (after accepted deviations)')

# 2. axe results per step (valid-lang is the only accepted extra passing rule)
ref_t, run_t = load(REF, 'tests-and-axe.json'), load(RUN, 'tests-and-axe.json')
ok = 0
for old, new in STEPS.items():
    a, b = ref_t['axe'][old], run_t['axe'].get(new)
    if b is None: unexpected.append(f'[axe] missing step {new}'); continue
    extra = sorted(set(b['passes']) - set(a['passes']) - {'valid-lang'}); lost = sorted(set(a['passes']) - set(b['passes']))
    same = not extra and not lost and a['violations'] == b['violations'] and a['incomplete'] == b['incomplete']
    if not same: unexpected.append(f'[axe] {new}: passes +{extra} -{lost}, violations equal={a["violations"] == b["violations"]}, incomplete equal={a["incomplete"] == b["incomplete"]}')
    ok += same
print(f'axe: {ok}/{len(STEPS)} steps identical (violations, incomplete, passes)')

# 3. Tests: every reference test still exists with the same status
missing = [t for t in ref_t['tests'] if t not in run_t['tests']]
status = [t for t in ref_t['tests'] if t in run_t['tests'] and ref_t['tests'][t]['status'] != run_t['tests'][t]['status']]
for t in missing: unexpected.append(f'[tests] missing test: {t}')
for t in status: unexpected.append(f'[tests] status changed: {t}')
print(f'Tests: {len(ref_t["tests"]) - len(missing) - len(status)}/{len(ref_t["tests"])} reference tests present with the same status ({len(run_t["tests"])} in the run)')

# 4. Markdown summaries per step
ok = 0
for old, new in STEPS.items():
    a = re.sub(r'Règles réussies : \*\*\d+\*\* · non applicables : \d+', 'COUNTS', legacy_to_new(ref_t['synth'][f'a11y-{old}-synthese.md']))
    b = re.sub(r'Règles réussies : \*\*\d+\*\* · non applicables : \d+', 'COUNTS', run_t['synth'].get(f'a11y-{new}-summary.md', ''))
    ok += check('summary', new, a, b)
print(f'Summaries: {ok}/{len(STEPS)} identical (pass counts shift by the valid-lang rule only)')

# 5. Initial baselines
ok = 0
for old, new in STEPS.items():
    o = load(os.path.join(REF, 'baseline'), f'{old}.json'); n = load(os.path.join(RUN, 'baseline'), f'{new}.json')
    key = lambda f: (f['rule'], f['target'], f['impact'], f['html'])
    same = o['level'] == n['level'] and sorted(map(key, o['findings'])) == sorted(map(key, n['findings']))
    if not same: unexpected.append(f'[baseline] {new} differs')
    ok += same
print(f'Baselines: {ok}/{len(STEPS)} identical (rule, element, impact, HTML)')

# 6. Regression failure message and its axe result
ok = check('regression', 'failure message', legacy_to_new(read(REF, 'regression-message.txt')), read(RUN, 'regression-message.txt'))
ra, rb = load(REF, 'regression-tests-and-axe.json')['axe']['accueil'], load(RUN, 'regression-tests-and-axe.json')['axe'].get('home', {})
if ra['violations'] != rb.get('violations'): unexpected.append('[regression] axe violations differ'); ok = False
print(f'Regression: {"identical" if ok else "DIFFERENT"} (sheet line by line, axe violations)')

# 7. GitHub summary: the French-site section must equal the reference table (after mapping)
ref_sum = legacy_to_new(read(REF, 'summary.md'), step_ids=True)
run_sum = read(RUN, 'summary.md')
fr = run_sum.split('### Langue du site : Français (fr)')[-1]
ref_rows = sorted(l for l in ref_sum.splitlines() if l.startswith('| ') and '|---' not in l and 'Étape' not in l)
run_rows = sorted(l for l in fr.splitlines() if l.startswith('| ') and '|---' not in l and 'Étape' not in l)
ok = check('github-summary', 'French site table', '\n'.join(ref_rows), '\n'.join(run_rows))
print(f'GitHub summary (French site): {"identical" if ok else "DIFFERENT"}')

# 8. Deck text (slides, tables, charts, notes)
ref_deck = read(REF, 'deck-v0.3.txt').replace('docs/verification-manuelle.md', 'docs/manual-verification.fr.md')
run_deck = read(RUN, 'deck.txt').replace(
    "Dernière ligne : depuis la version 0.1.1, chaque défaut est expliqué en français, pour que toute l'équipe le comprenne. C'est l'objet de la slide suivante.\n", '')
# Slide by slide, matched by title: the slides added or intentionally edited in deck v0.5
# are listed (and the edits printed); every other slide must be identical.
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'pre-arabic', 'tools'))
from deckdiff import compare as deck_compare
ok = deck_compare('fr', ref_deck, run_deck, check)
print(f'Deck (slides, tables, charts, notes): {"identical apart from the intended v0.5 changes" if ok else "DIFFERENT"}')

print('\nAccepted deviations (neutralised above):')
for a in ACCEPTED: print(f'  - {a}')
if unexpected:
    print(f'\nUNEXPECTED deviations: {len(unexpected)}')
    for u in unexpected: print(f'  {u}')
    sys.exit(1)
print('\nUNEXPECTED deviations: 0 — the French version matches the pre-i18n reference.')
