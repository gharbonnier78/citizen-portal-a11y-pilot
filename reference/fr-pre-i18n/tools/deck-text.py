# Extracts the text of a .pptx in a stable, comparable form: per slide, every text frame,
# table cell, chart title / series / categories, and the speaker notes.
# Usage: python3 deck-text.py <deck.pptx> > deck.txt
import sys
from pptx import Presentation

def shape_text(shape, out):
    if shape.has_text_frame:
        for p in shape.text_frame.paragraphs:
            t = ''.join(r.text for r in p.runs).strip()
            if t: out.append(t)
    if getattr(shape, 'has_table', False) and shape.has_table:
        for row in shape.table.rows:
            out.append(' | '.join(c.text.strip() for c in row.cells))
    if getattr(shape, 'has_chart', False) and shape.has_chart:
        ch = shape.chart
        if ch.has_title: out.append('chart: ' + ch.chart_title.text_frame.text.strip())
        out.append('categories: ' + ' | '.join(str(c) for c in ch.plots[0].categories))
        out.append('series: ' + ' | '.join(f'{s.name}={list(s.values)}' for p in ch.plots for s in p.series))
    if shape.shape_type == 6:  # group
        for s in shape.shapes: shape_text(s, out)

prs = Presentation(sys.argv[1])
for i, slide in enumerate(prs.slides, 1):
    out = [f'## Slide {i}']
    for shape in slide.shapes: shape_text(shape, out)
    if slide.has_notes_slide:
        out.append('-- notes --')
        out += [l for l in slide.notes_slide.notes_text_frame.text.splitlines() if l.strip()]
    print('\n'.join(out) + '\n')
