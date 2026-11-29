// Single source of the version shown to people (site footer, /api/health) and recorded
// in the reports, so that a manual evaluation and an automated run can be matched to
// the same build. Deterministic: no build date, only the version and the commit.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

function commit() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try { return execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'n/a'; }
}

export const BUILD = { version: pkg.version, commit: commit() };

/** Exact installed version of a dependency (read from node_modules, not from the declared range). */
export function installedVersion(name) {
  const file = path.join(ROOT, 'node_modules', name, 'package.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).version : 'n/a';
}

/** Libraries whose version can change a result: application, test tooling, reports. */
export const LIBRARIES = [
  'react', 'react-dom', 'react-router-dom', 'react-intl', 'vite', 'express',
  '@playwright/test', 'axe-core', '@axe-core/playwright', 'allure-playwright', 'allure',
  '@lhci/cli', 'eslint', 'eslint-plugin-jsx-a11y',
];

/** Operating system: distribution name when available, kernel, architecture, CI runner image. */
export function operatingSystem() {
  let name = `${os.type()} ${os.release()}`;
  if (os.platform() === 'linux' && existsSync('/etc/os-release')) {
    const m = readFileSync('/etc/os-release', 'utf8').match(/^PRETTY_NAME="?([^"\n]+)"?/m);
    if (m) name = `${m[1]} (Linux ${os.release()})`;
  } else if (os.platform() === 'darwin' || os.platform() === 'win32') {
    name = `${os.version()} ${os.release()}`;
  }
  const runner = process.env.ImageOS ? `, GitHub runner ${process.env.ImageOS} ${process.env.ImageVersion ?? ''}`.trimEnd() : '';
  const codespace = process.env.CODESPACES ? ', GitHub Codespaces' : '';
  return `${name}, ${os.arch()}${runner}${codespace}`;
}
