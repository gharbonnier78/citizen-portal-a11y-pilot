# Normalises an allure-results directory: tests, steps, statuses, summaries, axe results per step.
# Usage: python3 extract-allure.py <allure-results-dir> <output.json>
import json, glob, os, sys
src = sys.argv[1]; out = {'tests': {}, 'axe': {}, 'synth': {}, 'attachments': {}}
for f in glob.glob(os.path.join(src, '*-result.json')):
    d = json.load(open(f))
    steps = []
    def walk(node, depth=0):
        for a in node.get('attachments', []):
            name = a['name']; path = os.path.join(src, a['source'])
            out['attachments'].setdefault(d['name'], []).append(name)
            if name.endswith('-axe.json'):
                j = json.load(open(path)); step = name[5:-9]
                out['axe'][step] = {
                    'passes': sorted(r['id'] for r in j['passes']),
                    'violations': sorted((v['id'], ' >> '.join(sum([t if isinstance(t, list) else [t] for t in n['target']], []))) for v in j['violations'] for n in v['nodes']),
                    'incomplete': sorted((v['id'], ' >> '.join(sum([t if isinstance(t, list) else [t] for t in n['target']], []))) for v in j['incomplete'] for n in v['nodes']),
                }
            if name.endswith('-synthese.md') or name.endswith('-summary.md'):
                out['synth'][name] = open(path).read()
        for s in node.get('steps', []):
            steps.append(('  ' * depth) + s['name'] + ' [' + s.get('status', '?') + ']'); walk(s, depth + 1)
    walk(d)
    out['tests'][d['name']] = {'status': d['status'], 'steps': steps, 'labels': sorted({(l['name'], l['value']) for l in d.get('labels', []) if l['name'] in ('epic','feature','story','severity','tag','wcag_level')})}
json.dump(out, open(sys.argv[2], 'w'), indent=1, ensure_ascii=False, default=list)
print(len(out['tests']), 'tests ·', len(out['axe']), 'étapes axe ·', len(out['synth']), 'synthèses')
