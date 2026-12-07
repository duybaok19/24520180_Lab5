import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { renderSpy } = vi.hoisted(() => ({
  renderSpy: vi.fn(),
}));

vi.mock('../../exercises/ex0-1-split-context/ThemeToggle.jsx', () => ({
  ThemeToggle: function MockThemeToggle() {
    renderSpy();

    return <button type="button">Chuyển giao diện</button>;
  },
}));

import { Sprint1Dashboard } from './Sprint1Dashboard.jsx';
import { EVIDENCE_CLIPS } from '../../exercises/ex0-2-derived-pagination/evidenceData.js';

const expectedTitles = (start, end) =>
  EVIDENCE_CLIPS.slice(start, end).map((clip) => clip.title);

const expectPage = (current) => {
  expect(
    screen.getByText(`Trang ${current} / 3`),
  ).toBeInTheDocument();
};

const visibleTitles = () =>
  screen
    .getAllByRole('article')
    .map((article) =>
      within(article).getByRole('heading', { level: 3 }).textContent,
    );

describe('ThemeToggle render isolation', () => {
  it('does not rerender ThemeToggle when the user changes pagination', async () => {
    const user = userEvent.setup();

    renderSpy.mockClear();

    render(<Sprint1Dashboard />);

    const baseline = renderSpy.mock.calls.length;

    expect(baseline).toBeGreaterThanOrEqual(1);
    expectPage(1);
    expect(visibleTitles()).toEqual(expectedTitles(0, 6));

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));

    expectPage(2);
    expect(visibleTitles()).toEqual(expectedTitles(6, 12));
    expect(renderSpy).toHaveBeenCalledTimes(baseline);

    await user.click(screen.getByRole('button', { name: 'Trang sau' }));

    expectPage(3);
    expect(visibleTitles()).toEqual(expectedTitles(12, 14));
    expect(renderSpy).toHaveBeenCalledTimes(baseline);

    await user.click(screen.getByRole('button', { name: 'Trang trước' }));

    expectPage(2);
    expect(visibleTitles()).toEqual(expectedTitles(6, 12));
    expect(renderSpy).toHaveBeenCalledTimes(baseline);
  });
});