import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  render,
  renderHook,
  screen,
  cleanup,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AppProvider } from './AppProvider.jsx';
import { useAppState, useAppDispatch } from './useAppContext.js';
import { ThemeToggle } from './ThemeToggle.jsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.theme;
});

describe('useAppState and useAppDispatch', () => {
  it('throws a clear error when useAppState is used outside AppProvider', () => {
    // Chỉ tắt log lỗi của React cho gọn, không assert vào console.
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useAppState())).toThrow(/AppProvider/i);
  });

  it('throws a clear error when useAppDispatch is used outside AppProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useAppDispatch())).toThrow(/AppProvider/i);
  });
});

describe('AppProvider', () => {
  it('renders children', () => {
    render(
      <AppProvider>
        <p>Provider content</p>
      </AppProvider>,
    );

    expect(screen.getByText('Provider content')).toBeInTheDocument();
  });

  it('provides the correct initial state', () => {
    function StateReader() {
      const state = useAppState();

      return (
        <output>
          {state.theme} - {state.activeTab}
        </output>
      );
    }

    render(
      <AppProvider>
        <StateReader />
      </AppProvider>,
    );

    expect(screen.getByText('dark - reels')).toBeInTheDocument();
  });

  it('updates theme and document dataset after TOGGLE_THEME dispatch', async () => {
    const user = userEvent.setup();

    function ThemeReader() {
      const state = useAppState();
      const dispatch = useAppDispatch();

      return (
        <>
          <output>{state.theme}</output>
          <button
            type="button"
            onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
          >
            Toggle theme
          </button>
        </>
      );
    }

    render(
      <AppProvider>
        <ThemeReader />
      </AppProvider>,
    );

    expect(screen.getByText('dark')).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(screen.getByText('light')).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('light');

    await user.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(screen.getByText('dark')).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

describe('ThemeToggle', () => {
  it('has the correct accessible name and button role', () => {
    render(
      <AppProvider>
        <ThemeToggle />
      </AppProvider>,
    );

    expect(
      screen.getByRole('button', { name: 'Chuyển giao diện' }),
    ).toBeInTheDocument();
  });

  it('updates aria-pressed and document theme on every click', async () => {
    const user = userEvent.setup();

    render(
      <AppProvider>
        <ThemeToggle />
      </AppProvider>,
    );

    const button = screen.getByRole('button', { name: 'Chuyển giao diện' });

    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('dark');

    await user.click(button);

    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.dataset.theme).toBe('light');

    await user.click(button);

    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

describe('Split Context', () => {
  it('does not re-render dispatch-only consumers when state changes', async () => {
    const user = userEvent.setup();

    const dispatchRenderCount = vi.fn();
    const stateRenderCount = vi.fn();

    function DispatchOnlyButton() {
      const dispatch = useAppDispatch();

      dispatchRenderCount();

      return (
        <button
          type="button"
          onClick={() => dispatch({ type: 'SET_TAB', payload: 'evidence' })}
        >
          Change tab
        </button>
      );
    }

    function StateReader() {
      const state = useAppState();

      stateRenderCount();

      return <output>{state.activeTab}</output>;
    }

    // Tạo element bên ngoài AppProvider để giữ tham chiếu ổn định.
    const dispatchButton = <DispatchOnlyButton />;
    const stateReader = <StateReader />;

    render(
      <AppProvider>
        {dispatchButton}
        {stateReader}
      </AppProvider>,
    );

    expect(screen.getByText('reels')).toBeInTheDocument();

    const dispatchRendersBefore = dispatchRenderCount.mock.calls.length;
    const stateRendersBefore = stateRenderCount.mock.calls.length;

    expect(dispatchRendersBefore).toBeGreaterThan(0);
    expect(stateRendersBefore).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Change tab' }));

    expect(await screen.findByText('evidence')).toBeInTheDocument();

    expect(stateRenderCount.mock.calls.length).toBeGreaterThan(
      stateRendersBefore,
    );
    expect(dispatchRenderCount.mock.calls.length).toBe(dispatchRendersBefore);
  });

  it('keeps the same dispatch function after state changes', async () => {
    const user = userEvent.setup();

    const seenDispatch = vi.fn();

    function Probe() {
      const state = useAppState();
      const dispatch = useAppDispatch();

      seenDispatch(dispatch);

      return (
        <>
          <output>{state.activeTab}</output>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_TAB', payload: 'chat' })}
          >
            Go to chat
          </button>
        </>
      );
    }

    render(
      <AppProvider>
        <Probe />
      </AppProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Go to chat' }));

    expect(await screen.findByText('chat')).toBeInTheDocument();

    // Probe đã render lại ít nhất 2 lần, và dispatch vẫn là cùng một hàm.
    const calls = seenDispatch.mock.calls;
    expect(calls.length).toBeGreaterThan(1);
    expect(calls.at(-1)[0]).toBe(calls[0][0]);
  });
});