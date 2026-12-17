import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RecoilTelemetryHud } from './RecoilTelemetryHud.jsx';

const renderHud = (telemetry) => render(<RecoilTelemetryHud telemetry={telemetry} />);
const base = { fps: 60, verticalRecoilDeg: 14.2, syncOffsetMs: 0 };
const readCss = () =>
  readFileSync(resolve(process.cwd(), 'src/homework/hw1-telemetry/RecoilTelemetryHud.css'), 'utf8');

const luminance = (hex) => {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

describe('RecoilTelemetryHud', () => {
  it('is a labelled group with the formatted telemetry line', () => {
    renderHud(base);

    const group = screen.getByRole('group', { name: 'Telemetry HUD' });
    expect(group.classList.contains('hud-overlay-canvas')).toBe(true);
    expect(group.textContent).toContain('fps: 60.0 | verticalRecoilDeg: 14.2° | syncOffset: 0ms');
  });

  it.each([
    [60, 'NOMINAL'],
    [59.4, 'NOMINAL'],
    [59.39, 'MARGINAL'],
    [55, 'MARGINAL'],
    [54.99, 'DESYNC'],
  ])('shows the %s fps badge as %s', (fps, state) => {
    renderHud({ ...base, fps });

    const badge = screen.getByText(state, { selector: '.hud-badge' });
    expect(badge.getAttribute('data-state')).toBe(state);
  });

  it('shows exactly one badge', () => {
    const { container } = renderHud(base);

    expect(container.querySelectorAll('.hud-badge')).toHaveLength(1);
  });

  it('hides the duplicated marquee from assistive technology', () => {
    const { container } = renderHud(base);
    const marquee = container.querySelector('.hud-marquee');

    expect(marquee.getAttribute('aria-hidden')).toBe('true');
    expect(marquee.textContent).toContain('fps: 60.0');
  });
});

describe('RecoilTelemetryHud stylesheet', () => {
  it('animates the marquee with a keyframes rule and respects reduced motion', () => {
    const css = readCss();

    expect(css).toMatch(/@keyframes hud-marquee\s*\{/);
    expect(css).toMatch(/animation:[^;]*hud-marquee/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation:\s*none/);
  });

  it('scopes every selector under a hud- class', () => {
    const css = readCss()
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
      .replace(/@media[^{]+\{/g, '');
    const selectors = [...css.matchAll(/([^{}]+)\{/g)]
      .flatMap(([, prelude]) => prelude.split(','))
      .map((selector) => selector.trim())
      .filter(Boolean);

    expect(selectors.length).toBeGreaterThan(0);
    expect(selectors.filter((selector) => !/^\.hud-/.test(selector))).toStrictEqual([]);
  });

  it.each(['NOMINAL', 'MARGINAL', 'DESYNC'])(
    'gives the %s badge at least 4.5:1 contrast',
    (state) => {
      const css = readCss();
      const rule = new RegExp(`\\.hud-badge\\[data-state=['"]${state}['"]\\]\\s*\\{([^}]*)\\}`).exec(css);

      expect(rule).not.toBeNull();
      const color = /(?:^|[;\s])color:\s*(#[0-9a-fA-F]{6})/.exec(rule[1]);
      const background = /background(?:-color)?:\s*(#[0-9a-fA-F]{6})/.exec(rule[1]);
      expect(color).not.toBeNull();
      expect(background).not.toBeNull();
      expect(contrast(color[1], background[1])).toBeGreaterThanOrEqual(4.5);
    },
  );
});
