import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Sprint1Dashboard } from './Sprint1Dashboard.jsx';
import { EVIDENCE_CLIPS } from '../../exercises/ex0-2-derived-pagination/evidenceData.js';

const SAMPLE_DATA_LABEL =
  'Dữ liệu mẫu hư cấu, không phản ánh người hay sự việc có thật.';

const visibleTitles = () =>
  screen
    .getAllByRole('article')
    .map((article) =>
      within(article).getByRole('heading', { level: 3 }).textContent,
    );

const expectedTitles = (start, end) =>
  EVIDENCE_CLIPS.slice(start, end).map((clip) => clip.title);

const expectPage = (current, total = 3) => {
  expect(
    screen.getByText(`Trang ${current} / ${total}`),
  ).toBeInTheDocument();
};

let originalTheme;
let consoleErrorSpy;

beforeEach(() => {
  originalTheme = document.documentElement.dataset.theme;
  consoleErrorSpy = vi.spyOn(console, 'error');
});

afterEach(() => {
  const keyWarnings = consoleErrorSpy.mock.calls.filter((call) =>
    call.some(
      (arg) =>
        typeof arg === 'string' &&
        arg.includes('unique "key" prop'),
    ),
  );

  consoleErrorSpy.mockRestore();

  if (originalTheme === undefined) {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = originalTheme;
  }

  expect(keyWarnings).toHaveLength(0);
});

describe('Sprint1Dashboard', () => {
  it('renders the semantic banner and main content', () => {
    render(<Sprint1Dashboard />);

    const header = screen.getByRole('banner');
    const main = screen.getByRole('main');

    expect(
      within(header).getByRole('heading', {
        level: 1,
        name: 'Kho bằng chứng kỹ thuật',
      }),
    ).toBeInTheDocument();

    expect(
      within(header).getByText(SAMPLE_DATA_LABEL),
    ).toBeInTheDocument();

    expect(
      within(header).getByRole('button', {
        name: 'Chuyển giao diện',
      }),
    ).toBeInTheDocument();

    expect(
      within(main).getByRole('heading', {
        level: 2,
        name: 'Cảnh quay bằng chứng',
      }),
    ).toBeInTheDocument();

    expect(
      within(main).getByRole('region', {
        name: 'Kho bằng chứng',
      }),
    ).toBeInTheDocument();
  });

  it('shows page 1 with the first six clips in order by default', () => {
    render(<Sprint1Dashboard />);

    expectPage(1);
    expect(screen.getAllByRole('article')).toHaveLength(6);
    expect(visibleTitles()).toEqual(expectedTitles(0, 6));
  });

  it('navigates forward twice and backward once with the correct clips', async () => {
    const user = userEvent.setup();

    render(<Sprint1Dashboard />);

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));

    expectPage(2);
    expect(screen.getAllByRole('article')).toHaveLength(6);
    expect(visibleTitles()).toEqual(expectedTitles(6, 12));

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));

    expectPage(3);
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(visibleTitles()).toEqual(expectedTitles(12, 14));
    expect(
      screen.getByRole('button', { name: 'Trang sau' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Trang trước' }));

    expectPage(2);
    expect(screen.getAllByRole('article')).toHaveLength(6);
    expect(visibleTitles()).toEqual(expectedTitles(6, 12));
  });

  it('changes theme without changing the current page', async () => {
    const user = userEvent.setup();

    render(<Sprint1Dashboard />);

    const themeButton = screen.getByRole('button', {
      name: 'Chuyển giao diện',
    });

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(themeButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));

    expectPage(2);
    expect(visibleTitles()).toEqual(expectedTitles(6, 12));

    await user.click(themeButton);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(themeButton).toHaveAttribute('aria-pressed', 'false');
    expectPage(2);
    expect(visibleTitles()).toEqual(expectedTitles(6, 12));

    await user.click(themeButton);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(themeButton).toHaveAttribute('aria-pressed', 'true');
    expectPage(2);
  });

  it('changes page without changing the current theme', async () => {
    const user = userEvent.setup();

    render(<Sprint1Dashboard />);

    const themeButton = screen.getByRole('button', {
      name: 'Chuyển giao diện',
    });

    await user.click(themeButton);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(themeButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));

    expectPage(2);
    expect(visibleTitles()).toEqual(expectedTitles(6, 12));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(themeButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));

    expectPage(3);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(themeButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'Trang trước' }));

    expectPage(2);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(themeButton).toHaveAttribute('aria-pressed', 'false');
  });
});