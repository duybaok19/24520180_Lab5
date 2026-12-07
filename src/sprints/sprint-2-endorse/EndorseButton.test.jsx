import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EndorseButton } from './EndorseButton.jsx';
import { endorseReel } from './endorseApi.js';

vi.mock('./endorseApi.js', () => ({
  endorseReel: vi.fn(),
}));

function createDeferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function nextTick() {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe('EndorseButton', () => {
  it('renders the initial count and an idle accessible button', () => {
    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    const button = screen.getByRole('button', { name: 'Ủng hộ' });

    expect(button).toBeEnabled();
    expect(button).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByText('3 lượt ủng hộ')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  it('renders zero as a real count', () => {
    render(<EndorseButton reelId="reel-1" initialCount={0} />);

    expect(screen.getByText('0 lượt ủng hộ')).toBeInTheDocument();
  });

  it('calls endorseReel once with the reel id and an active AbortSignal', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    endorseReel.mockReturnValue(deferred.promise);

    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    await user.click(screen.getByRole('button', { name: 'Ủng hộ' }));

    expect(endorseReel).toHaveBeenCalledTimes(1);
    expect(endorseReel).toHaveBeenCalledWith('reel-1', {
      signal: expect.any(AbortSignal),
    });

    const signal = endorseReel.mock.calls[0][1].signal;
    expect(signal.aborted).toBe(false);

    deferred.resolve(4);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Ủng hộ' })).toBeEnabled();
    });
  });

  it('disables the button while pending and ignores a rapid double click', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    endorseReel.mockReturnValue(deferred.promise);

    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    const button = screen.getByRole('button', { name: 'Ủng hộ' });
    await user.dblClick(button);

    expect(endorseReel).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');

    deferred.resolve(42);

    await waitFor(() => {
      expect(button).toBeEnabled();
      expect(button).toHaveAttribute('aria-busy', 'false');
    });
  });

  it('ignores a second click fired in the same tick before React re-renders', async () => {
    const deferred = createDeferred();
    endorseReel.mockReturnValue(deferred.promise);

    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    const button = screen.getByRole('button', { name: 'Ủng hộ' });

    act(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    });

    expect(endorseReel).toHaveBeenCalledTimes(1);

    deferred.resolve(4);
    expect(await screen.findByText('4 lượt ủng hộ')).toBeInTheDocument();
  });

  it('displays exactly the count returned by the server', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    endorseReel.mockReturnValue(deferred.promise);

    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    await user.click(screen.getByRole('button', { name: 'Ủng hộ' }));
    deferred.resolve(42);

    expect(await screen.findByText('42 lượt ủng hộ')).toHaveAttribute(
      'aria-live',
      'polite',
    );
    expect(screen.queryByText('4 lượt ủng hộ')).not.toBeInTheDocument();
  });

  it('uses a new signal for a second request after success', async () => {
    const user = userEvent.setup();
    endorseReel.mockResolvedValueOnce(4).mockResolvedValueOnce(5);

    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    const button = screen.getByRole('button', { name: 'Ủng hộ' });

    await user.click(button);
    await screen.findByText('4 lượt ủng hộ');

    await user.click(button);

    expect(endorseReel).toHaveBeenCalledTimes(2);

    const firstSignal = endorseReel.mock.calls[0][1].signal;
    const secondSignal = endorseReel.mock.calls[1][1].signal;

    expect(secondSignal).toBeInstanceOf(AbortSignal);
    expect(secondSignal).not.toBe(firstSignal);

    await screen.findByText('5 lượt ủng hộ');
  });

  it('shows a generic alert on failure without changing the count or exposing the error', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    endorseReel.mockReturnValue(deferred.promise);

    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    const button = screen.getByRole('button', { name: 'Ủng hộ' });

    await user.click(button);
    expect(button).toBeDisabled();

    deferred.reject(new Error('secret internal detail'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không thể ủng hộ, thử lại',
    );
    expect(screen.getByText('3 lượt ủng hộ')).toBeInTheDocument();
    expect(button).toBeEnabled();
    expect(document.body.textContent).not.toContain('secret internal detail');
  });

  it('clears the failure alert when another request starts', async () => {
    const user = userEvent.setup();
    const secondRequest = createDeferred();

    endorseReel
      .mockRejectedValueOnce(new Error('secret internal detail'))
      .mockReturnValueOnce(secondRequest.promise);

    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    const button = screen.getByRole('button', { name: 'Ủng hộ' });

    await user.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không thể ủng hộ, thử lại',
    );

    await user.click(button);

    expect(endorseReel).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(button).toBeDisabled();

    secondRequest.resolve(4);
    await screen.findByText('4 lượt ủng hộ');
  });

  it('does not show an alert when the request is aborted', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    endorseReel.mockReturnValue(deferred.promise);

    render(<EndorseButton reelId="reel-1" initialCount={3} />);

    await user.click(screen.getByRole('button', { name: 'Ủng hộ' }));
    deferred.reject(new DOMException('Request aborted', 'AbortError'));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Ủng hộ' })).toBeEnabled();
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('3 lượt ủng hộ')).toBeInTheDocument();
  });

  it('aborts the pending request on unmount and ignores its later resolution', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    endorseReel.mockReturnValue(deferred.promise);

    const { unmount } = render(
      <EndorseButton reelId="reel-1" initialCount={3} />,
    );

    await user.click(screen.getByRole('button', { name: 'Ủng hộ' }));

    const signal = endorseReel.mock.calls[0][1].signal;
    expect(signal.aborted).toBe(false);

    unmount();

    expect(signal.aborted).toBe(true);

    deferred.resolve(42);
    await nextTick();

    expect(consoleError).not.toHaveBeenCalled();
  });

  it('leaves no unhandled rejection when the aborted request rejects after unmount', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    endorseReel.mockReturnValue(deferred.promise);

    const { unmount } = render(
      <EndorseButton reelId="reel-1" initialCount={3} />,
    );

    await user.click(screen.getByRole('button', { name: 'Ủng hộ' }));

    unmount();

    deferred.reject(new DOMException('Request aborted', 'AbortError'));
    await nextTick();

    expect(endorseReel).toHaveBeenCalledTimes(1);
  });
});