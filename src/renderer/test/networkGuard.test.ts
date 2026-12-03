import { describe, it, expect, vi, afterEach } from 'vitest';

describe('shared test setup network guard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects fetch by default so an unstubbed test never reaches the network', async () => {
    await expect(fetch('https://pokeapi.co/api/v2/pokemon/1')).rejects.toThrow(
      /network access is disabled in tests/,
    );
  });

  it('lets a test opt back in with vi.stubGlobal', async () => {
    const stub = vi.fn().mockResolvedValue(new Response('ok'));
    vi.stubGlobal('fetch', stub);
    const res = await fetch('https://example.test/');
    expect(await res.text()).toBe('ok');
  });

  it('re-applies the guard after a previous test unstubbed globals', async () => {
    await expect(fetch('https://example.test/')).rejects.toThrow(
      /network access is disabled in tests/,
    );
  });
});
