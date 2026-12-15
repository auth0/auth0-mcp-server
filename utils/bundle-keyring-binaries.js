#!/usr/bin/env node

/**
 * Install every platform binary of @napi-rs/keyring before packing the MCPB bundle.
 *
 * npm installs only the binary for the machine running `npm install`, so a bundle
 * packed on macOS would otherwise ship without the Windows and Linux binaries and
 * lose keychain access there. Versions come from the installed package's
 * optionalDependencies so each binary matches the JavaScript loader it ships with.
 *
 * Usage: node utils/bundle-keyring-binaries.js (run by `npm run build:mcpb`)
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const keyringPackageJson = path.join(REPO_ROOT, 'node_modules/@napi-rs/keyring/package.json');

const { optionalDependencies = {} } = JSON.parse(fs.readFileSync(keyringPackageJson, 'utf8'));
const specs = Object.entries(optionalDependencies).map(([name, version]) => `${name}@${version}`);

if (specs.length === 0) {
  throw new Error(`No platform binaries listed in ${keyringPackageJson}`);
}

// --force: install binaries for other OSes/CPUs. --ignore-scripts: none of them need any.
execFileSync(
  'npm',
  ['install', '--no-save', '--force', '--omit=dev', '--ignore-scripts', ...specs],
  { cwd: REPO_ROOT, stdio: 'inherit' }
);
