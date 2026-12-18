import chalk from 'chalk';
import { cliOutput } from '../utils/terminal.js';
import { log, logError } from '../utils/logger.js';
import { storeSession } from './store-session.js';
import { getAuthenticationClient } from '../utils/auth0-client.js';

/**
 * Interface for client credentials configuration
 */
export interface ClientCredentialsConfig {
  auth0Domain: string;
  auth0ClientId: string;
  auth0ClientSecret: string;
  audience?: string;
  scopes?: string[];
}

/**
 * Request authorization using client credentials flow
 *
 * This method is primarily designed for Private Cloud users who cannot use the
 * device authorization flow. It uses client credentials flow to obtain an access token.
 *
 * @param {ClientCredentialsConfig} config - Configuration for client credentials flow
 * @returns {Promise<boolean>} - true if the token was obtained and stored in the keychain
 */
export async function requestClientCredentialsAuthorization(
  config: ClientCredentialsConfig
): Promise<boolean> {
  log('Initiating client credentials flow authentication...');

  try {
    // Auth client
    const authClient = await getAuthenticationClient(
      config.auth0Domain,
      config.auth0ClientId,
      config.auth0ClientSecret
    );

    // Set audience if provided, otherwise use a default based on the domain
    const audience = config.audience || `https://${config.auth0Domain}/api/v2/`;

    // Make the token request
    const {
      data: { access_token, expires_in },
    } = await authClient.oauth.clientCredentialsGrant({
      audience,
    });

    const tokenSet = { access_token, expires_in };

    // Store the token information
    if (!(await storeTokenInfo(tokenSet, config.auth0Domain))) {
      cliOutput(
        `\n${chalk.red('✗')} Authenticated to ${chalk.blue(config.auth0Domain)}, but the token could not be saved to the keychain.\n`
      );
      return false;
    }

    cliOutput(
      `\n${chalk.green('✓')} Successfully authenticated to ${chalk.blue(config.auth0Domain)} using client credentials.\n`
    );
    return true;
  } catch (error) {
    logError('Client credentials authentication error:', error);
    cliOutput(`\n${chalk.red('✗')} Failed to authenticate with client credentials.\n`);
    process.exit(1);
    return false;
  }
}

/**
 * Store token information from client credentials flow
 *
 * @param {any} tokenSet - Token response from the server
 * @param {string} domain - The domain used for authentication
 * @returns {Promise<boolean>} - true if the session was stored
 */
function storeTokenInfo(tokenSet: any, domain: string): Promise<boolean> {
  // For client credentials flow, we use the provided domain directly,
  // as the token may not contain tenant information in the same format as device flow
  return storeSession({
    accessToken: tokenSet.access_token,
    domain,
    refreshToken: tokenSet.refresh_token,
    expiresIn: tokenSet.expires_in,
  });
}
