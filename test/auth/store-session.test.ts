import { beforeEach, describe, expect, it, vi } from 'vitest';
import { storeSession } from '../../src/auth/store-session';
import { keychain } from '../../src/utils/keychain';

vi.mock('../../src/utils/logger', () => ({
  log: vi.fn(),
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

describe('storeSession', () => {
  const tokens = {
    accessToken: 'new-access-token',
    domain: 'tenant.auth0.com',
    refreshToken: 'new-refresh-token',
    expiresIn: 86400,
  };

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

  it('should remove a previous refresh token when the login returned none', async () => {
    await expect(
      storeSession({ accessToken: 'new-access-token', domain: 'tenant.auth0.com' })
    ).resolves.toBe(true);

    expect(keychain.setRefreshToken).not.toHaveBeenCalled();
    expect(keychain.delete).toHaveBeenCalledWith('AUTH0_REFRESH_TOKEN');
    expect(keychain.setTokenExpiresAt).not.toHaveBeenCalled();
    expect(keychain.clearAll).not.toHaveBeenCalled();
  });

  it('should leave the previous session untouched when the access token cannot be stored', async () => {
    vi.mocked(keychain.setToken).mockResolvedValue(false);

    await expect(storeSession(tokens)).resolves.toBe(false);

    expect(keychain.setDomain).not.toHaveBeenCalled();
    expect(keychain.clearAll).not.toHaveBeenCalled();
  });

  it.each(['setDomain', 'setRefreshToken', 'setTokenExpiresAt'] as const)(
    'should clear the keychain when %s fails after the token was replaced',
    async (method) => {
      vi.mocked(keychain[method]).mockResolvedValue(false);

      await expect(storeSession(tokens)).resolves.toBe(false);

      expect(keychain.clearAll).toHaveBeenCalledTimes(1);
    }
  );
});
