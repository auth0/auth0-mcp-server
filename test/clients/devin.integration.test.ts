import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

vi.mock('../../src/utils/terminal.js');
vi.mock('../../src/utils/logger.js');

import { clients } from '../../src/clients/index.js';
import { MCP_SERVER_NAME } from '../../src/utils/constants.js';

const ENV_KEYS = ['HOME', 'USERPROFILE', 'APPDATA', 'XDG_CONFIG_HOME'] as const;

describe('Devin client (real filesystem)', () => {
  const originalEnv: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> = {};
  let tmpDir: string;

  beforeEach(() => {
    // Keep real I/O inside an isolated temp dir
    tmpDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'auth0-mcp-devin-')));

    for (const key of ENV_KEYS) {
      originalEnv[key] = process.env[key];
    }
    process.env.HOME = tmpDir;
    process.env.USERPROFILE = tmpDir;
    process.env.APPDATA = path.join(tmpDir, 'AppData', 'Roaming');
    delete process.env.XDG_CONFIG_HOME;
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      const value = originalEnv[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('merges the auth0 server into an existing mcp_config.json without clobbering other keys', async () => {
    // Arrange: resolve the path (also creates the dir) and make sure it is sandboxed
    const configPath = clients.devin.getConfigPath();
    expect(configPath.startsWith(tmpDir)).toBe(true);

    const existing = {
      mcpServers: { other: { command: 'foo', args: [] } },
      someOtherKey: true,
    };
    fs.writeFileSync(configPath, JSON.stringify(existing, null, 2));

    // Act
    await clients.devin.configure({ tools: ['*'], readOnly: false });

    // Assert
    const written = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    expect(written.mcpServers[MCP_SERVER_NAME]).toBeDefined();
    expect(written.mcpServers[MCP_SERVER_NAME].command).toBe('npx');
    expect(written.mcpServers.other).toEqual({ command: 'foo', args: [] });
    expect(written.someOtherKey).toBe(true);
  });

  it.skipIf(process.platform === 'win32')(
    'writes to $XDG_CONFIG_HOME/devin/mcp_config.json when XDG_CONFIG_HOME is set',
    async () => {
      // Arrange
      const xdgDir = path.join(tmpDir, 'xdg');
      process.env.XDG_CONFIG_HOME = xdgDir;
      const expectedPath = path.join(xdgDir, 'devin', 'mcp_config.json');
      // Verify the resolved path is sandboxed before any file is written
      expect(clients.devin.getConfigPath()).toBe(expectedPath);
      expect(expectedPath.startsWith(tmpDir)).toBe(true);

      // Act
      await clients.devin.configure({ tools: ['*'], readOnly: false });

      // Assert
      const written = JSON.parse(fs.readFileSync(expectedPath, 'utf-8'));
      expect(written.mcpServers[MCP_SERVER_NAME]).toBeDefined();
      expect(fs.existsSync(path.join(tmpDir, '.config', 'devin', 'mcp_config.json'))).toBe(false);
    }
  );
});
