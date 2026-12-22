import { clients } from '../clients/index.js';
import type { ClientType } from '../clients/types.js';
import { log, logError } from '../utils/logger.js';
import { requestAuthorization } from '../auth/device-auth-flow.js';
import { requestClientCredentialsAuthorization } from '../auth/client-credentials-flow.js';
import { cliOutput, promptForScopeSelection } from '../utils/terminal.js';
import { getAllScopes } from '../utils/scopes.js';
import { Glob } from '../utils/glob.js';
import chalk from 'chalk';
import trackEvent from '../utils/analytics.js';
import type { ClientOptions } from '../utils/types.js';

/**
 * Command options for the init command
 */
export interface InitOptions {
  client: ClientType;
  scopes?: string[];
  tools: string[];
  readOnly?: boolean;
  auth0Domain?: string;
  auth0ClientId?: string;
  auth0ClientSecret?: string;
  interaction?: boolean;
  authOnly?: boolean;
}

/**
 * Resolves scope patterns to actual scope values
 *
 * @param {string[] | undefined} scopePatterns - Scope patterns from command line
 * @returns {Promise<string[]>} - The selected scopes
 */
async function resolveScopes(scopePatterns?: string[]): Promise<string[]> {
  // If no scopes provided, prompt user for selection
  if (!scopePatterns?.length) {
    return promptForScopeSelection();
  }

  const allAvailableScopes = getAllScopes();
  const matchedScopes = new Set<string>();
  const invalidScopes = new Set<string>();

  // Match patterns against available scopes
  for (const pattern of scopePatterns) {
    let foundMatch = false;
    const glob = new Glob(pattern);

    for (const scope of allAvailableScopes) {
      if (glob.matches(scope)) {
        matchedScopes.add(scope);
        foundMatch = true;
      }
    }

    // Track non-wildcard patterns that didn't match anything
    if (!glob.hasWildcards() && !foundMatch) {
      invalidScopes.add(pattern);
    }
  }

  // Handle invalid scopes
  if (invalidScopes.size > 0) {
    const errorMessage = `Error: The following scopes are not valid: ${Array.from(invalidScopes).join(', ')}`;
    logError(errorMessage);
    logError(chalk.yellow(`Valid scopes are: ${allAvailableScopes.join(', ')}`));
    process.exit(1);
  }

  // Handle matched scopes
  const matchedScopesArray = Array.from(matchedScopes);
  if (matchedScopesArray.length === 0) {
    log(chalk.yellow('No scopes matched the provided patterns, proceeding to scope selection.'));
    return promptForScopeSelection();
  }

  return promptForScopeSelection(matchedScopesArray);
}

/**
 * Configures the specified client with options
 *
 * @param {ClientType} clientType - Type of the client to configure
 * @param {InitOptions} options - Configuration options
 */
async function configureClient(clientType: ClientType, options: InitOptions): Promise<void> {
  const manager = clients[clientType];

  if (!manager) {
    logError(`Invalid client type specified: ${clientType}`);
    logError(`Available clients are: ${Object.keys(clients).join(', ')}`);
    process.exit(1);
  }

  log(`Configuring ${manager.displayName} as client...`);

  const clientOptions: ClientOptions = {
    tools: options.tools,
    readOnly: options.readOnly,
  };

  await manager.configure(clientOptions);
}

