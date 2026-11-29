// Target WCAG level → axe-core tags executed.
// A level includes the lower levels (AA ⊃ A, AAA ⊃ AA).
const A = ['wcag2a', 'wcag21a', 'wcag22a'];
const AA = [...A, 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const AAA = [...AA, 'wcag2aaa', 'wcag21aaa', 'wcag22aaa'];

export const LEVEL_TAGS = { A, AA, AAA };
