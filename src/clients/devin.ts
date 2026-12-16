import * as path from 'path';
import * as os from 'os';
import { BaseClientManager } from './base.js';
import { getPlatformPath, ensureDir } from './utils.js';

/**
 * Client manager implementation for Devin (CLI and Desktop).
 *
 * Writes the user-scope `mcp_config.json` in the Devin config directory. This
 * file is read by the Devin CLI (v3000.3 or later) and by Devin Desktop, where
 * it is the file opened by Cascade's "Open MCP config file" action.
 *
 * Note: `~/.codeium/windsurf/mcp_config.json` is a separate file, used only by
 * Devin Desktop's MCP discovery when the windsurf source is enabled. It is not
 * written by this manager.
 *
 * @see {@link https://docs.devin.ai/cli/extensibility/mcp/configuration | Devin CLI MCP Configuration}
 * @see {@link https://docs.devin.ai/windsurf/plugins/cascade/mcp | Devin Desktop (Cascade) MCP}
 */
export class DevinClientManager extends BaseClientManager {
  constructor() {
    super({
      clientType: 'devin',
      displayName: 'Devin',
    });
  }

  /**
   * Returns the path to the Devin MCP configuration file (user scope).
   *
   * Resolves the platform-specific configuration directory,
   * ensures the directory exists on disk, and constructs the full path
   * to the MCP configuration file.
   *
   * On macOS and Linux the directory is `$XDG_CONFIG_HOME/devin` when
   * `XDG_CONFIG_HOME` is set to an absolute path, otherwise `~/.config/devin`.
   * On Windows it is `%APPDATA%\devin`.
   *
   * @returns The absolute path to the configuration file.
   */
  getConfigPath(): string {
    const xdgConfigHome = process.env.XDG_CONFIG_HOME;
    const baseDir =
      xdgConfigHome && path.isAbsolute(xdgConfigHome)
        ? xdgConfigHome
        : path.join(os.homedir(), '.config');
    const unixConfigDir = path.join(baseDir, 'devin');

    const configDir = getPlatformPath({
      darwin: unixConfigDir,
      win32: path.join('{APPDATA}', 'devin'),
      linux: unixConfigDir,
    });

    ensureDir(configDir);
    return path.join(configDir, 'mcp_config.json');
  }
}
