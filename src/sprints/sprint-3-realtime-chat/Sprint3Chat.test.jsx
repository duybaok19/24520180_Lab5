import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { Sprint3Chat } from './Sprint3Chat.jsx';

vi.mock('../../exercises/ex2-1-realtime-frontend/ChatRoom.jsx', () => ({
  ChatRoom: ({ roomId }) => <div data-testid="chat-room" data-room-id={roomId} />,
}));

const APPEAL_HUB = 'Phòng appeal-hub';
const HEN_HO = 'Phòng hen-ho';

const renderPage = () =>
  render(
    <MemoryRouter>
      <Sprint3Chat />
    </MemoryRouter>,
  );

const roomButton = (name) => screen.getByRole('button', { name });

const renderedRoomIds = () =>
  screen.getAllByTestId('chat-room').map((room) => room.getAttribute('data-room-id'));

const expectSelectedRoom = ({ roomId, pressed, notPressed }) => {
  expect(renderedRoomIds()).toStrictEqual([roomId]);
  expect(roomButton(pressed).getAttribute('aria-pressed')).toBe('true');
  expect(roomButton(notPressed).getAttribute('aria-pressed')).toBe('false');
};

const extractSelectors = (css) => {
  const rules = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@(?:-webkit-)?keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');

  return [...rules.matchAll(/([^{}]+)\{/g)]
    .map(([, prelude]) => prelude.split(';').at(-1).trim())
    .filter((prelude) => !prelude.startsWith('@'))
    .flatMap((prelude) => prelude.split(/,(?![^(]*\))/))
    .map((selector) => selector.trim());
};

describe('Sprint3Chat', () => {
  it('renders the page title inside the sprint-3 root', () => {
    const { container } = renderPage();
    const headings = screen.getAllByRole('heading', { level: 1 });

    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toBe('Sprint 3: Phòng chat thời gian thực');
    expect(container.childElementCount).toBe(1);
    expect(container.firstChild.classList.contains('sprint-3')).toBe(true);
    expect(container.firstChild.contains(headings[0])).toBe(true);
  });

  it('links back to the home page', () => {
    renderPage();

    expect(screen.getByRole('link', { name: 'Về trang chủ' }).getAttribute('href')).toBe('/');
  });

  it('offers exactly two rooms in the room navigation', () => {
    renderPage();
    const navigation = screen.getByRole('navigation', { name: 'Chọn phòng' });
    const buttons = within(navigation).getAllByRole('button');

    expect(buttons.map((button) => button.textContent)).toStrictEqual([APPEAL_HUB, HEN_HO]);
  });

  it('opens appeal-hub by default', () => {
    renderPage();

    expectSelectedRoom({ roomId: 'appeal-hub', pressed: APPEAL_HUB, notPressed: HEN_HO });
  });

  it('switches to hen-ho and back to appeal-hub', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(roomButton(HEN_HO));
    expectSelectedRoom({ roomId: 'hen-ho', pressed: HEN_HO, notPressed: APPEAL_HUB });

    await user.click(roomButton(APPEAL_HUB));
    expectSelectedRoom({ roomId: 'appeal-hub', pressed: APPEAL_HUB, notPressed: HEN_HO });
  });
});

describe('Sprint3Chat stylesheet', () => {
  const readStylesheet = () =>
    readFileSync(
      resolve(process.cwd(), 'src/sprints/sprint-3-realtime-chat/Sprint3Chat.css'),
      'utf8',
    );

  it('defines touch targets and a visible focus style', () => {
    const css = readStylesheet();

    expect(css.trim().length).toBeGreaterThan(0);
    expect(css).toContain('min-height: 44px');
    expect(css).toContain(':focus-visible');
  });

  it('gives buttons and inputs a 44px minimum height and a visible focus outline', () => {
    const rules = [...readStylesheet().matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
      ([, selector, body]) => ({
        selectors: selector.split(',').map((part) => part.trim()),
        body,
      }),
    );
    const bodiesFor = (selector) =>
      rules.filter((rule) => rule.selectors.includes(selector)).map((rule) => rule.body);

    for (const target of ['.sprint-3 button', '.sprint-3 input']) {
      expect(bodiesFor(target).some((body) => body.includes('min-height: 44px'))).toBe(true);
    }

    const focusBodies = rules
      .filter((rule) =>
        rule.selectors.some(
          (selector) => selector.startsWith('.sprint-3') && selector.endsWith(':focus-visible'),
        ),
      )
      .map((rule) => rule.body);

    expect(focusBodies.some((body) => /outline:\s*(?!none)/.test(body))).toBe(true);
  });

  it('scopes every selector under .sprint-3', () => {
    const selectors = extractSelectors(readStylesheet());
    const unscoped = selectors.filter((selector) => !/^\.sprint-3(?![\w-])/.test(selector));

    expect(selectors.length).toBeGreaterThan(0);
    expect(unscoped).toStrictEqual([]);
  });
});