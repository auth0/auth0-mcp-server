import { keychain, KeychainItem } from '../utils/keychain.js';
import { log, logError } from '../utils/logger.js';

/**
 * Tokens from a successful login, as stored in the keychain
 */
export interface SessionTokens {
  accessToken: string;
  domain: string;
  refreshToken?: string;
  /** Lifetime of the access token in seconds */
  expiresIn?: number;
}

/**
 * Stores a new session in the keychain, replacing the previous one.
 *
 * The access token is written first. If that write fails, nothing has changed. If a later
 * write fails, every item is cleared. A previous refresh token and expiry are removed when the
 * new login returns none, so the new token is never paired with another session's domain,
 * refresh token or expiry.
 *
 * @param {SessionTokens} tokens - Tokens from the login
 * @returns {Promise<boolean>} - true if every item was stored
 */
export async function storeSession(tokens: SessionTokens): Promise<boolean> {
  if (!(await keychain.setToken(tokens.accessToken))) {
    return false;
  }

  if (await storeRemainingItems(tokens)) {
    return true;
  }

  log('Could not store the full session in the keychain; clearing it');
  const results = await keychain.clearAll();

  // An item that was not there reports success: false without an error, so only count errors.
  const stuck = results.filter((result) => result.error).map((result) => result.item);
  if (stuck.length > 0) {
    logError(
      `Could not remove ${stuck.join(', ')} from the keychain. It may hold a new access token next to an older session. Run npx @auth0/auth0-mcp-server logout to clear it.`
    );
  }

  return false;
}

async function storeRemainingItems(tokens: SessionTokens): Promise<boolean> {
  if (!(await keychain.setDomain(tokens.domain))) {
    return false;
  }

  if (tokens.refreshToken) {
    if (!(await keychain.setRefreshToken(tokens.refreshToken))) {
      return false;
    }
    log('Refresh token stored in keychain');
  } else {
    // Best effort: delete() also reports false when there was nothing to remove.
    await keychain.delete(KeychainItem.REFRESH_TOKEN);
  }

  if (tokens.expiresIn) {
    const expiresAt = Date.now() + tokens.expiresIn * 1000;
    if (!(await keychain.setTokenExpiresAt(expiresAt))) {
      return false;
    }
    log(`Token expires at: ${new Date(expiresAt).toISOString()}`);
  } else {
    // Best effort, like the refresh token above. Without a lifetime the new token must not
    // inherit the previous expiry; a missing expiry reads as expired, which fails closed.
    await keychain.delete(KeychainItem.TOKEN_EXPIRES_AT);
  }

  return true;
}
