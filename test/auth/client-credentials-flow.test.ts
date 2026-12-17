import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { requestClientCredentialsAuthorization } from '../../src/auth/client-credentials-flow';
import { keychain } from '../../src/utils/keychain';
import { cliOutput } from '../../src/utils/terminal';

// Mock dependencies
vi.mock('../../src/utils/logger', () => ({
  log: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('../../src/utils/terminal', () => ({
  cliOutput: vi.fn(),
  getTenantFromToken: vi.fn().mockReturnValue('test-tenant'),
}));

vi.mock('../../src/utils/keychain', async (importOriginal) => ({
  KeychainItem: (await importOriginal<typeof import('../../src/utils/keychain')>()).KeychainItem,
  keychain: {
    setToken: vi.fn().mockResolvedValue(true),
    setDomain: vi.fn().mockResolvedValue(true),
    setRefreshToken: vi.fn().mockResolvedValue(true),
    setTokenExpiresAt: vi.fn().mockResolvedValue(true),
    delete: vi.fn().mockResolvedValue(false),
    clearAll: vi.fn().mockResolvedValue([]),
  },
}));

describe('client-credentials-flow', () => {
  // Create a mock for global fetch
  const mockFetch = vi.fn();
  const mockProcess = {
    exit: vi.fn(),
  };

  beforeEach(() => {
    // Setup global fetch mock
    global.fetch = mockFetch;
    // Backup and replace process.exit
    global.process.exit = mockProcess.exit as any;
    // The keychain reports each write as stored
    vi.mocked(keychain.setToken).mockResolvedValue(true);
    vi.mocked(keychain.setDomain).mockResolvedValue(true);
    vi.mocked(keychain.setTokenExpiresAt).mockResolvedValue(true);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('requestClientCredentialsAuthorization', () => {
    it('should successfully obtain and store tokens via client credentials flow', async () => {
      // Setup mock response for the token request
      const mockTokenResponse = {
        access_token: 'test-access-token',
        expires_in: 86400,
        token_type: 'Bearer',
      };

      // Configure fetch mock to return token response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockTokenResponse,
      });

      // Test config
      const testConfig = {
        auth0Domain: 'test-domain.auth0.com',
        auth0ClientId: 'test-client-id',
        auth0ClientSecret: 'test-client-secret',
        scopes: ['read:users', 'read:clients'],
      };

      // Execute the function
      const result = await requestClientCredentialsAuthorization(testConfig);
      expect(result).toBe(true);

      // Verify fetch was called with the right parameters
      expect(mockFetch).toHaveBeenCalledWith(
        `https://${testConfig.auth0Domain}/oauth/token`,
        expect.objectContaining({
          method: 'POST',
          body: expect.any(URLSearchParams),
          headers: expect.objectContaining({
            'Content-Type': 'application/x-www-form-urlencoded',
          }),
        })
      );

      // Verify the request body
      const fetchCall = mockFetch.mock.calls[0];
      const requestBody = fetchCall[1].body;
      expect(requestBody.get('client_id')).toBe(testConfig.auth0ClientId);
      expect(requestBody.get('client_secret')).toBe(testConfig.auth0ClientSecret);
      expect(requestBody.get('grant_type')).toBe('client_credentials');
      expect(requestBody.get('scope')).toBeNull();
      expect(requestBody.get('audience')).toBe(`https://${testConfig.auth0Domain}/api/v2/`);

      // Verify the tokens were stored correctly
      expect(keychain.setToken).toHaveBeenCalledWith(mockTokenResponse.access_token);
      expect(keychain.setDomain).toHaveBeenCalledWith(testConfig.auth0Domain);
      expect(keychain.setTokenExpiresAt).toHaveBeenCalledWith(
        expect.any(Number) // We don't need to test the exact timestamp
      );
      // Client credentials return no refresh token, so a previous one is removed
      expect(keychain.delete).toHaveBeenCalledWith('AUTH0_REFRESH_TOKEN');
    });

    it('should handle authentication errors', async () => {
      // Setup mock error response
      const mockErrorResponse = {
        error: 'invalid_client',
        error_description: 'Client authentication failed',
      };

      // Configure fetch mock to return error
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => mockErrorResponse,
      });

      // Test config
      const testConfig = {
        auth0Domain: 'test-domain.auth0.com',
        auth0ClientId: 'invalid-client-id',
        auth0ClientSecret: 'invalid-client-secret',
      };

      // Execute the function and expect process.exit to be called
      await requestClientCredentialsAuthorization(testConfig);
      expect(mockProcess.exit).toHaveBeenCalledWith(1);
    });

    it('should handle fetch errors', async () => {
      // Configure fetch mock to throw an error
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      // Test config
      const testConfig = {
        auth0Domain: 'test-domain.auth0.com',
        auth0ClientId: 'test-client-id',
        auth0ClientSecret: 'test-client-secret',
      };

      // Execute the function and expect process.exit to be called
      await requestClientCredentialsAuthorization(testConfig);
      expect(mockProcess.exit).toHaveBeenCalledWith(1);
    });

    it('should use default audience if none provided', async () => {
      // Setup mock response for the token request
      const mockTokenResponse = {
        access_token: 'test-access-token',
        expires_in: 86400,
        token_type: 'Bearer',
      };

      // Configure fetch mock to return token response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockTokenResponse,
      });

      // Test config without audience
      const testConfig = {
        auth0Domain: 'test-domain.auth0.com',
        auth0ClientId: 'test-client-id',
        auth0ClientSecret: 'test-client-secret',
      };

      // Execute the function
      await requestClientCredentialsAuthorization(testConfig);

      // Verify the request body contains default audience
      const fetchCall = mockFetch.mock.calls[0];
      const requestBody = fetchCall[1].body;
      expect(requestBody.get('audience')).toBe(`https://${testConfig.auth0Domain}/api/v2/`);
    });

    describe('when the keychain cannot store the token', () => {
      const testConfig = {
        auth0Domain: 'test-domain.auth0.com',
        auth0ClientId: 'test-client-id',
        auth0ClientSecret: 'test-client-secret',
      };

      beforeEach(() => {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ access_token: 'test-access-token', expires_in: 86400 }),
        });
      });

      it('should resolve false without reporting success or writing the expiry', async () => {
        vi.mocked(keychain.setToken).mockResolvedValue(false);

        const result = await requestClientCredentialsAuthorization(testConfig);

        expect(result).toBe(false);
        expect(keychain.setDomain).not.toHaveBeenCalled();
        expect(keychain.setTokenExpiresAt).not.toHaveBeenCalled();
        expect(cliOutput).toHaveBeenCalledWith(
          expect.stringContaining('could not be saved to the keychain')
        );
        expect(cliOutput).not.toHaveBeenCalledWith(
          expect.stringContaining('Successfully authenticated')
        );
        expect(mockProcess.exit).not.toHaveBeenCalled();
      });

      it('should clear the keychain when the domain cannot be stored after the token', async () => {
        vi.mocked(keychain.setDomain).mockResolvedValue(false);

        const result = await requestClientCredentialsAuthorization(testConfig);

        expect(result).toBe(false);
        expect(keychain.setTokenExpiresAt).not.toHaveBeenCalled();
        expect(keychain.clearAll).toHaveBeenCalledTimes(1);
      });
    });
  });
});
