import { vi } from 'vitest';
import type { EntryOptions } from '@napi-rs/keyring';

/**
 * Spies recording every keyring operation as `(service, account[, password])`.
 *
 * Tests assert against these rather than against `AsyncEntry` instances, so
 * expectations read the same regardless of how entries are constructed.
 */
export const keyringMock = {
  /** Called on every `new AsyncEntry(...)`; make it throw to simulate an unavailable store. */
  createEntry: vi.fn<(service: string, account: string, options?: EntryOptions) => void>(),
  getPassword: vi.fn<(service: string, account: string) => Promise<string | null>>(),
  setPassword: vi.fn<(service: string, account: string, password: string) => Promise<void>>(),
  deletePassword: vi.fn<(service: string, account: string) => Promise<boolean>>(),
};

/**
 * Module factory for `vi.mock('@napi-rs/keyring', ...)`.
 *
 * `AsyncEntry` is a plain class (not a `vi.fn`), so `vi.resetAllMocks()` in a
 * test resets the spies above without breaking entry construction.
 */
export function createKeyringModuleMock() {
  class AsyncEntry {
    constructor(
      private readonly service: string,
      private readonly account: string,
      options?: EntryOptions
    ) {
      keyringMock.createEntry(service, account, options);
    }

    getPassword(): Promise<string | null> {
      return keyringMock.getPassword(this.service, this.account);
    }

    setPassword(password: string): Promise<void> {
      return keyringMock.setPassword(this.service, this.account, password);
    }

    deletePassword(): Promise<boolean> {
      return keyringMock.deletePassword(this.service, this.account);
    }
  }

  return { AsyncEntry };
}
