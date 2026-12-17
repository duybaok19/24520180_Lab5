import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { describe, expect, it } from 'vitest';

const css = readFileSync(
  resolve(process.cwd(), 'src/homework/hw3-adaptive-chat/Homework3Chat.css'),
  'utf8',
);

const variable = (name) => {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  if (!match) throw new Error(`Missing --${name}`);
  return match[1];
};

const channel = (value) => {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((start) => channel(Number.parseInt(hex.slice(start, start + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

describe('Homework3Chat.css', () => {
  it('declares the chatWorkspace inline-size container', () => {
    expect(css).toMatch(/\.hw3-workspace\s*{[^}]*container:\s*chatWorkspace\s*\/\s*inline-size\s*;/);
  });

  it('switches to a drawer at 600px container width', () => {
    expect(css).toContain('@container chatWorkspace (max-width: 600px)');
    expect(css).toMatch(/nav\[data-open='false'\]\s*{[^}]*display:\s*none/);
    expect(css).toMatch(/nav\[data-open='true'\]\s*{[^}]*display:\s*flex/);
  });

  it('hides the toggle by default and shows it inside the narrow container', () => {
    const base = css.slice(0, css.indexOf('@container'));
    const narrow = css.slice(css.indexOf('@container'));
    expect(base).toMatch(/\.hw3-drawer-toggle\s*{[^}]*display:\s*none/);
    expect(narrow).toMatch(/\.hw3-drawer-toggle\s*{[^}]*display:\s*inline-flex/);
  });

  it('gives buttons and inputs 44px touch targets', () => {
    expect(css).toMatch(/button,\s*\.hw3 input\s*{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.hw3 button\s*{[^}]*min-width:\s*44px/);
  });

  it('has a visible focus indicator', () => {
    expect(css).toMatch(/:focus-visible\s*{[^}]*outline:\s*3px solid/);
  });

  it.each([
    ['text on background', 'hw3-text', 'hw3-bg'],
    ['button text on button background', 'hw3-button-text', 'hw3-button-bg'],
    ['selected text on selected background', 'hw3-selected-text', 'hw3-selected-bg'],
  ])('keeps %s at 4.5:1 or better', (_label, foreground, background) => {
    expect(contrast(variable(foreground), variable(background))).toBeGreaterThanOrEqual(4.5);
  });
});
