import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { keyringMock } from '../mocks/keyring';

// Mock all dependencies before importing the module
vi.mock('@napi-rs/keyring', async () =>
  (await import('../mocks/keyring')).createKeyringModuleMock()
);
vi.mock('open', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../src/utils/terminal', () => ({
  startSpinner: vi.fn(),
  stopSpinner: vi.fn(),
  getTenantFromToken: vi.fn().mockReturnValue('test-tenant.auth0.com'),
  cliOutput: vi.fn(),
  promptForBrowserPermission: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../src/utils/logger', () => ({
  log: vi.fn(),
  logError: vi.fn(),
}));

// Import the module after mocking
import { requestAuthorization } from '../../src/auth/device-auth-flow';
import {
  cliOutput,
  getTenantFromToken,
  promptForBrowserPermission,
} from '../../src/utils/terminal';
import { logError } from '../../src/utils/logger';

describe('requestAuthorization interaction option', () => {
  let originalFetch: typeof global.fetch;
  let mockFetch: ReturnType<typeof vi.fn>;

  const mockDeviceCodeResponse = {
    device_code: 'mock-device-code',
    user_code: 'MOCK-CODE',
    verification_uri_complete: 'https://auth0.auth0.com/activate?user_code=MOCK-CODE',
    expires_in: 900,
    interval: 5,
  };

  const mockTokenResponse = {
    access_token: 'mock-access-token',
    refresh_token: 'mock-refresh-token',
    expires_in: 86400,
  };

  beforeEach(() => {
    // Save original fetch and replace with mock
    originalFetch = global.fetch;
    mockFetch = vi.fn();
    global.fetch = mockFetch as unknown as typeof global.fetch;

    // Reset all mocks
    vi.clearAllMocks();

    // Setup keyring mock
    vi.mocked(keyringMock.setPassword).mockResolvedValue();
  });

  afterEach(() => {
    // Restore original fetch
    global.fetch = originalFetch;
  });

  const setupSuccessfulAuthFlow = () => {
    // Mock device code request
    mockFetch.mockResolvedValueOnce({
      json: vi.fn().mockResolvedValue(mockDeviceCodeResponse),
    });
    // Mock token exchange - return successful token
    mockFetch.mockResolvedValueOnce({
      json: vi.fn().mockResolvedValue(mockTokenResponse),
    });
  };

  it('should call promptForBrowserPermission when interaction is true', async () => {
    setupSuccessfulAuthFlow();

    await requestAuthorization(['read:users'], true);

    expect(promptForBrowserPermission).toHaveBeenCalledTimes(1);
  });

  it('should NOT call promptForBrowserPermission when interaction is false', async () => {
    setupSuccessfulAuthFlow();

    await requestAuthorization(['read:users'], false);

    expect(promptForBrowserPermission).not.toHaveBeenCalled();
  });

  it('should call promptForBrowserPermission by default (interaction defaults to true)', async () => {
    setupSuccessfulAuthFlow();

    await requestAuthorization(['read:users']);

    expect(promptForBrowserPermission).toHaveBeenCalledTimes(1);
  });

  describe('result', () => {
    it('should resolve true only after the tokens are stored in the keychain', async () => {
      setupSuccessfulAuthFlow();

      const result = await requestAuthorization(['read:users'], false);

      expect(result).toBe(true);
      expect(vi.mocked(keyringMock.setPassword)).toHaveBeenCalledWith(
        expect.any(String),
        'AUTH0_TOKEN',
        mockTokenResponse.access_token
      );
    });

    it('should resolve false when authorization is denied', async () => {
      mockFetch.mockResolvedValueOnce({
        json: vi.fn().mockResolvedValue(mockDeviceCodeResponse),
      });
      mockFetch.mockResolvedValueOnce({
        json: vi.fn().mockResolvedValue({ error: 'access_denied' }),
      });

      const result = await requestAuthorization(['read:users'], false);

      expect(result).toBe(false);
      expect(vi.mocked(keyringMock.setPassword)).not.toHaveBeenCalled();
      expect(logError).toHaveBeenCalledWith('Login was denied in the browser.');
    });

    it('should resolve false when the device code expires', async () => {
      mockFetch.mockResolvedValueOnce({
        json: vi.fn().mockResolvedValue(mockDeviceCodeResponse),
      });
      mockFetch.mockResolvedValueOnce({
        json: vi.fn().mockResolvedValue({ error: 'expired_token' }),
      });

      const result = await requestAuthorization(['read:users'], false);

      expect(result).toBe(false);
      expect(vi.mocked(keyringMock.setPassword)).not.toHaveBeenCalled();
      expect(logError).toHaveBeenCalledWith(
        'The device code expired before the login was approved.'
      );
    });

    it('should resolve false when the keychain cannot store the token', async () => {
      setupSuccessfulAuthFlow();
      vi.mocked(keyringMock.setPassword).mockRejectedValue(new Error('keychain locked'));

      const result = await requestAuthorization(['read:users'], false);

      expect(result).toBe(false);
      // Stops at the failed token write: no domain, refresh token or fresh expiry is stored
      expect(vi.mocked(keyringMock.setPassword)).toHaveBeenCalledTimes(1);
      // The keychain error is only logged under DEBUG, so the user is told directly
      expect(cliOutput).toHaveBeenCalledWith(
        expect.stringContaining('could not be saved to the keychain')
      );
    });

    it('should not report a keychain failure when the tokens are stored', async () => {
      setupSuccessfulAuthFlow();

      await requestAuthorization(['read:users'], false);

      expect(cliOutput).not.toHaveBeenCalledWith(
        expect.stringContaining('could not be saved to the keychain')
      );
    });

    it('should clear the keychain when the domain cannot be stored after the token', async () => {
      setupSuccessfulAuthFlow();
      vi.mocked(keyringMock.setPassword)
        .mockResolvedValueOnce()
        .mockRejectedValueOnce(new Error('keychain locked'));

      const result = await requestAuthorization(['read:users'], false);

      expect(result).toBe(false);
      expect(cliOutput).toHaveBeenCalledWith(
        expect.stringContaining('could not be saved to the keychain')
      );
      expect(vi.mocked(keyringMock.setPassword)).not.toHaveBeenCalledWith(
        expect.any(String),
        'AUTH0_TOKEN_EXPIRES_AT',
        expect.any(String)
      );
      // The new token is not left next to the previous session's domain
      expect(vi.mocked(keyringMock.deletePassword)).toHaveBeenCalledWith(
        expect.any(String),
        'AUTH0_TOKEN'
      );
    });

    it('should exit with an error when the token cannot be decoded', async () => {
      const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
      setupSuccessfulAuthFlow();
      vi.mocked(getTenantFromToken).mockImplementationOnce(() => {
        throw new Error('invalid token');
      });

      const result = await requestAuthorization(['read:users'], false);

      expect(exitSpy).toHaveBeenCalledWith(1);
      expect(result).toBe(false);
      expect(vi.mocked(keyringMock.setPassword)).not.toHaveBeenCalled();
      exitSpy.mockRestore();
    });
  });
});
