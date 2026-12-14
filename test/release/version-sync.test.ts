import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const readText = (file: string): string => readFileSync(`${root}${file}`, 'utf8');
const readJson = (file: string) => JSON.parse(readText(file));

const pkg = readJson('package.json');

describe('release version sync', () => {
  it('keeps .version in sync with package.json', () => {
    expect(readText('.version').trim().replace(/^v/, '')).toBe(pkg.version);
  });

  it('keeps manifest.json (MCPB bundle) in sync with package.json', () => {
    expect(readJson('manifest.json').version).toBe(pkg.version);
  });

  it('keeps server.json (MCP Registry) in sync with package.json', () => {
    const server = readJson('server.json');
    const npmPackage = server.packages.find(
      (p: { registryType: string; identifier: string }) =>
        p.registryType === 'npm' && p.identifier === pkg.name
    );

    expect(server.version).toBe(pkg.version);
    expect(npmPackage?.version).toBe(pkg.version);
  });

  it('lists every version-bearing file in .shiprc so releases bump them', () => {
    const { files } = readJson('.shiprc');

    expect(Object.keys(files)).toEqual(
      expect.arrayContaining(['.version', 'server.json', 'manifest.json'])
    );
  });
});
