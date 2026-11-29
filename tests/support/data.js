// Test data per site language: the mocked back-end fixtures and the search terms.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const FIXTURES = path.resolve(import.meta.dirname, '..', '..', 'server', 'fixtures');
export const fixture = (locale, name) => JSON.parse(readFileSync(path.join(FIXTURES, locale, `${name}.json`), 'utf8'));

/** Search term expected to return exactly one service, per language. */
export const SEARCH_TERM = { en: 'birth', fr: 'naissance', ar: 'الازدياد' };

/** Message typed in the contact form, per language. */
export const CONTACT_MESSAGE = { en: 'Hello, I would like to correct my address.', fr: 'Bonjour, je souhaite corriger mon adresse.', ar: 'السلام عليكم، أرغب في تصحيح عنواني.' };