/**
 * Initializes the Auth0 MCP server with the specified client, tools and scopes.
 *
 * This function orchestrates the complete initialization process by:
 * 1. Resolving and validating requested scopes
 * 2. Obtaining authorization through the device flow
 * 3. Configuring the selected client (Claude, Claude Code, Windsurf, Cursor, Devin, VS Code or Gemini CLI),
 *    unless authOnly is set
 *
 * @param {InitOptions} options - Configuration options including:
 *   - client: The target client type to configure ('claude', 'claude-code', 'windsurf', 'cursor', 'devin', 'vscode' or 'gemini')
 *   - scopes: Optional scope patterns for authorization (will prompt if omitted)
 *   - tools: Tool patterns to enable (e.g., ['auth0_list_*'])
 *   - (no-)interaction: Should the CLI prompt the user to press return to open the browser
 *   - authOnly: Authenticate without writing any client configuration
 *
 * @returns {Promise<void>} A promise that resolves when initialization is complete
 *
 * @throws {Error} If authorization fails or client configuration encounters an error
 *
 * @example
 * // Initialize with Claude client and all tools
 * await init({ client: 'claude', tools: ['*'] });
 *
 * @example
 * // Initialize with Windsurf client and specific tools
 * await init({
 *   client: 'windsurf',
 *   tools: ['auth0_list_*', 'auth0_get_*'],
 *   scopes: ['read:*']
 * });
 */
const init = async (options: InitOptions): Promise<void> => {
  log('Initializing Auth0 MCP server...');
  if (!options.authOnly) {
    log(`Configuring server with selected tools: ${options.tools.join(', ')}`);
    if (options.readOnly) {
      log('Running in read-only mode - only read operations will be available');
    }
  }

  trackEvent.trackInit(options.authOnly ? 'auth-only' : options.client);

  const authenticated = await authenticate(options);

  if (options.authOnly) {
    // Without a client to configure, a failed login must not look like success: the
    // keychain may still hold an older session that `session` would report as valid.
    // The login flows have already printed why it failed (denied, expired, keychain error).
    if (!authenticated) {
      cliOutput(
        `\n${chalk.red('✗')} Login did not complete. Check the error above and run ${chalk.cyan('init --auth-only')} again. Use ${chalk.cyan('npx @auth0/auth0-mcp-server session')} to see what the keychain holds.\n`
      );
      process.exit(1);
      return;
    }

    // Leave client configs untouched: configureClient() replaces the whole server entry
    // with one built from this run's flags, which would drop an earlier --tools or --read-only.
    if (options.readOnly || !isDefaultToolSelection(options.tools)) {
      cliOutput(
        `${chalk.yellow('!')} --read-only and --tools only apply to the client configuration and are ignored with --auth-only.\n`
      );
    }
    cliOutput(
      `\n${chalk.green('✓')} Credentials stored in the keychain. Skipped client configuration (--auth-only). Run ${chalk.cyan('npx @auth0/auth0-mcp-server session')} to confirm the session, then reconnect the Auth0 MCP server in your client.\n`
    );
    return;
  }

  // Configure the requested client
  await configureClient(options.client, options);

  // A failed login still configures the client, as before, but must not look like a clean
  // setup: the keychain may hold no session, or an older one.
  if (!authenticated) {
    cliOutput(
      `\n${chalk.yellow('!')} Login did not complete, but the client was configured. Check the error above and run ${chalk.cyan('npx @auth0/auth0-mcp-server init --auth-only')} to log in again.\n`
    );
  }
};

/**
 * Authenticates with client credentials when all three are provided (Private Cloud),
 * otherwise with the device authorization flow.
 *
 * @param {InitOptions} options - Command options
 * @returns {Promise<boolean>} - true if a token was obtained and stored in the keychain
 */
async function authenticate(options: InitOptions): Promise<boolean> {
  const { auth0Domain, auth0ClientId, auth0ClientSecret } = options;

  if (auth0Domain && auth0ClientId && auth0ClientSecret) {
    // Client credentials flow for Private Cloud
    log('Using client credentials flow for authentication');

    return requestClientCredentialsAuthorization({
      auth0Domain: auth0Domain,
      auth0ClientId: auth0ClientId,
      auth0ClientSecret: auth0ClientSecret,
    });
  }

  // Device authorization flow for public cloud
  log('Using device authorization flow for authentication');

  // Handle scope resolution
  const selectedScopes = await resolveScopes(options.scopes);

  return requestAuthorization(selectedScopes, options.interaction);
}

function isDefaultToolSelection(tools: string[]): boolean {
  return tools.length === 0 || (tools.length === 1 && tools[0] === '*');
}

export default init;
