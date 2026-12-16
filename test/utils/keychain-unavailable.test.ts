import { describe, expect, it, vi } from 'vitest';

// Simulate a missing native binding, e.g. an MCPB bundle built on a different OS.
vi.mock('@napi-rs/keyring', () => {
  throw new Error('Cannot find native binding');
});

vi.mock('../../src/utils/logger', () => ({
  log: vi.fn(),
  logError: vi.fn(),
}));

describe('Keychain without a loadable native binding', () => {
  it('should import without throwing and fail keychain operations gracefully', async () => {
    // Act - importing must not throw; the binding is only loaded on first use
    const { keychain, ALL_KEYCHAIN_ITEMS } = await import('../../src/utils/keychain');

    // Assert
    await expect(keychain.getToken()).resolves.toBeNull();
    await expect(keychain.getTokenExpiresAt()).resolves.toBeNull();
    await expect(keychain.setToken('test-token')).resolves.toBe(false);
    await expect(keychain.delete('AUTH0_TOKEN')).resolves.toBe(false);

    const results = await keychain.clearAll();
    expect(results).toHaveLength(ALL_KEYCHAIN_ITEMS.length);
    expect(results.every((r) => !r.success && r.error instanceof Error)).toBe(true);
  });
});
