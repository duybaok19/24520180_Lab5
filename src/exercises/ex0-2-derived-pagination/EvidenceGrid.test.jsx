import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { EvidenceGrid } from './EvidenceGrid.jsx';
import { EVIDENCE_CLIPS } from './evidenceData.js';

const titlesOf = (clips) => clips.map((clip) => clip.title);

const visibleTitles = () =>
  screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);

const prevButton = () => screen.getByRole('button', { name: 'Trang trước' });
const nextButton = () => screen.getByRole('button', { name: 'Trang sau' });

const expectPageLabel = (current, total) =>
  expect(screen.getByText(`Trang ${current} / ${total}`)).toBeInTheDocument();

function renderGrid(props = {}) {
  const onPageChange = props.onPageChange ?? vi.fn();
  const baseProps = { clips: EVIDENCE_CLIPS, page: 1, onPageChange, ...props };
  const utils = render(<EvidenceGrid {...baseProps} />);

  return {
    ...utils,
    onPageChange,
    rerenderGrid: (next = {}) =>
      utils.rerender(<EvidenceGrid {...baseProps} {...next} />),
  };
}

// React chỉ cảnh báo thiếu key MỘT lần cho mỗi component trong cả file,
// nên phải canh ở afterEach cho mọi test thay vì một test riêng.
let consoleError;

beforeEach(() => {
  consoleError = vi.spyOn(console, 'error');
});

afterEach(() => {
  const keyWarnings = consoleError.mock.calls.filter((call) =>
    call.some(
      (arg) => typeof arg === 'string' && /unique "key" prop/.test(arg),
    ),
  );
  consoleError.mockRestore();
  expect(keyWarnings).toHaveLength(0);
});

