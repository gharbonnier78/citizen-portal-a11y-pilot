# Slide-by-slide comparison of two deck texts (output of deck-text.py), matched by slide
# title, so that slides added or intentionally changed in a new deck version do not hide
# a change elsewhere. Intended changes are declared from the deck table itself.
import json, re, difflib, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
# Deck v0.5: three new slides (Arabic, manual evaluation, browsers); two edited slides:
# s14 (the rule catalogue now has Arabic) and s19 (five next steps instead of four).
NEW_V05 = ['s20', 's21', 's22']
EDITED_V05 = ['s14', 's19']

def slides(text):
    out = {}
    for block in re.split(r'^## Slide \d+\n', text, flags=re.M)[1:]:
        lines = block.rstrip('\n').split('\n')
        out[lines[0]] = '\n'.join(lines[1:])
    return out

def compare(lang, ref_text, run_text, check):
    deck = json.load(open(os.path.join(ROOT, 'i18n', 'deck', f'{lang}.json'), encoding='utf-8'))
    new_titles = {deck[k]['title'] for k in NEW_V05}
    edited = {deck[k]['title'] for k in EDITED_V05}
    ref, run = slides(ref_text), slides(run_text)
    ok = True
    for title, body in ref.items():
        if title not in run:
            ok = check('deck', f'missing slide "{title}"', 'present', 'missing') and ok
        elif title in edited:
            d = [l for l in difflib.unified_diff(body.splitlines(), run[title].splitlines(), lineterm='', n=0) if l[:1] in '+-' and not l.startswith(('---', '+++'))]
            print(f'  intended change (v0.5) on slide "{title}": {len(d)} line(s)')
            for l in d: print(f'      {l[:160]}')
        else:
            ok = check('deck', f'slide "{title}"', body, run[title]) and ok
    added = [t for t in run if t not in ref]
    for t in added:
        if t not in new_titles: ok = check('deck', f'unexpected new slide "{t}"', '', t) and ok
    order = [t for t in run if t in ref]
    ok = check('deck', 'order of the reference slides', '\n'.join(ref), '\n'.join(order)) and ok
    print(f'  {len(ref)} reference slides, {len(added)} new (v0.5): ' + '; '.join(added))
    return ok
