import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';

import { ReelsFeed } from './ReelsFeed.jsx';
import { SAMPLE_REELS } from './reelsData.js';

class FakeIO {
  static instances = [];

  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
    this.observe = vi.fn();
    this.disconnect = vi.fn();

    FakeIO.instances.push(this);
  }
}

let consoleErrorSpy;

beforeEach(() => {
  FakeIO.instances = [];
  vi.stubGlobal('IntersectionObserver', FakeIO);
  consoleErrorSpy = vi.spyOn(console, 'error');
});

afterEach(() => {
  const keyWarnings = consoleErrorSpy.mock.calls
    .flat()
    .filter(
      (message) =>
        typeof message === 'string' && message.includes('unique "key" prop'),
    );

  vi.restoreAllMocks();
  vi.unstubAllGlobals();

  expect(keyWarnings).toHaveLength(0);
});

describe('ReelsFeed', () => {
  it('render region có tên "Danh sách reel" và có thể focus bằng bàn phím', () => {
    render(<ReelsFeed reels={SAMPLE_REELS} />);

    const region = screen.getByRole('region', { name: 'Danh sách reel' });

    expect(region.tagName).toBe('SECTION');
    expect(region).toHaveAttribute('tabindex', '0');
  });

  it('render đủ 6 article, đúng thứ tự tiêu đề và tạo 6 observer', () => {
    render(<ReelsFeed reels={SAMPLE_REELS} />);

    const region = screen.getByRole('region', { name: 'Danh sách reel' });

    const articles = within(region).getAllByRole('article');
    const headings = within(region).getAllByRole('heading', { level: 2 });

    expect(articles).toHaveLength(6);
    expect(headings.map((heading) => heading.textContent)).toEqual(
      SAMPLE_REELS.map((reel) => reel.title),
    );
    expect(FakeIO.instances).toHaveLength(6);

    FakeIO.instances.forEach((observer) => {
      expect(observer.observe).toHaveBeenCalledTimes(1);
    });
  });

  it('render trạng thái rỗng nhưng vẫn giữ region và không có article', () => {
    render(<ReelsFeed reels={[]} />);

    const region = screen.getByRole('region', { name: 'Danh sách reel' });

    expect(within(region).getByText('Chưa có reel')).toBeInTheDocument();
    expect(within(region).queryByRole('article')).not.toBeInTheDocument();
    expect(region).toHaveAttribute('tabindex', '0');
    expect(FakeIO.instances).toHaveLength(0);
  });

  it('khi giảm từ 6 xuống 3 reel, chỉ disconnect 3 observer của reel bị gỡ', () => {
    const { rerender } = render(<ReelsFeed reels={SAMPLE_REELS} />);

    expect(FakeIO.instances).toHaveLength(6);

    const keptObservers = FakeIO.instances.slice(0, 3);
    const removedObservers = FakeIO.instances.slice(3, 6);

    rerender(<ReelsFeed reels={SAMPLE_REELS.slice(0, 3)} />);

    const region = screen.getByRole('region', { name: 'Danh sách reel' });

    expect(within(region).getAllByRole('article')).toHaveLength(3);
    expect(FakeIO.instances).toHaveLength(6);

    keptObservers.forEach((observer) => {
      expect(observer.disconnect).not.toHaveBeenCalled();
    });

    removedObservers.forEach((observer) => {
      expect(observer.disconnect).toHaveBeenCalledTimes(1);
    });
  });
});

// ---- Hợp đồng CSS -------------------------------------------------------
// Vitest thay mọi file CSS (kể cả import ?raw) bằng chuỗi rỗng, còn
// import.meta.url trong môi trường jsdom không phải địa chỉ file://.
// Nên đọc file từ đĩa theo đường dẫn tính từ thư mục gốc dự án.
const reelsCss = readFileSync(
  resolve(process.cwd(), 'src/exercises/ex1-1-reels-frontend/Reels.css'),
  'utf8',
);

// Rule gốc là rule nằm ngoài @media. Khối @media đòi đóng ngoặc ở đầu dòng.
const baseCss = reelsCss.replace(/@media[^{]*\{[\s\S]*?\n\}/g, '');

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Gom thân của mọi rule mà danh sách selector chứa đúng `selector`
// (không khớp .a .selector, .selector:hover, hay .selector-khac).
const bodyOf = (css, selector) => {
  const rule = new RegExp(
    `(?<=(?:^|[},/])\\s*)${escapeRegExp(selector)}\\s*(?:,[^{}]*)?\\{([^}]*)\\}`,
    'g',
  );

  return [...css.matchAll(rule)].map((match) => match[1]).join('\n');
};

// Khớp đúng tên thuộc tính: height không khớp min-height, width không khớp max-width.
const declares = (body, property, value) =>
  new RegExp(`(?<![\\w-])${property}\\s*:\\s*${value}\\s*;`).test(body);

describe('Reels.css contract', () => {
  it('.reels-feed có chiều cao viewport và cuộn theo trục dọc với snap mandatory', () => {
    const body = bodyOf(baseCss, '.reels-feed');

    expect(declares(body, 'height', '100dvh')).toBe(true);
    expect(declares(body, 'overflow-y', 'scroll')).toBe(true);
    expect(declares(body, 'scroll-snap-type', 'y\\s+mandatory')).toBe(true);
  });

  it('.reel-card có scroll-snap-align start và chiều cao bằng viewport', () => {
    const body = bodyOf(baseCss, '.reel-card');

    expect(declares(body, 'scroll-snap-align', 'start')).toBe(true);
    expect(declares(body, 'height', '100dvh')).toBe(true);
  });

  it('.reel-video dùng object-fit cover và chiếm toàn bộ chiều rộng, chiều cao', () => {
    const body = bodyOf(baseCss, '.reel-video');

    expect(declares(body, 'object-fit', 'cover')).toBe(true);
    expect(declares(body, 'width', '100%')).toBe(true);
    expect(declares(body, 'height', '100%')).toBe(true);
  });

  it('keyframes marquee chạy bằng translate3d từ 0 đến -50%', () => {
    const keyframes = reelsCss.match(/@keyframes\s+marquee\s*\{([\s\S]*?)\n\}/);

    expect(keyframes).not.toBeNull();
    expect(keyframes[1]).toMatch(/from\s*\{[^}]*translate3d\(\s*0[^)]*\)/);
    expect(keyframes[1]).toMatch(/to\s*\{[^}]*translate3d\(\s*-50%[^)]*\)/);
  });

  it('.ticker-track lặp marquee vô hạn và khai báo will-change transform', () => {
    const body = bodyOf(baseCss, '.ticker-track');

    expect(body).toMatch(
      /(?<![\w-])animation\s*:[^;]*\bmarquee\b[^;]*\binfinite\b[^;]*;/,
    );
    expect(declares(body, 'will-change', 'transform')).toBe(true);
  });

  it('tắt animation và đặt transform none cho ticker-track khi bật reduced motion', () => {
    const media = reelsCss.match(
      /@media\s*\(prefers-reduced-motion\s*:\s*reduce\)\s*\{([\s\S]*?)\n\}/i,
    );

    expect(media).not.toBeNull();

    const body = bodyOf(media[1], '.ticker-track');

    expect(declares(body, 'animation', 'none')).toBe(true);
    expect(declares(body, 'transform', 'none')).toBe(true);
  });

  it('không sử dụng react-ticker hoặc !important', () => {
    expect(reelsCss.trim()).not.toBe('');
    expect(reelsCss).not.toMatch(/react-ticker/i);
    expect(reelsCss).not.toContain('!important');
  });
});