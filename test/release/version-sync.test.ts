import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const readText = (file: string): string => readFileSync(`${root}${file}`, 'utf8');
const readJson = (file: string) => JSON.parse(readText(file));

const pkg = readJson('package.json');

const PLUGIN_DIR = 'plugins/auth0-mcp-server';
const PLUGIN_MANIFEST = `${PLUGIN_DIR}/.claude-plugin/plugin.json`;

// Matches a pinned package reference such as `@auth0/auth0-mcp-server@0.1.0-beta.19`.
const pinnedPackagePattern = new RegExp(
  `${pkg.name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}@([^\\s"'\`]+)`,
  'g'
);

// Repo-relative paths with forward slashes on every OS, to match the .shiprc keys.
const listFiles = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    return entry.isDirectory() ? listFiles(path) : [path];
  });

// Every file in the plugin that pins the npm package, as a repo-relative path.
const pinnedPluginFiles = listFiles(PLUGIN_DIR)
  .filter((file) => !file.endsWith('.png'))
  .filter((file) => readText(file).includes(`${pkg.name}@`));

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

  it('keeps the Claude Code plugin version in sync with package.json', () => {
    expect(readJson(PLUGIN_MANIFEST).version).toBe(pkg.version);
  });

  it('pins the npm package to the current version everywhere in the Claude Code plugin', () => {
    expect(pinnedPluginFiles).toContain(PLUGIN_MANIFEST);

    for (const file of pinnedPluginFiles) {
      const versions = [...readText(file).matchAll(pinnedPackagePattern)].map((m) => m[1]);
      expect(versions.length, file).toBeGreaterThan(0);
      for (const version of versions) {
        expect(version, file).toBe(pkg.version);
      }
    }
  });

  it('never launches the plugin MCP server unpinned', () => {
    const { mcpServers } = readJson(PLUGIN_MANIFEST);

    for (const server of Object.values(mcpServers) as { args: string[] }[]) {
      expect(server.args).toContain(`${pkg.name}@${pkg.version}`);
      expect(server.args).not.toContain(pkg.name);
    }
  });

  it('lists the plugin in the marketplace under the same name', () => {
    const marketplace = readJson('.claude-plugin/marketplace.json');
    const entry = marketplace.plugins.find(
      (p: { source: string }) => p.source === `./${PLUGIN_DIR}`
    );

    expect(entry?.name).toBe(readJson(PLUGIN_MANIFEST).name);
  });

  it('lists every version-bearing file in .shiprc so releases bump them', () => {
    const { files } = readJson('.shiprc');

    expect(Object.keys(files)).toEqual(
      expect.arrayContaining(['.version', 'server.json', 'manifest.json', ...pinnedPluginFiles])
    );
  });
});
