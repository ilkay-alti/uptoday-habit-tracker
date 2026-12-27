import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const rootDir = process.cwd();

function readJson(relPath: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(rootDir, relPath), 'utf8')) as Record<string, unknown>;
}

describe('react runtime dependency parity', () => {
  it('declares react, react-dom, and react-native explicitly in package.json', () => {
    const pkg = readJson('package.json');
    const deps = (pkg.dependencies ?? {}) as Record<string, string>;

    expect(typeof deps.react).toBe('string');
    expect(typeof deps['react-dom']).toBe('string');
    expect(typeof deps['react-native']).toBe('string');
    expect(deps.react).toBe(deps['react-dom']);
  });

  it('installs identical react and react-dom versions in node_modules', () => {
    const reactPkg = readJson('node_modules/react/package.json');
    const reactDomPkg = readJson('node_modules/react-dom/package.json');

    expect(reactPkg.version).toBeDefined();
    expect(reactPkg.version).toBe(reactDomPkg.version);
  });
});
