import { keychain } from '../utils/keychain.js';
import { log } from '../utils/logger.js';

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
 * write fails, every item is cleared, so the keychain never pairs the new token with the
 * previous session's domain, expiry or refresh token.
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
  await keychain.clearAll();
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
  }

  if (tokens.expiresIn) {
    const expiresAt = Date.now() + tokens.expiresIn * 1000;
    if (!(await keychain.setTokenExpiresAt(expiresAt))) {
      return false;
    }
    log(`Token expires at: ${new Date(expiresAt).toISOString()}`);
  }

  return true;
}
