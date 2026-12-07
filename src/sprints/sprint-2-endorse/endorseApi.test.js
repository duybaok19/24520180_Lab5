import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { endorseReel } from './endorseApi.js';

function createResponse({
  ok = true,
  status = 200,
  body = { endorsements: 5 },
} = {}) {
  return {
    ok,
    status,
    json: vi.fn().mockResolvedValue(body),
  };
}

describe('endorseReel', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.stubEnv('VITE_API_URL', 'http://api.test');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('sends a bodyless PATCH with the same abort signal and returns endorsements', async () => {
    const signal = new AbortController().signal;
    fetch.mockResolvedValue(createResponse({ body: { endorsements: 12 } }));

    await expect(endorseReel('reel-123', { signal })).resolves.toBe(12);

    expect(fetch).toHaveBeenCalledTimes(1);

    const [url, options] = fetch.mock.calls[0];

    expect(url).toBe('http://api.test/api/v2/reels/reel-123/endorse');
    expect(options.method).toBe('PATCH');
    expect(options.signal).toBe(signal);
    expect(options.body).toBeUndefined();
  });

  it('encodes special characters in the reel id', async () => {
    fetch.mockResolvedValue(createResponse());

    await endorseReel('a/b?c', { signal: undefined });

    expect(fetch.mock.calls[0][0]).toBe(
      'http://api.test/api/v2/reels/a%2Fb%3Fc/endorse',
    );
  });

  it('accepts zero as a valid endorsements value', async () => {
    fetch.mockResolvedValue(createResponse({ body: { endorsements: 0 } }));

    await expect(endorseReel('reel-123', { signal: undefined })).resolves.toBe(0);
  });

  it('rejects with an error containing the HTTP status when the response is not ok', async () => {
    fetch.mockResolvedValue(
      createResponse({ ok: false, status: 404, body: { error: 'Reel not found' } }),
    );

    await expect(
      endorseReel('reel-123', { signal: undefined }),
    ).rejects.toThrow('404');
  });

  it.each([
    ['missing', {}],
    ['string', { endorsements: '5' }],
    ['negative', { endorsements: -1 }],
    ['fractional', { endorsements: 1.5 }],
    ['NaN', { endorsements: NaN }],
    ['Infinity', { endorsements: Infinity }],
    ['null', { endorsements: null }],
    ['a null body', null],
  ])('rejects after reading the body when endorsements is %s', async (_label, body) => {
    const response = createResponse({ body });
    fetch.mockResolvedValue(response);

    await expect(
      endorseReel('reel-123', { signal: undefined }),
    ).rejects.toBeInstanceOf(Error);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(response.json).toHaveBeenCalledTimes(1);
  });

  it('rejects when the response body is not valid JSON', async () => {
    const response = createResponse();
    response.json.mockRejectedValue(new SyntaxError('Unexpected token <'));
    fetch.mockResolvedValue(response);

    await expect(
      endorseReel('reel-123', { signal: undefined }),
    ).rejects.toBeInstanceOf(Error);
  });

  it('propagates a fetch network rejection unchanged', async () => {
    const networkError = new TypeError('Network unavailable');
    fetch.mockRejectedValue(networkError);

    await expect(
      endorseReel('reel-123', { signal: undefined }),
    ).rejects.toBe(networkError);
  });

  it('propagates an AbortError unchanged', async () => {
    const abortError = new DOMException('Request aborted', 'AbortError');
    fetch.mockRejectedValue(abortError);

    await expect(
      endorseReel('reel-123', { signal: undefined }),
    ).rejects.toBe(abortError);
  });

  it('reports only the status in the error message, never the request URL', async () => {
    fetch.mockResolvedValue(createResponse({ ok: false, status: 500 }));

    let caughtError;

    try {
      await endorseReel('a/b?c', { signal: undefined });
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(Error);
    expect(caughtError.message).toContain('500');
    expect(caughtError.message).not.toContain('api.test');
    expect(caughtError.message).not.toContain('/api/v2/reels');
  });
});