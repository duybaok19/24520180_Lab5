import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReelCard } from './ReelCard.jsx';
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

  trigger(isIntersecting) {
    act(() => {
      this.callback(
        [{ isIntersecting, target: this.observe.mock.calls[0]?.[0] }],
        this,
      );
    });
  }
}

function setup(reel = SAMPLE_REELS[0]) {
  const result = render(<ReelCard reel={reel} />);
  const video = result.container.querySelector('video');

  video.play = vi.fn().mockResolvedValue(undefined);
  video.pause = vi.fn();

  return { ...result, video };
}

const playButton = () => screen.getByRole('button', { name: 'Phát video' });

describe('ReelCard', () => {
  beforeEach(() => {
    FakeIO.instances = [];
    vi.stubGlobal('IntersectionObserver', FakeIO);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders semantic article, title and video with required attributes', () => {
    const reel = SAMPLE_REELS[0];
    const { container } = setup(reel);

    const article = container.querySelector('article.reel-card');
    const video = container.querySelector('video');

    expect(article).not.toBeNull();
    expect(article).toContainElement(
      screen.getByRole('heading', { level: 2, name: reel.title }),
    );

    expect(video).toHaveAttribute('src', reel.videoUrl);
    expect(video).toHaveAttribute('loop');
    expect(video).toHaveAttribute('playsinline');
    expect(video).toHaveAttribute('preload', 'metadata');
    expect(video).not.toHaveAttribute('autoplay');
  });

  it('creates exactly one observer with threshold 0.75 and observes its article', () => {
    const reel = SAMPLE_REELS[0];
    const { container, rerender } = setup(reel);

    expect(FakeIO.instances).toHaveLength(1);

    const observer = FakeIO.instances[0];
    const article = container.querySelector('article.reel-card');

    expect(observer.options).toEqual({ threshold: 0.75 });
    expect(observer.observe).toHaveBeenCalledTimes(1);
    expect(observer.observe).toHaveBeenCalledWith(article);

    rerender(<ReelCard reel={reel} />);

    expect(FakeIO.instances).toHaveLength(1);
    expect(observer.observe).toHaveBeenCalledTimes(1);
  });

  it('does not play before intersecting the viewport', () => {
    const { video } = setup();

    expect(video.play).not.toHaveBeenCalled();
    expect(playButton()).toHaveAttribute('aria-pressed', 'false');
  });

  it('plays unmuted when intersecting and sets aria-pressed to true after resolve', async () => {
    const { video } = setup();

    expect(video.muted).toBe(false);

    FakeIO.instances[0].trigger(true);

    expect(video.play).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(playButton()).toHaveAttribute('aria-pressed', 'true');
    });
    expect(video.muted).toBe(false);
  });

  it('pauses when no longer intersecting and sets aria-pressed to false', async () => {
    const { video } = setup();

    FakeIO.instances[0].trigger(true);

    await waitFor(() => {
      expect(playButton()).toHaveAttribute('aria-pressed', 'true');
    });

    FakeIO.instances[0].trigger(false);

    expect(video.pause).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(playButton()).toHaveAttribute('aria-pressed', 'false');
    });
  });

  it('mutes and retries once when autoplay is rejected, then marks playing on resolve', async () => {
    const { video } = setup();
    video.play
      .mockRejectedValueOnce(new Error('Autoplay blocked'))
      .mockResolvedValueOnce(undefined);

    expect(video.muted).toBe(false);

    FakeIO.instances[0].trigger(true);

    await waitFor(() => {
      expect(video.play).toHaveBeenCalledTimes(2);
      expect(video.muted).toBe(true);
      expect(playButton()).toHaveAttribute('aria-pressed', 'true');
    });
  });

  it('does not throw or remain playing when both autoplay attempts reject', async () => {
    const { video } = setup();
    video.play
      .mockRejectedValueOnce(new Error('Autoplay blocked'))
      .mockRejectedValueOnce(new Error('Retry blocked'));

    expect(() => FakeIO.instances[0].trigger(true)).not.toThrow();

    await waitFor(() => {
      expect(video.play).toHaveBeenCalledTimes(2);
      expect(video.muted).toBe(true);
      expect(playButton()).toHaveAttribute('aria-pressed', 'false');
    });
  });

  it('does not mark playing when play() resolves after the card already left the viewport', async () => {
    const { video } = setup();
    let resolvePlay;
    video.play.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePlay = resolve;
      }),
    );

    FakeIO.instances[0].trigger(true);
    FakeIO.instances[0].trigger(false);

    expect(video.pause).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvePlay();
    });

    expect(playButton()).toHaveAttribute('aria-pressed', 'false');
    expect(video.play).toHaveBeenCalledTimes(1);
  });

  it('does not retry playback when autoplay rejects after the card already left the viewport', async () => {
    const { video } = setup();
    let rejectPlay;
    video.play.mockReturnValueOnce(
      new Promise((_, reject) => {
        rejectPlay = reject;
      }),
    );

    FakeIO.instances[0].trigger(true);
    FakeIO.instances[0].trigger(false);

    await act(async () => {
      rejectPlay(new Error('Autoplay blocked'));
    });

    expect(video.play).toHaveBeenCalledTimes(1);
    expect(playButton()).toHaveAttribute('aria-pressed', 'false');
  });

  it('toggles playback from the button without changing its accessible name', async () => {
    const user = userEvent.setup();
    const { video } = setup();
    const button = playButton();

    await user.click(button);

    await waitFor(() => {
      expect(video.play).toHaveBeenCalledTimes(1);
      expect(button).toHaveAttribute('aria-pressed', 'true');
    });
    expect(button).toHaveAccessibleName('Phát video');

    await user.click(button);

    expect(video.pause).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAccessibleName('Phát video');
  });

  it('disconnects the observer exactly once on unmount', () => {
    const { unmount } = setup();
    const observer = FakeIO.instances[0];

    unmount();

    expect(observer.disconnect).toHaveBeenCalledTimes(1);
  });

  it('renders two ticker copies and hides the duplicate from screen readers', () => {
    const reel = SAMPLE_REELS[0];
    const { container } = setup(reel);
    const ticker = container.querySelector('.ticker');
    const copies = ticker.querySelectorAll('.ticker-track > span');

    expect(copies).toHaveLength(2);
    expect(copies[0]).toHaveTextContent(`${reel.fps} fps · ${reel.tag}`);
    expect(copies[1]).toHaveTextContent(`${reel.fps} fps · ${reel.tag}`);
    expect(copies[0]).not.toHaveAttribute('aria-hidden', 'true');
    expect(copies[1]).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the video error status only after an error event', () => {
    const { video } = setup();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    fireEvent.error(video);

    expect(screen.getByRole('status')).toHaveTextContent('Không tải được video');
  });

  it('pauses the first card and plays the second when visibility moves between cards', async () => {
    const { container } = render(
      <>
        <ReelCard reel={SAMPLE_REELS[0]} />
        <ReelCard reel={SAMPLE_REELS[1]} />
      </>,
    );

    const videos = container.querySelectorAll('video');
    videos[0].play = vi.fn().mockResolvedValue(undefined);
    videos[0].pause = vi.fn();
    videos[1].play = vi.fn().mockResolvedValue(undefined);
    videos[1].pause = vi.fn();

    expect(FakeIO.instances).toHaveLength(2);

    const [firstObserver, secondObserver] = FakeIO.instances;
    const buttons = () => screen.getAllByRole('button', { name: 'Phát video' });

    firstObserver.trigger(true);

    await waitFor(() => {
      expect(videos[0].play).toHaveBeenCalledTimes(1);
      expect(buttons()[0]).toHaveAttribute('aria-pressed', 'true');
    });
    expect(videos[1].play).not.toHaveBeenCalled();
    expect(videos[0].pause).not.toHaveBeenCalled();

    firstObserver.trigger(false);
    secondObserver.trigger(true);

    await waitFor(() => {
      expect(videos[0].pause).toHaveBeenCalledTimes(1);
      expect(videos[1].play).toHaveBeenCalledTimes(1);
      expect(buttons()[0]).toHaveAttribute('aria-pressed', 'false');
      expect(buttons()[1]).toHaveAttribute('aria-pressed', 'true');
    });
    expect(videos[1].pause).not.toHaveBeenCalled();
  });
});