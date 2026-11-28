import { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import ZoneBadge from '../components/ZoneBadge.jsx';

const STEPS = ['Identité', 'Coordonnées', 'Vérification'];

const FIELDS = {
  0: [
    { id: 'lastName', label: 'Nom de naissance', autoComplete: 'family-name' },
    { id: 'firstName', label: 'Prénom(s)', autoComplete: 'given-name' },
    { id: 'birthDate', label: 'Date de naissance', hint: 'Format : JJ/MM/AAAA, par exemple 12/03/1984', autoComplete: 'bday', pattern: /^\d{2}\/\d{2}\/\d{4}$/ },
    { id: 'birthPlace', label: 'Commune de naissance' },
  ],
  1: [
    { id: 'email', label: 'Adresse électronique', type: 'email', autoComplete: 'email', pattern: /^[^@\s]+@[^@\s]+\.[^@\s]+$/ },
    { id: 'address', label: 'Adresse postale de réception', autoComplete: 'street-address' },
  ],
};

function validate(step, values) {
  const errors = {};
  for (const f of FIELDS[step] ?? []) {
    const v = (values[f.id] ?? '').trim();
    if (!v) errors[f.id] = `Le champ « ${f.label} » est obligatoire.`;
    else if (f.pattern && !f.pattern.test(v)) errors[f.id] = `Le champ « ${f.label} » n'a pas le bon format. ${f.hint ?? ''}`.trim();
  }
  return errors;
}

export default function BirthCertificate() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ type: 'copie-integrale' });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const title = result ? 'Demande envoyée' : `Demande d'acte de naissance — étape ${step + 1} sur ${STEPS.length} : ${STEPS[step]}`;
  const h1 = usePage(title);
  const summaryRef = useRef(null);
  const errorList = Object.entries(errors);

  useEffect(() => { if (errorList.length) summaryRef.current?.focus(); }, [errors]);

  const set = (id) => (e) => setValues((v) => ({ ...v, [id]: e.target.value }));

  async function next(e) {
    e.preventDefault();
    const errs = validate(step, values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    setResult(await api('/requests', { method: 'POST', body: values }));
  }

  if (result) {
    return (
      <>
        <h1 ref={h1} tabIndex={-1}>Votre demande a bien été envoyée</h1>
        <ZoneBadge level="AA" />
        <div className="success" role="status">
          <p>Numéro de suivi : <strong data-testid="reference">{result.reference}</strong></p>
          <p>Délai estimé : {result.delay}.</p>
        </div>
        <p><Link to="/">Revenir à l'accueil</Link></p>
      </>
    );
  }

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{title}</h1>
      <ZoneBadge level="AA" />
      <nav aria-label="Étapes de la démarche">
        <ol className="stepper">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? 'step' : undefined}>
              {i + 1}. {s}{i < step && <span className="visually-hidden"> (terminée)</span>}
            </li>
          ))}
        </ol>
      </nav>

      {errorList.length > 0 && (
        <div className="error-summary" ref={summaryRef} tabIndex={-1} aria-labelledby="error-summary-title">
          <h2 id="error-summary-title">{errorList.length} erreur(s) à corriger</h2>
          <ul>
            {errorList.map(([id, msg]) => <li key={id}><a href={`#${id}`}>{msg}</a></li>)}
          </ul>
        </div>
      )}

      <form onSubmit={next} noValidate>
        {step === 0 && (
          <fieldset>
            <legend>Type d'acte demandé</legend>
            {[['copie-integrale', 'Copie intégrale'], ['extrait-filiation', 'Extrait avec filiation']].map(([v, l]) => (
              <div key={v}>
                <input type="radio" id={`type-${v}`} name="type" value={v} checked={values.type === v} onChange={set('type')} />
                <label htmlFor={`type-${v}`}>{l}</label>
              </div>
            ))}
          </fieldset>
        )}
        {step < 2 && FIELDS[step].map((f) => (
          <div className="field" key={f.id}>
            <label htmlFor={f.id}>{f.label} <span aria-hidden="true">*</span><span className="visually-hidden">(obligatoire)</span></label>
            {f.hint && <span className="hint" id={`${f.id}-hint`}>{f.hint}</span>}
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
            <h2>Vérifiez vos informations</h2>
            <dl>
              {[...FIELDS[0], ...FIELDS[1]].map((f) => (
                <div key={f.id}><dt>{f.label}</dt><dd>{values[f.id]}</dd></div>
              ))}
            </dl>
          </>
        )}
        <div className="actions">
          {step > 0 && <button type="button" className="secondary" onClick={() => { setErrors({}); setStep(step - 1); }}>Étape précédente</button>}
          <button type="submit">{step === 2 ? 'Envoyer ma demande' : 'Continuer'}</button>
        </div>
      </form>
    </>
  );
}
