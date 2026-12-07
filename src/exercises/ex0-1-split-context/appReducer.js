export const initialState = {
  theme: 'dark',
  activeTab: 'reels',
};

const VALID_THEMES = new Set(['light', 'dark']);
const VALID_TABS = new Set(['reels', 'evidence', 'chat']);

/**
 * State: { theme: 'light' | 'dark', activeTab: 'reels' | 'evidence' | 'chat' }
 *
 * Actions:
 * - TOGGLE_THEME
 * - SET_THEME with payload 'light' | 'dark'
 * - SET_TAB with payload 'reels' | 'evidence' | 'chat'
 *
 * @param {{ theme: string, activeTab: string }} state
 * @param {{ type?: string, payload?: string } | null | undefined} action
 * @returns {{ theme: string, activeTab: string }}
 */
export function appReducer(state, action) {
  if (!action || typeof action.type !== 'string') {
    return state;
  }

  switch (action.type) {
    case 'TOGGLE_THEME':
      return {
        ...state,
        theme: state.theme === 'dark' ? 'light' : 'dark',
      };

    case 'SET_THEME':
      if (!VALID_THEMES.has(action.payload)) {
        return state;
      }

      return {
        ...state,
        theme: action.payload,
      };

    case 'SET_TAB':
      if (!VALID_TABS.has(action.payload)) {
        return state;
      }

      return {
        ...state,
        activeTab: action.payload,
      };

    default:
      return state;
  }
}
