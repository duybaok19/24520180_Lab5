import { useAppState, useAppDispatch } from './useAppContext.js';

export function ThemeToggle() {
  const { theme } = useAppState();
  const dispatch = useAppDispatch();

  return (
    <button
      type="button"
      aria-pressed={theme === 'dark'}
      onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
    >
      Chuyển giao diện
    </button>
  );
}