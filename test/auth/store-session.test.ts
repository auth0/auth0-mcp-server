import { beforeEach, describe, expect, it, vi } from 'vitest';
import { storeSession } from '../../src/auth/store-session';
import { keychain } from '../../src/utils/keychain';
import { logError } from '../../src/utils/logger';

vi.mock('../../src/utils/logger', () => ({
  log: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('../../src/utils/keychain', async (importOriginal) => ({
  KeychainItem: (await importOriginal<typeof import('../../src/utils/keychain')>()).KeychainItem,
  keychain: {
    setToken: vi.fn(),
    setDomain: vi.fn(),
    setRefreshToken: vi.fn(),
    setTokenExpiresAt: vi.fn(),
    delete: vi.fn(),
    clearAll: vi.fn(),
  },
}));

type WriteMethod = 'setToken' | 'setDomain' | 'setRefreshToken' | 'setTokenExpiresAt';

describe('storeSession', () => {
  const tokens = {
    accessToken: 'new-access-token',
    domain: 'tenant.auth0.com',
    refreshToken: 'new-refresh-token',
    expiresIn: 86400,
  };

  const callOrder = (method: WriteMethod) =>
    vi.mocked(keychain[method]).mock.invocationCallOrder[0];

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(keychain.setToken).mockResolvedValue(true);
    vi.mocked(keychain.setDomain).mockResolvedValue(true);
    vi.mocked(keychain.setRefreshToken).mockResolvedValue(true);
    vi.mocked(keychain.setTokenExpiresAt).mockResolvedValue(true);
    vi.mocked(keychain.delete).mockResolvedValue(false);
    vi.mocked(keychain.clearAll).mockResolvedValue([]);
  });

  it('should store every item and resolve true', async () => {
    const before = Date.now();

    await expect(storeSession(tokens)).resolves.toBe(true);

    expect(keychain.setToken).toHaveBeenCalledWith('new-access-token');
    expect(keychain.setDomain).toHaveBeenCalledWith('tenant.auth0.com');
    expect(keychain.setRefreshToken).toHaveBeenCalledWith('new-refresh-token');
    const expiresAt = vi.mocked(keychain.setTokenExpiresAt).mock.calls[0][0];
    expect(expiresAt).toBeGreaterThanOrEqual(before + 86400 * 1000);
    expect(keychain.delete).not.toHaveBeenCalled();
    expect(keychain.clearAll).not.toHaveBeenCalled();
  });

  it('should write the access token first, then the domain, refresh token and expiry', async () => {
    await storeSession(tokens);

    expect(callOrder('setToken')).toBeLessThan(callOrder('setDomain'));
    expect(callOrder('setDomain')).toBeLessThan(callOrder('setRefreshToken'));
    expect(callOrder('setRefreshToken')).toBeLessThan(callOrder('setTokenExpiresAt'));
  });

  it('should remove a previous refresh token when the login returned none', async () => {
    await expect(
      storeSession({ accessToken: 'new-access-token', domain: 'tenant.auth0.com', expiresIn: 60 })
    ).resolves.toBe(true);

    expect(keychain.setRefreshToken).not.toHaveBeenCalled();
    expect(keychain.delete).toHaveBeenCalledWith('AUTH0_REFRESH_TOKEN');
    expect(keychain.delete).not.toHaveBeenCalledWith('AUTH0_TOKEN_EXPIRES_AT');
    expect(keychain.clearAll).not.toHaveBeenCalled();
  });

  it('should remove a previous expiry when the login returned no expires_in', async () => {
    await expect(
      storeSession({
        accessToken: 'new-access-token',
        domain: 'tenant.auth0.com',
        refreshToken: 'new-refresh-token',
      })
    ).resolves.toBe(true);

    expect(keychain.setTokenExpiresAt).not.toHaveBeenCalled();
    expect(keychain.delete).toHaveBeenCalledWith('AUTH0_TOKEN_EXPIRES_AT');
    expect(keychain.delete).not.toHaveBeenCalledWith('AUTH0_REFRESH_TOKEN');
    expect(keychain.clearAll).not.toHaveBeenCalled();
  });

  it('should still resolve true when removing a previous item fails', async () => {
    // delete() resolves false both for "not found" and for an error (see beforeEach)
    await expect(
      storeSession({ accessToken: 'new-access-token', domain: 'tenant.auth0.com' })
    ).resolves.toBe(true);

    expect(keychain.delete).toHaveBeenCalledTimes(2);
    expect(keychain.clearAll).not.toHaveBeenCalled();
  });

  it('should leave the previous session untouched when the access token cannot be stored', async () => {
    vi.mocked(keychain.setToken).mockResolvedValue(false);

    await expect(storeSession(tokens)).resolves.toBe(false);

    expect(keychain.setDomain).not.toHaveBeenCalled();
    expect(keychain.setRefreshToken).not.toHaveBeenCalled();
    expect(keychain.setTokenExpiresAt).not.toHaveBeenCalled();
    expect(keychain.delete).not.toHaveBeenCalled();
    expect(keychain.clearAll).not.toHaveBeenCalled();
  });

  describe('when a write after the access token fails', () => {
    const laterWrites: WriteMethod[] = ['setDomain', 'setRefreshToken', 'setTokenExpiresAt'];

    it.each(laterWrites)(
      'should clear the keychain and skip the remaining writes when %s fails',
      async (failing) => {
        vi.mocked(keychain[failing]).mockResolvedValue(false);

        await expect(storeSession(tokens)).resolves.toBe(false);

        expect(keychain.clearAll).toHaveBeenCalledTimes(1);
        // Everything after the failed write is skipped, and the clear comes last
        const skipped = laterWrites.slice(laterWrites.indexOf(failing) + 1);
        for (const method of skipped) {
          expect(keychain[method]).not.toHaveBeenCalled();
        }
        expect(vi.mocked(keychain.clearAll).mock.invocationCallOrder[0]).toBeGreaterThan(
          vi.mocked(keychain[failing]).mock.invocationCallOrder[0]
        );
      }
    );

    it('should not warn when the clear succeeds, even for items that were not there', async () => {
      vi.mocked(keychain.setDomain).mockResolvedValue(false);
      vi.mocked(keychain.clearAll).mockResolvedValue([
        { item: 'AUTH0_TOKEN', success: true },
        { item: 'AUTH0_DOMAIN', success: false },
        { item: 'AUTH0_REFRESH_TOKEN', success: false },
      ]);

      await expect(storeSession(tokens)).resolves.toBe(false);

      expect(logError).not.toHaveBeenCalled();
    });

    it('should warn which items could not be removed when the clear fails', async () => {
      vi.mocked(keychain.setDomain).mockResolvedValue(false);
      vi.mocked(keychain.clearAll).mockResolvedValue([
        { item: 'AUTH0_TOKEN', success: true },
        { item: 'AUTH0_DOMAIN', success: false, error: new Error('keychain locked') },
        { item: 'AUTH0_TOKEN_EXPIRES_AT', success: false, error: new Error('keychain locked') },
      ]);

      await expect(storeSession(tokens)).resolves.toBe(false);

      expect(logError).toHaveBeenCalledTimes(1);
      const message = vi.mocked(logError).mock.calls[0][0];
      expect(message).toContain(
        'Could not remove AUTH0_DOMAIN, AUTH0_TOKEN_EXPIRES_AT from the keychain'
      );
      expect(message).toContain('logout');
    });
  });
});
