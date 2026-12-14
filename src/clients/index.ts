/**
 * MCP client exports for configuration management.
 *
 * Provides initialized client manager instances for supported applications.
 *
 * @module clients
 */

// Import client classes
import { ClaudeClientManager } from './claude.js';
import { ClaudeCodeClientManager } from './claude-code.js';
import { CursorClientManager } from './cursor.js';
import { WindsurfClientManager } from './windsurf.js';
import { DevinClientManager } from './devin.js';
import { VSCodeClientManager } from './vscode.js';
import { GeminiClientManager } from './gemini.js';

// Create client manager instances
const claude = new ClaudeClientManager();
const claudeCode = new ClaudeCodeClientManager();
const cursor = new CursorClientManager();
const windsurf = new WindsurfClientManager();
const devin = new DevinClientManager();
const vscode = new VSCodeClientManager();
const gemini = new GeminiClientManager();

/**
 * Namespace object containing initialized client managers.
 *
 * Each property corresponds to a supported client application.
 *
 * @property {ClaudeClientManager} claude - Manager for Claude Desktop.
 * @property {ClaudeCodeClientManager} 'claude-code' - Manager for the Claude Code CLI.
 * @property {CursorClientManager} cursor - Manager for Cursor code editor.
 * @property {WindsurfClientManager} windsurf - Manager for Windsurf editor.
 * @property {DevinClientManager} devin - Manager for Devin (CLI and Desktop).
 * @property {VSCodeClientManager} vscode - Manager for Visual Studio Code.
 * @property {GeminiClientManager} gemini - Manager for the Gemini CLI.
 *
 * @see {@link https://claude.ai/download | Claude Desktop}
 * @see {@link https://claude.ai/download | Claude Code}
 * @see {@link https://www.cursor.com/ | Cursor Code Editor}
 * @see {@link https://windsurf.com/editor | Windsurf Editor}
 * @see {@link https://docs.devin.ai/cli/extensibility/mcp/configuration | Devin CLI MCP Configuration}
 * @see {@link https://code.visualstudio.com/ | Visual Studio Code}
 * @see {@link https://geminicli.com/docs/ | Gemini CLI Docs}
 */
export const clients = {
  claude,
  'claude-code': claudeCode,
  cursor,
  windsurf,
  devin,
  vscode,
  gemini,
};

// Export types
export type { ClientType, ClientManager, ClientConfig, ServerConfig } from './types.js';