describe('EvidenceGrid', () => {
  describe('slicing with pageSize 6', () => {
    it.each([
      [1, 0, 6],
      [2, 6, 12],
      [3, 12, 14],
    ])('page %i shows clips [%i, %i) in order', (page, start, end) => {
      renderGrid({ page, pageSize: 6 });

      expect(visibleTitles()).toEqual(
        titlesOf(EVIDENCE_CLIPS.slice(start, end)),
      );
      expect(screen.getAllByRole('article')).toHaveLength(end - start);
      expectPageLabel(page, 3);
    });

    it('uses pageSize 6 when pageSize is omitted', () => {
      renderGrid({ page: 2 });

      expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(6, 12)));
      expectPageLabel(2, 3);
    });
  });

  describe('slicing with pageSize 5', () => {
    it.each([
      [1, 0, 5],
      [2, 5, 10],
      [3, 10, 14],
    ])('page %i shows clips [%i, %i) in order', (page, start, end) => {
      renderGrid({ page, pageSize: 5 });

      expect(visibleTitles()).toEqual(
        titlesOf(EVIDENCE_CLIPS.slice(start, end)),
      );
      expectPageLabel(page, 3);
    });
  });

  describe('page clamping', () => {
    it.each([
      [0, 1],
      [-3, 1],
      [1.5, 1],
      [NaN, 1],
      [99, 3],
    ])('clamps page %s to page %i', (inputPage, expectedPage) => {
      renderGrid({ page: inputPage, pageSize: 6 });

      const start = (expectedPage - 1) * 6;
      expectPageLabel(expectedPage, 3);
      expect(visibleTitles()).toEqual(
        titlesOf(EVIDENCE_CLIPS.slice(start, start + 6)),
      );
    });
  });

  describe('pagination buttons', () => {
    it.each([
      [1, true, false],
      [2, false, false],
      [3, false, true],
    ])(
      'on page %i: previous disabled=%s, next disabled=%s',
      (page, prevDisabled, nextDisabled) => {
        renderGrid({ page, pageSize: 6 });

        expect(prevButton().disabled).toBe(prevDisabled);
        expect(nextButton().disabled).toBe(nextDisabled);
      },
    );

    it('uses type="button" for both buttons', () => {
      renderGrid({ page: 2 });

      expect(prevButton()).toHaveAttribute('type', 'button');
      expect(nextButton()).toHaveAttribute('type', 'button');
    });

    it('calls onPageChange(3) once when clicking next on page 2 and does not change page by itself', async () => {
      const user = userEvent.setup();
      const { onPageChange } = renderGrid({ page: 2 });

      await user.click(nextButton());

      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange).toHaveBeenCalledWith(3);
      expectPageLabel(2, 3);
      expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(6, 12)));
    });

    it('calls onPageChange(1) once when clicking previous on page 2 and does not change page by itself', async () => {
      const user = userEvent.setup();
      const { onPageChange } = renderGrid({ page: 2 });

      await user.click(prevButton());

      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange).toHaveBeenCalledWith(1);
      expectPageLabel(2, 3);
      expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(6, 12)));
    });

    it('does not call onPageChange when clicking a disabled button', async () => {
      const user = userEvent.setup();
      const first = renderGrid({ page: 1 });

      await user.click(prevButton());
      expect(first.onPageChange).not.toHaveBeenCalled();
      first.unmount();

      const last = renderGrid({ page: 3 });

      await user.click(nextButton());
      expect(last.onPageChange).not.toHaveBeenCalled();
    });

    it('calls onPageChange relative to the clamped page, not the raw prop', async () => {
      const user = userEvent.setup();
      const { onPageChange } = renderGrid({ page: 99 });

      await user.click(prevButton());

      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange).toHaveBeenCalledWith(2);
    });
  });

  it('works when the parent owns the page state (next, next, previous)', async () => {
    const user = userEvent.setup();

    function Parent() {
      const [page, setPage] = useState(1);
      return (
        <EvidenceGrid
          clips={EVIDENCE_CLIPS}
          page={page}
          pageSize={6}
          onPageChange={setPage}
        />
      );
    }

    render(<Parent />);
    expectPageLabel(1, 3);
    expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(0, 6)));

    await user.click(nextButton());
    expectPageLabel(2, 3);
    expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(6, 12)));

    await user.click(nextButton());
    expectPageLabel(3, 3);
    expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(12, 14)));
    expect(nextButton()).toBeDisabled();

    await user.click(prevButton());
    expectPageLabel(2, 3);
    expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(6, 12)));
  });

  describe('empty clips', () => {
    it('shows the empty message, no list, page 1 / 1 and both buttons disabled', () => {
      renderGrid({ clips: [], page: 1 });

      expect(screen.getByText('Chưa có bằng chứng')).toBeInTheDocument();
      expect(screen.queryByRole('list')).not.toBeInTheDocument();
      expect(screen.queryAllByRole('article')).toHaveLength(0);
      expectPageLabel(1, 1);
      expect(prevButton()).toBeDisabled();
      expect(nextButton()).toBeDisabled();
    });

    it('still shows page 1 / 1 when an out-of-range page is passed with empty clips', () => {
      renderGrid({ clips: [], page: 5 });

      expectPageLabel(1, 1);
      expect(screen.getByText('Chưa có bằng chứng')).toBeInTheDocument();
    });
  });

  describe('derived in render (no stale state, no effect)', () => {
    it('clamps to the new last page when clips shrink and does not call onPageChange', () => {
      const { rerenderGrid, onPageChange } = renderGrid({ page: 3 });

      expectPageLabel(3, 3);
      expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(12, 14)));

      const shorter = EVIDENCE_CLIPS.slice(0, 2);
      rerenderGrid({ clips: shorter });

      expectPageLabel(1, 1);
      expect(visibleTitles()).toEqual(titlesOf(shorter));
      expect(onPageChange).not.toHaveBeenCalled();
    });

    it('follows the page prop when it changes between renders', () => {
      const { rerenderGrid } = renderGrid({ page: 1 });
      expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(0, 6)));

      rerenderGrid({ page: 3 });
      expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(12, 14)));

      rerenderGrid({ page: 2 });
      expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(6, 12)));
    });

    it('does not mutate the clips array it receives', () => {
      const frozen = Object.freeze([...EVIDENCE_CLIPS]);

      expect(() => renderGrid({ clips: frozen, page: 2 })).not.toThrow();
      expect(visibleTitles()).toEqual(titlesOf(EVIDENCE_CLIPS.slice(6, 12)));
    });
  });

  describe('semantics', () => {
    it('renders section[aria-label] > ul > li > article and an <output> label', () => {
      renderGrid({ page: 1 });

      const section = screen.getByRole('region', { name: 'Kho bằng chứng' });
      const list = within(section).getByRole('list');
      const items = within(list).getAllByRole('listitem');

      expect(items).toHaveLength(6);
      items.forEach((item) => {
        expect(within(item).getByRole('article')).toBeInTheDocument();
      });
      expect(screen.getByText('Trang 1 / 3').tagName).toBe('OUTPUT');
    });

    it('renders each card with an h3 title, the tag and fps', () => {
      renderGrid({ page: 2 });

      const articles = screen.getAllByRole('article');
      expect(articles).toHaveLength(6);

      articles.forEach((article, index) => {
        const clip = EVIDENCE_CLIPS[index + 6];

        expect(
          within(article).getByRole('heading', { level: 3, name: clip.title }),
        ).toBeInTheDocument();
        expect(article).toHaveTextContent(clip.tag);
        expect(article).toHaveTextContent('fps');
        expect(article).toHaveTextContent(String(clip.fps));
      });
    });
  });
});