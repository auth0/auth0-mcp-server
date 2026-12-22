import { describe, it, expect, vi, beforeEach } from 'vitest';
import { requestAuthorization } from '../../src/auth/device-auth-flow';
import { log, logError } from '../../src/utils/logger';
import { cliOutput, promptForScopeSelection } from '../../src/utils/terminal.js';
import type { ClientManager, ClientType } from '../../src/clients/types.js';

// Mock all dependencies first
vi.mock('../../src/auth/device-auth-flow');
vi.mock('../../src/utils/logger');
vi.mock('../../src/utils/terminal', () => import('../../test/mocks/terminal'));

// Mock the client modules
vi.mock('../../src/clients/index.js', () => {
  const mockClaudeManager = {
    getConfigPath: vi.fn(),
    configure: vi.fn().mockResolvedValue(undefined),
  };

  const mockCursorManager = {
    getConfigPath: vi.fn(),
    configure: vi.fn().mockResolvedValue(undefined),
  };

  const mockWindsurfManager = {
    getConfigPath: vi.fn(),
    configure: vi.fn().mockResolvedValue(undefined),
  };

  const mockDevinManager = {
    getConfigPath: vi.fn(),
    configure: vi.fn().mockResolvedValue(undefined),
  };

  const mockClaudeCodeManager = {
    getConfigPath: vi.fn(),
    configure: vi.fn().mockResolvedValue(undefined),
  };

  return {
    clients: {
      claude: mockClaudeManager,
      cursor: mockCursorManager,
      windsurf: mockWindsurfManager,
      devin: mockDevinManager,
      'claude-code': mockClaudeCodeManager,
    },
  };
});

// Mock the scope utilities
vi.mock('../../src/utils/scopes', () => ({
  getAllScopes: () => [
    'read:clients',
    'update:clients',
    'create:clients',
    'read:actions',
    'update:actions',
    'create:actions',
  ],
  DEFAULT_SCOPES: [],
}));

// Import dependencies after mocking
import { clients } from '../../src/clients/index.js';

// Import init after mocking dependencies
import init from '../../src/commands/init.js';

