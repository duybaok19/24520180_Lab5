import { ReelsFeed } from '../../exercises/ex1-1-reels-frontend/ReelsFeed.jsx';
import { SAMPLE_REELS } from '../../exercises/ex1-1-reels-frontend/reelsData.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { endorseReel } from './endorseApi.js';

vi.mock('./endorseApi.js', () => ({
  endorseReel: vi.fn(),
}));

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe('ReelEndorseIntegration', () => {
  it('renders an independent endorse button and count in each reel', () => {
    render(<ReelsFeed reels={SAMPLE_REELS.slice(0, 2)} />);

    const articles = screen.getAllByRole('article');

    expect(articles).toHaveLength(2);

    expect(within(articles[0]).getByRole('button', { name: 'Ủng hộ' }))
      .toBeInTheDocument();
    expect(within(articles[0]).getByText('0 lượt ủng hộ'))
      .toBeInTheDocument();

    expect(within(articles[1]).getByRole('button', { name: 'Ủng hộ' }))
      .toBeInTheDocument();
    expect(within(articles[1]).getByText('3 lượt ủng hộ'))
      .toBeInTheDocument();
  });

  it('updates only the second reel with the server-returned count', async () => {
    const user = userEvent.setup();
    endorseReel.mockResolvedValue(77);

    render(<ReelsFeed reels={SAMPLE_REELS.slice(0, 2)} />);

    const articles = screen.getAllByRole('article');
    await user.click(
      within(articles[1]).getByRole('button', { name: 'Ủng hộ' }),
    );

    expect(endorseReel).toHaveBeenCalledTimes(1);
    expect(endorseReel).toHaveBeenCalledWith(SAMPLE_REELS[1]._id, {
      signal: expect.any(AbortSignal),
    });

    expect(await within(articles[1]).findByText('77 lượt ủng hộ'))
      .toBeInTheDocument();
    expect(within(articles[0]).getByText('0 lượt ủng hộ'))
      .toBeInTheDocument();
  });

  it('does not trigger video playback when the endorse button is clicked', async () => {
    const user = userEvent.setup();
    endorseReel.mockResolvedValue(4);

    render(<ReelsFeed reels={SAMPLE_REELS.slice(0, 2)} />);

    const article = screen.getAllByRole('article')[1];
    const playButton = within(article).getByRole('button', {
      name: 'Phát video',
    });
    const videoElement = article.querySelector('video');

    videoElement.play = vi.fn();

    await user.click(within(article).getByRole('button', { name: 'Ủng hộ' }));

    expect(playButton).toHaveAttribute('aria-pressed', 'false');
    expect(videoElement.play).not.toHaveBeenCalled();
  });

  it('shows an error alert only in the clicked reel and keeps its count', async () => {
    const user = userEvent.setup();
    endorseReel.mockRejectedValue(new Error('boom'));

    render(<ReelsFeed reels={SAMPLE_REELS.slice(0, 2)} />);

    const articles = screen.getAllByRole('article');

    await user.click(
      within(articles[1]).getByRole('button', { name: 'Ủng hộ' }),
    );

    expect(await within(articles[1]).findByRole('alert'))
      .toHaveTextContent('Không thể ủng hộ, thử lại');
    expect(within(articles[1]).getByText('3 lượt ủng hộ'))
      .toBeInTheDocument();
    expect(within(articles[0]).queryByRole('alert'))
      .not.toBeInTheDocument();
  });

  it('renders exactly two buttons in each reel article', () => {
    render(<ReelsFeed reels={SAMPLE_REELS.slice(0, 2)} />);

    const articles = screen.getAllByRole('article');

    for (const article of articles) {
      expect(within(article).getAllByRole('button')).toHaveLength(2);
      expect(within(article).getByRole('button', { name: 'Phát video' }))
        .toBeInTheDocument();
      expect(within(article).getByRole('button', { name: 'Ủng hộ' }))
        .toBeInTheDocument();
    }
  });
});