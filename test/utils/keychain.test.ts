import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keyringMock } from '../mocks/keyring';
import {
  keychain,
  KEYCHAIN_SERVICE_NAME,
  KeychainItem,
  KeychainOperationResult,
} from '../../src/utils/keychain';

// Mock dependencies
vi.mock('@napi-rs/keyring', async () =>
  (await import('../mocks/keyring')).createKeyringModuleMock()
);

vi.mock('../../src/utils/logger', () => ({
  log: vi.fn(),
  logError: vi.fn(),
}));

describe('Keychain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('token operations', () => {
    it('should store and retrieve access token', async () => {
      // Arrange
      const mockToken = 'test-access-token';
      vi.mocked(keyringMock.setPassword).mockResolvedValue();
      vi.mocked(keyringMock.getPassword).mockResolvedValue(mockToken);

      // Act - Store
      const storeResult = await keychain.setToken(mockToken);

      // Assert - Store
      expect(storeResult).toBe(true);
      expect(keyringMock.setPassword).toHaveBeenCalledWith(
        KEYCHAIN_SERVICE_NAME,
        KeychainItem.TOKEN,
        mockToken
      );

      // Act - Retrieve
      const retrieveResult = await keychain.getToken();

      // Assert - Retrieve
      expect(retrieveResult).toBe(mockToken);
      expect(keyringMock.getPassword).toHaveBeenCalledWith(
        KEYCHAIN_SERVICE_NAME,
        KeychainItem.TOKEN
      );
    });

    it('should return null when token is not found', async () => {
      // Arrange
      vi.mocked(keyringMock.getPassword).mockResolvedValue(null);

      // Act
      const result = await keychain.getToken();

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('domain operations', () => {
    it('should store and retrieve domain', async () => {
      // Arrange
      const mockDomain = 'test-domain.auth0.com';
      vi.mocked(keyringMock.setPassword).mockResolvedValue();
      vi.mocked(keyringMock.getPassword).mockResolvedValue(mockDomain);

      // Act
      const storeResult = await keychain.setDomain(mockDomain);
      const retrieveResult = await keychain.getDomain();

      // Assert
      expect(storeResult).toBe(true);
      expect(retrieveResult).toBe(mockDomain);
      expect(keyringMock.setPassword).toHaveBeenCalledWith(
        KEYCHAIN_SERVICE_NAME,
        KeychainItem.DOMAIN,
        mockDomain
      );
    });
  });

  describe('refresh token operations', () => {
    it('should store and retrieve refresh token', async () => {
      // Arrange
      const mockRefreshToken = 'test-refresh-token';
      vi.mocked(keyringMock.setPassword).mockResolvedValue();
      vi.mocked(keyringMock.getPassword).mockResolvedValue(mockRefreshToken);

      // Act
      const storeResult = await keychain.setRefreshToken(mockRefreshToken);
      const retrieveResult = await keychain.getRefreshToken();

      // Assert
      expect(storeResult).toBe(true);
      expect(retrieveResult).toBe(mockRefreshToken);
      expect(keyringMock.setPassword).toHaveBeenCalledWith(
        KEYCHAIN_SERVICE_NAME,
        KeychainItem.REFRESH_TOKEN,
        mockRefreshToken
      );
    });
  });

  describe('token expiration operations', () => {
    it('should store and retrieve token expiration time', async () => {
      // Arrange
      const timestamp = Date.now() + 3600 * 1000;
      vi.mocked(keyringMock.setPassword).mockResolvedValue();
      vi.mocked(keyringMock.getPassword).mockResolvedValue(timestamp.toString());

      // Act
      const storeResult = await keychain.setTokenExpiresAt(timestamp);
      const retrieveResult = await keychain.getTokenExpiresAt();

      // Assert
      expect(storeResult).toBe(true);
      expect(retrieveResult).toBe(timestamp);
      expect(keyringMock.setPassword).toHaveBeenCalledWith(
        KEYCHAIN_SERVICE_NAME,
        KeychainItem.TOKEN_EXPIRES_AT,
        timestamp.toString()
      );
    });

    it('should return null when expiration time is not found', async () => {
      // Arrange
      vi.mocked(keyringMock.getPassword).mockResolvedValue(null);

      // Act
      const result = await keychain.getTokenExpiresAt();

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('keychain clearing', () => {
    it('should successfully delete all items from keychain', async () => {
      // Arrange
      vi.mocked(keyringMock.deletePassword).mockResolvedValue(true);

      // Act
      const results: KeychainOperationResult[] = await keychain.clearAll();

      // Assert
      expect(keyringMock.deletePassword).toHaveBeenCalledTimes(4);
      expect(results.every((r: KeychainOperationResult) => r.success)).toBe(true);
    });

    it('should handle failures when deleting items', async () => {
      // Arrange
      vi.mocked(keyringMock.deletePassword).mockImplementation(
        async (_service: string, key: string): Promise<boolean> => {
          if (key === KeychainItem.REFRESH_TOKEN) {
            throw new Error('Access denied');
          }
          return key === KeychainItem.TOKEN || key === KeychainItem.DOMAIN;
        }
      );

      // Act
      const results: KeychainOperationResult[] = await keychain.clearAll();

      // Assert
      expect(keyringMock.deletePassword).toHaveBeenCalledTimes(4);
      expect(results.filter((r: KeychainOperationResult) => r.success)).toHaveLength(2);
      expect(results.filter((r: KeychainOperationResult) => !r.success)).toHaveLength(2);

      const errorResult = results.find(
        (r: KeychainOperationResult) => r.item === KeychainItem.REFRESH_TOKEN
      );
      expect(errorResult?.error?.message).toBe('Access denied');
    });
  });

  describe('credential store selection', () => {
    afterEach(() => {
      keyringMock.createEntry.mockReset();
    });

    it('should pin entries to the Linux Secret Service store', async () => {
      // Act
      await keychain.getToken();

      // Assert
      expect(keyringMock.createEntry).toHaveBeenCalledWith(
        KEYCHAIN_SERVICE_NAME,
        KeychainItem.TOKEN,
        { linux: { store: 'secret-service' } }
      );
    });

    it('should fail gracefully when the credential store is unavailable', async () => {
      // Arrange - the library throws from the constructor when a required store is missing
      keyringMock.createEntry.mockImplementation(() => {
        throw new Error('Secret Service unavailable');
      });

      // Act
      const token = await keychain.getToken();
      const stored = await keychain.setToken('test-token');
      const deleted = await keychain.delete(KeychainItem.TOKEN);
      const cleared = await keychain.clearAll();

      // Assert
      expect(token).toBeNull();
      expect(stored).toBe(false);
      expect(deleted).toBe(false);
      expect(cleared.every((r: KeychainOperationResult) => !r.success)).toBe(true);
      expect(cleared[0].error?.message).toBe('Secret Service unavailable');
      expect(keyringMock.getPassword).not.toHaveBeenCalled();
      expect(keyringMock.setPassword).not.toHaveBeenCalled();
      expect(keyringMock.deletePassword).not.toHaveBeenCalled();
    });
  });

  describe('native binding', () => {
    it('should expose AsyncEntry as a named export of the real module', async () => {
      // Loading the binding does not touch the credential store, so this runs safely in CI.
      const actual = await vi.importActual<typeof import('@napi-rs/keyring')>('@napi-rs/keyring');

      expect(typeof actual.AsyncEntry).toBe('function');
    });
  });
});
