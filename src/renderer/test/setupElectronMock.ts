/**
 * Vitest setup file - stubs `window.electron` (normally injected at runtime
 * by preload.ts's contextBridge) with vi.fn() mocks for every method, since
 * jsdom has no Electron main process behind it. Registered once via
 * vitest.config.ts's `setupFiles`, so every hook test that touches
 * window.electron starts from a known-empty state; reset before each test
 * so one test's `.mockResolvedValue(...)` never leaks into the next.
 *
 * Default resolutions mirror what a fresh, empty userData directory looks
 * like (reads resolve null, writes resolve true) - individual tests override
 * whichever calls they actually care about.
 *
 * Also runs @testing-library/react's cleanup() after every test - none of
 * the hook test files call unmount() themselves, so without this a
 * renderHook() instance's effects (and any pending timer they scheduled,
 * e.g. useDebouncedWrite's write-through) stay live into the next test
 * instead of running their cleanup. That was mostly harmless while
 * useGameData.ts/useSettings.ts/etc. captured window.electron's specific
 * write function once at render time (a stale timer just re-fired the SAME
 * already-torn-down test's mock), but the storage-adapter port (Web Teams
 * Parity leg, see TODO.md) made every write re-read the live window.electron
 * at call time - the same as production, where there's only ever one - so a
 * dangling timer from test N now fires against test N+1's fresh mock
 * instead, inflating its call count. Explicit cleanup avoids relying on
 * `vitest.config.ts`'s `test.globals` (not set) to auto-register it.
 *
 * Global `fetch` rejects by default: a test that reaches an uncached
 * PokeAPI (or any other) path would otherwise hit the real network and
 * pass or flake depending on connectivity. Tests that exercise network
 * code opt in with `vi.stubGlobal('fetch', ...)`. It's stubbed at load
 * time (covers `beforeAll`/module-level calls) and again before each test,
 * because those tests' `vi.unstubAllGlobals()` restores the real fetch.
 */
import { beforeEach, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

function blockNetwork(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL) =>
      Promise.reject(
        new Error(
          `network access is disabled in tests (fetch ${String(input)}); stub it with vi.stubGlobal('fetch', ...)`,
        ),
      ),
    ),
  );
}

blockNetwork();

function createElectronMock() {
  return {
    readTeamsDatabase: vi.fn().mockResolvedValue(null),
    writeTeamsDatabase: vi.fn().mockResolvedValue(true),
    readPokeAPICache: vi.fn().mockResolvedValue(null),
    writePokeAPICache: vi.fn().mockResolvedValue(true),
    getUserDataPath: vi.fn().mockResolvedValue('/mock/userData'),
    readGameDataCache: vi.fn().mockResolvedValue(null),
    writeGameDataCache: vi.fn().mockResolvedValue(true),
    readBattlesDatabase: vi.fn().mockResolvedValue(null),
    writeBattlesDatabase: vi.fn().mockResolvedValue(true),
    readSavedPokemonDatabase: vi.fn().mockResolvedValue(null),
    writeSavedPokemonDatabase: vi.fn().mockResolvedValue(true),
    readSettings: vi.fn().mockResolvedValue(null),
    writeSettings: vi.fn().mockResolvedValue(true),
    openExternal: vi.fn().mockResolvedValue(undefined),
    getSpritePath: vi.fn().mockResolvedValue(null),
    downloadSprite: vi.fn().mockResolvedValue(null),
    createPokepaste: vi.fn().mockResolvedValue(null),
    onUpdateStatus: vi.fn().mockReturnValue(() => {}),
    getUpdateStatus: vi.fn().mockResolvedValue(null),
    installUpdate: vi.fn().mockResolvedValue(undefined),
  };
}

beforeEach(() => {
  blockNetwork();
  window.electron = createElectronMock() as unknown as typeof window.electron;
});

afterEach(() => {
  cleanup();
});
