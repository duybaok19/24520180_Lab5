import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { describe, expect, it } from 'vitest';

const readPublic = (name) => readFileSync(resolve(process.cwd(), 'public', name), 'utf8');

describe('public/robots.txt', () => {
  const lines = () => readPublic('robots.txt').split('\n').map((line) => line.trim());

  it('applies to every crawler', () => {
    expect(lines()).toContain('User-agent: *');
  });

  it('allows the site and the agent directory but blocks the API', () => {
    expect(lines()).toContain('Allow: /');
    expect(lines()).toContain('Allow: /llms.txt');
    expect(lines()).toContain('Disallow: /api/');
  });

  it('does not block the whole site', () => {
    expect(lines()).not.toContain('Disallow: /');
  });
});

describe('public/llms.txt', () => {
  it.each(['queryEvidenceTelemetry', 'compareBanTimeline', 'draftCommunityAppeal'])(
    'documents the %s tool',
    (name) => {
      expect(readPublic('llms.txt')).toContain(name);
    },
  );

  it('states which tools are read-only and which need confirmation', () => {
    const text = readPublic('llms.txt');

    expect(text).toMatch(/queryEvidenceTelemetry[^\n]*read-only/i);
    expect(text).toMatch(/compareBanTimeline[^\n]*read-only/i);
    expect(text).toMatch(/draftCommunityAppeal[^\n]*confirm/i);
  });

  it('keeps the rate limit and the untrusted content policy', () => {
    const text = readPublic('llms.txt');

    expect(text).toContain('## Rate limits');
    expect(text).toMatch(/untrusted/i);
  });
});
