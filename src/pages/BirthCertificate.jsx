import { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import { useT, useHref } from '../i18n.jsx';
import ZoneBadge from '../components/ZoneBadge.jsx';

const STEPS = ['bc.steps.identity', 'bc.steps.contact', 'bc.steps.review'];

const FIELDS = {
  0: [
    { id: 'lastName', label: 'bc.field.lastName', autoComplete: 'family-name' },
    { id: 'firstName', label: 'bc.field.firstName', autoComplete: 'given-name' },
    { id: 'birthDate', label: 'bc.field.birthDate', hint: 'bc.field.birthDate.hint', autoComplete: 'bday', pattern: /^\d{2}\/\d{2}\/\d{4}$/ },
    { id: 'birthPlace', label: 'bc.field.birthPlace' },
  ],
  1: [
    { id: 'email', label: 'bc.field.email', type: 'email', autoComplete: 'email', pattern: /^[^@\s]+@[^@\s]+\.[^@\s]+$/ },
    { id: 'address', label: 'bc.field.address', autoComplete: 'street-address' },
  ],
};

function validate(step, values, t) {
  const errors = {};
  for (const f of FIELDS[step] ?? []) {
    const v = (values[f.id] ?? '').trim();
    if (!v) errors[f.id] = t('bc.errors.required', { label: t(f.label) });
    else if (f.pattern && !f.pattern.test(v)) errors[f.id] = t('bc.errors.format', { label: t(f.label), hint: f.hint ? t(f.hint) : '' }).trim();
  }
  return errors;
}

export default function BirthCertificate() {
  const t = useT();
  const href = useHref();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ type: 'full-copy' });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const title = result ? t('bc.done.title') : t('bc.title', { step: step + 1, total: STEPS.length, name: t(STEPS[step]) });
  const h1 = usePage(title);
  const summaryRef = useRef(null);
  const errorList = Object.entries(errors);

  useEffect(() => { if (errorList.length) summaryRef.current?.focus(); }, [errors]);

  const set = (id) => (e) => setValues((v) => ({ ...v, [id]: e.target.value }));

  async function next(e) {
    e.preventDefault();
    const errs = validate(step, values, t);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    setResult(await api('/requests', { method: 'POST', body: values }));
  }

  if (result) {
    return (
      <>
        <h1 ref={h1} tabIndex={-1}>{t('bc.done.heading')}</h1>
        <ZoneBadge level="AA" />
        <div className="success" role="status">
          <p>{t('bc.done.reference', { reference: <strong data-testid="reference" key="ref">{result.reference}</strong> })}</p>
          <p>{t('bc.done.delay', { days: result.delayDays })}</p>
        </div>
        <p><Link to={href()}>{t('bc.done.home')}</Link></p>
      </>
    );
  }

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{title}</h1>
      <ZoneBadge level="AA" />
      <nav aria-label={t('bc.stepsNav')}>
        <ol className="stepper">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? 'step' : undefined}>
              {t('bc.stepItem', { number: i + 1, name: t(s) })}{i < step && <span className="visually-hidden"> {t('bc.stepDone')}</span>}
            </li>
          ))}
        </ol>
      </nav>

      {errorList.length > 0 && (
        <div className="error-summary" ref={summaryRef} tabIndex={-1} aria-labelledby="error-summary-title">
          <h2 id="error-summary-title">{t('bc.errors.heading', { count: errorList.length })}</h2>
          <ul>
            {errorList.map(([id, msg]) => <li key={id}><a href={`#${id}`}>{msg}</a></li>)}
          </ul>
        </div>
      )}

      <form onSubmit={next} noValidate>
        {step === 0 && (
          <fieldset>
            <legend>{t('bc.type.legend')}</legend>
            {[['full-copy', 'bc.type.full'], ['extract', 'bc.type.extract']].map(([v, l]) => (
              <div key={v}>
                <input type="radio" id={`type-${v}`} name="type" value={v} checked={values.type === v} onChange={set('type')} />
                <label htmlFor={`type-${v}`}>{t(l)}</label>
              </div>
            ))}
          </fieldset>
        )}
        {step < 2 && FIELDS[step].map((f) => (
          <div className="field" key={f.id}>
            <label htmlFor={f.id}>{t(f.label)} <span aria-hidden="true">{t('bc.field.requiredMark')}</span><span className="visually-hidden">{t('bc.field.required')}</span></label>
            {f.hint && <span className="hint" id={`${f.id}-hint`}>{t(f.hint)}</span>}
            {errors[f.id] && <span className="error-text" id={`${f.id}-error`}>{errors[f.id]}</span>}
            <input
              id={f.id} name={f.id} type={f.type ?? 'text'} autoComplete={f.autoComplete}
              value={values[f.id] ?? ''} onChange={set(f.id)} required
              aria-invalid={errors[f.id] ? 'true' : undefined}
              aria-describedby={[f.hint && `${f.id}-hint`, errors[f.id] && `${f.id}-error`].filter(Boolean).join(' ') || undefined}
            />
          </div>
        ))}
        {step === 2 && (
          <>
            <h2>{t('bc.review.heading')}</h2>
            <dl>
              {[...FIELDS[0], ...FIELDS[1]].map((f) => (
                <div key={f.id}><dt>{t(f.label)}</dt><dd>{values[f.id]}</dd></div>
              ))}
            </dl>
          </>
        )}
        <div className="actions">
          {step > 0 && <button type="button" className="secondary" onClick={() => { setErrors({}); setStep(step - 1); }}>{t('bc.action.previous')}</button>}
          <button type="submit">{step === 2 ? t('bc.action.submit') : t('bc.action.continue')}</button>
        </div>
      </form>
    </>
  );
}
