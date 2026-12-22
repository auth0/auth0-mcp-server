import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startSpinner, stopSpinner } from '../../src/utils/terminal';

describe('spinner', () => {
  const originalIsTTY = process.stdout.isTTY;
  let writeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    writeSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    stopSpinner();
    writeSpy.mockRestore();
    vi.useRealTimers();
    process.stdout.isTTY = originalIsTTY;
  });

  it('animates when stdout is a terminal', () => {
    process.stdout.isTTY = true;

    startSpinner('Waiting for authorization...');
    vi.advanceTimersByTime(1000);

    expect(writeSpy.mock.calls.length).toBeGreaterThan(5);
  });

  it('prints the message once without animating when stdout is not a terminal', () => {
    process.stdout.isTTY = false;

    startSpinner('Waiting for authorization...');
    vi.advanceTimersByTime(60_000);
    stopSpinner();

    expect(writeSpy).toHaveBeenCalledTimes(1);
    expect(writeSpy).toHaveBeenCalledWith('Waiting for authorization...\n');
  });
});