describe('Init Module', () => {
  // Type the mocks for better intellisense and type checking
  const mockedRequestAuth = vi.mocked(requestAuthorization);
  const mockedClaudeConfigure = vi.mocked(clients.claude.configure);
  const mockedWindsurfConfigure = vi.mocked(clients.windsurf.configure);
  const mockedDevinConfigure = vi.mocked(clients.devin.configure);
  const mockedCursorConfigure = vi.mocked(clients.cursor.configure);
  const mockedClaudeCodeConfigure = vi.mocked(clients['claude-code'].configure);
  const mockedLog = vi.mocked(log);
  const mockedPromptForScopeSelection = vi.mocked(promptForScopeSelection);
  const mockedCliOutput = vi.mocked(cliOutput);

  beforeEach(() => {
    // Arrange
    vi.resetAllMocks();

    // Set default mock return values: the login succeeds unless a test says otherwise
    mockedRequestAuth.mockResolvedValue(true);
    mockedPromptForScopeSelection.mockResolvedValue([]);
  });

  it('should use default "*" when tools is empty', async () => {
    // Act
    await init({ client: 'claude', tools: [] });

    // Assert
    expect(mockedLog).toHaveBeenCalledWith('Initializing Auth0 MCP server...');
    expect(mockedClaudeConfigure).toHaveBeenCalledWith(expect.objectContaining({ tools: [] }));
  });

  it('should initialize server with default client (Claude) when tools parameter is provided', async () => {
    // Act
    await init({ client: 'claude', tools: ['*'] });

    // Assert
    expect(mockedLog).toHaveBeenCalledWith('Initializing Auth0 MCP server...');
    expect(mockedPromptForScopeSelection).toHaveBeenCalled();
    expect(mockedRequestAuth).toHaveBeenCalled();
    expect(mockedClaudeConfigure).toHaveBeenCalled();
  });

  it('should handle authorization errors', async () => {
    // Arrange
    const mockError = new Error('Authorization failed');
    mockedRequestAuth.mockRejectedValue(mockError);

    // Act
    await init({ client: 'claude', tools: ['*'] }).catch(() => {
      /* ignore error */
    });

    // Assert
    expect(mockedLog).toHaveBeenCalledWith('Initializing Auth0 MCP server...');
    expect(mockedRequestAuth).toHaveBeenCalled();
    expect(mockedClaudeConfigure).not.toHaveBeenCalled();
  });

  it('should handle client config update errors', async () => {
    // Arrange
    const mockError = new Error('Claude config update failed');
    mockedClaudeConfigure.mockRejectedValue(mockError);

    // Act
    await init({ client: 'claude', tools: ['*'] }).catch(() => {
      /* ignore error */
    });

    // Assert
    expect(mockedLog).toHaveBeenCalledWith('Initializing Auth0 MCP server...');
    expect(mockedRequestAuth).toHaveBeenCalled();
    expect(mockedClaudeConfigure).toHaveBeenCalled();
  });

  it('should pass tool options to client config when specified', async () => {
    // Arrange
    const tools = ['auth0_list_*', 'auth0_get_*'];

    // Act
    await init({ client: 'claude', tools });

    // Assert
    expect(mockedLog).toHaveBeenCalledWith(
      'Configuring server with selected tools: auth0_list_*, auth0_get_*'
    );
    expect(mockedClaudeConfigure).toHaveBeenCalledWith({ tools });
  });

  describe('Client selection', () => {
    it.each([
      ['windsurf', mockedWindsurfConfigure],
      ['devin', mockedDevinConfigure],
      ['cursor', mockedCursorConfigure],
      ['claude-code', mockedClaudeCodeConfigure],
    ])('should initialize %s client when specified', async (clientType, configMock) => {
      // Act
      await init({ client: clientType as ClientType, tools: ['*'] });

      // Assert
      expect(configMock).toHaveBeenCalled();
      expect(mockedClaudeConfigure).not.toHaveBeenCalled();

      // Verify other client configs weren't called
      const allClientMocks = [
        mockedClaudeConfigure,
        mockedWindsurfConfigure,
        mockedDevinConfigure,
        mockedCursorConfigure,
        mockedClaudeCodeConfigure,
      ];
      const otherMocks = allClientMocks.filter((mock) => mock !== configMock);
      otherMocks.forEach((mock) => {
        expect(mock).not.toHaveBeenCalled();
      });
    });

    it('should handle tool filters with client flags', async () => {
      // Arrange
      const tools = ['auth0_list_applications'];

      // Act
      await init({ client: 'windsurf', tools });

      // Assert
      expect(mockedWindsurfConfigure).toHaveBeenCalledWith({ tools });
    });
  });

  describe('Scope selection', () => {
    it('should use selected scopes from promptForScopeSelection', async () => {
      // Arrange
      const mockSelectedScopes = ['read:clients', 'read:actions'];
      const mockInteractive = true;
      mockedPromptForScopeSelection.mockResolvedValue(mockSelectedScopes);

      // Act
      await init({ client: 'claude', tools: ['*'], interaction: true });

      // Assert
      expect(mockedPromptForScopeSelection).toHaveBeenCalled();
      expect(mockedRequestAuth).toHaveBeenCalledWith(mockSelectedScopes, mockInteractive);
    });

    it('should use provided scopes with --scopes flag', async () => {
      // Arrange
      const mockScopes = ['read:clients', 'create:clients'];
      const mockInteractive = true;
      mockedPromptForScopeSelection.mockResolvedValue(mockScopes);

      // Act
      await init({ client: 'claude', scopes: mockScopes, tools: ['*'], interaction: true });

      // Assert
      expect(mockedPromptForScopeSelection).toHaveBeenCalled();
      expect(mockedRequestAuth).toHaveBeenCalledWith(mockScopes, mockInteractive);
    });

    it('should handle glob patterns with --scopes flag', async () => {
      // Arrange
      mockedPromptForScopeSelection.mockResolvedValue(['read:clients', 'read:actions']);
      const mockInteractive = true;

      // Act
      await init({ client: 'claude', scopes: ['read:*'], tools: ['*'], interaction: true });

      // Assert
      expect(mockedPromptForScopeSelection).toHaveBeenCalled();
      expect(mockedRequestAuth).toHaveBeenCalledWith(
        ['read:clients', 'read:actions'],
        mockInteractive
      );
    });
  });

  describe('Auth-only mode', () => {
    const allConfigureMocks = () => Object.values(clients).map((manager) => manager.configure);

    beforeEach(() => {
      mockedRequestAuth.mockResolvedValue(true);
    });

    it('should exit with an error and skip the success message when the login fails', async () => {
      const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
      mockedRequestAuth.mockResolvedValue(false);

      await init({ client: 'claude', tools: ['*'], scopes: ['read:clients'], authOnly: true });

      expect(exitSpy).toHaveBeenCalledWith(1);
      expect(mockedCliOutput).toHaveBeenCalledWith(
        expect.stringContaining('Login did not complete')
      );
      expect(mockedCliOutput).toHaveBeenCalledWith(expect.stringContaining('session'));
      expect(mockedCliOutput).not.toHaveBeenCalledWith(
        expect.stringContaining('Skipped client configuration')
      );
      for (const configure of allConfigureMocks()) {
        expect(configure).not.toHaveBeenCalled();
      }
      exitSpy.mockRestore();
    });

    it.each(['claude', 'claude-code'] as ClientType[])(
      'should authenticate without configuring any client (client=%s)',
      async (clientType) => {
        mockedPromptForScopeSelection.mockResolvedValue(['read:clients']);

        await init({
          client: clientType,
          tools: ['*'],
          scopes: ['read:clients'],
          interaction: false,
          authOnly: true,
        });

        expect(mockedPromptForScopeSelection).toHaveBeenCalledWith(['read:clients']);
        expect(mockedRequestAuth).toHaveBeenCalledWith(['read:clients'], false);
        for (const configure of allConfigureMocks()) {
          expect(configure).not.toHaveBeenCalled();
        }
        expect(mockedCliOutput).toHaveBeenCalledWith(
          expect.stringContaining('Credentials stored in the keychain')
        );
        expect(mockedCliOutput).toHaveBeenCalledWith(
          expect.stringContaining('Skipped client configuration (--auth-only)')
        );
      }
    );

    it('should not log a tool selection or read-only mode that will not be applied', async () => {
      await init({
        client: 'claude',
        tools: ['auth0_list_*'],
        readOnly: true,
        scopes: ['read:clients'],
        authOnly: true,
      });

      expect(vi.mocked(log)).not.toHaveBeenCalledWith(
        expect.stringContaining('Configuring server with selected tools')
      );
      expect(vi.mocked(log)).not.toHaveBeenCalledWith(
        expect.stringContaining('Running in read-only mode')
      );
    });

    it('should warn that --read-only and --tools are ignored', async () => {
      await init({
        client: 'claude',
        tools: ['auth0_list_*'],
        readOnly: true,
        scopes: ['read:clients'],
        authOnly: true,
      });

      expect(mockedCliOutput).toHaveBeenCalledWith(
        expect.stringContaining('ignored with --auth-only')
      );
      expect(mockedClaudeConfigure).not.toHaveBeenCalled();
    });

    it.each([[['*']], [[]]])(
      'should not warn when only default tools are used (tools=%j)',
      async (tools) => {
        await init({ client: 'claude', tools, scopes: ['read:clients'], authOnly: true });

        expect(mockedCliOutput).not.toHaveBeenCalledWith(
          expect.stringContaining('ignored with --auth-only')
        );
      }
    );

    it('should keep the existing behavior for a failed login without authOnly', async () => {
      const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
      mockedRequestAuth.mockResolvedValue(false);

      await init({ client: 'claude', tools: ['*'], scopes: ['read:clients'] });

      expect(exitSpy).not.toHaveBeenCalled();
      expect(mockedClaudeConfigure).toHaveBeenCalledTimes(1);
      exitSpy.mockRestore();
    });

    it('should warn after configuring the client when the login fails without authOnly', async () => {
      mockedRequestAuth.mockResolvedValue(false);

      await init({ client: 'claude', tools: ['*'], scopes: ['read:clients'] });

      const warningCall = mockedCliOutput.mock.calls.findIndex(([message]) =>
        message.includes('Login did not complete, but the client was configured')
      );
      expect(warningCall).toBeGreaterThanOrEqual(0);
      expect(mockedCliOutput.mock.calls[warningCall][0]).toContain('init --auth-only');
      // Printed after the client was configured, so it is the last thing the user reads
      expect(mockedClaudeConfigure).toHaveBeenCalledTimes(1);
      expect(mockedClaudeConfigure.mock.invocationCallOrder[0]).toBeLessThan(
        mockedCliOutput.mock.invocationCallOrder[warningCall]
      );
    });

    it('should still configure the client when authOnly is false', async () => {
      await init({ client: 'claude', tools: ['*'], scopes: ['read:clients'], authOnly: false });

      expect(mockedClaudeConfigure).toHaveBeenCalledTimes(1);
      expect(mockedCliOutput).not.toHaveBeenCalledWith(expect.stringContaining('--auth-only'));
      expect(mockedCliOutput).not.toHaveBeenCalledWith(
        expect.stringContaining('Login did not complete')
      );
    });
  });
});
