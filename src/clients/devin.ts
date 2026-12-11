import * as path from 'path';
import * as os from 'os';
import { BaseClientManager } from './base.js';
import { getPlatformPath, ensureDir } from './utils.js';

/**
 * Client manager implementation for the Devin CLI.
 *
 * Responsible for configuring and managing the MCP server integration
 * for the Devin CLI application.
 *
 * Note: this is distinct from Devin Desktop (the Cognition-renamed Windsurf
 * editor), which is already covered by {@link WindsurfClientManager} and
 * still reads its MCP config from the legacy `.codeium/windsurf` path.
 *
 * @see {@link https://docs.devin.ai/cli/extensibility/mcp/configuration | Devin CLI MCP Configuration}
 */
export class DevinClientManager extends BaseClientManager {
  constructor() {
    super({
      clientType: 'devin',
      displayName: 'Devin CLI',
    });
  }

  /**
   * Returns the path to the Devin CLI configuration file (user scope).
   *
   * Resolves the platform-specific configuration directory,
   * ensures the directory exists on disk, and constructs the full path
   * to the MCP configuration file.
   *
   * @returns The absolute path to the configuration file.
   */
  getConfigPath(): string {
    const configDir = getPlatformPath({
      darwin: path.join(os.homedir(), '.config', 'devin'),
      win32: path.join('{APPDATA}', 'devin'),
      linux: path.join(os.homedir(), '.config', 'devin'),
    });

    ensureDir(configDir);
    return path.join(configDir, 'mcp_config.json');
  }
}
