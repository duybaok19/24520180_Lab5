import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signAppeal } from './signaturesApi.js';

const REEL_ID = '66b000000000000000000001';

describe('signAppeal', () => {
  let fetchMock;

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test');
    fetchMock = vi.fn(async () => ({
      status: 201,
      ok: true,
      json: async () => ({ endorsements: 4 }),
    }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it.each([[undefined], [null], ['']])(
    'throws Not signed in without calling fetch when the token is %j',
    async (token) => {
      await expect(signAppeal(REEL_ID, { token })).rejects.toThrow(new Error('Not signed in'));

      expect(fetchMock).toHaveBeenCalledTimes(0);
    },
  );

  it('posts to the signatures endpoint with the bearer token and the abort signal', async () => {
    const controller = new AbortController();

    await signAppeal(REEL_ID, { token: 'tok', signal: controller.signal });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`http://api.test/api/v2/reels/${REEL_ID}/signatures`);
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer tok');
    expect(options.signal).toBe(controller.signal);
  });

  it('encodes the reel id in the path', async () => {
    await signAppeal('a/b c', { token: 'tok' });

    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/v2/reels/a%2Fb%20c/signatures');
  });

  it('returns the new total for a 201 answer', async () => {
    await expect(signAppeal(REEL_ID, { token: 'tok' })).resolves.toStrictEqual({
      status: 'signed',
      endorsements: 4,
    });
  });

  it('returns duplicate for a 409 answer', async () => {
    fetchMock.mockResolvedValue({ status: 409, ok: false, json: async () => ({}) });

    await expect(signAppeal(REEL_ID, { token: 'tok' })).resolves.toStrictEqual({
      status: 'duplicate',
    });
  });

  it.each([[400], [401], [404], [500]])('throws for status %i', async (status) => {
    fetchMock.mockResolvedValue({ status, ok: false, json: async () => ({}) });

    await expect(signAppeal(REEL_ID, { token: 'tok' })).rejects.toThrow(
      new Error(`Sign request failed with status ${status}`),
    );
  });

  it.each([[{}], [{ endorsements: -1 }], [{ endorsements: 1.5 }], [{ endorsements: '3' }], [null]])(
    'throws when a 201 body is %j',
    async (body) => {
      fetchMock.mockResolvedValue({ status: 201, ok: true, json: async () => body });

      await expect(signAppeal(REEL_ID, { token: 'tok' })).rejects.toThrow(
        new Error('Invalid endorsements value in response'),
      );
    },
  );
});
