import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Homework3Chat } from './Homework3Chat.jsx';

vi.mock('../../exercises/ex2-1-realtime-frontend/ChatRoom.jsx', () => ({
  ChatRoom: ({ roomId }) => <div data-testid="chat-room">{roomId}</div>,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <Homework3Chat />
    </MemoryRouter>,
  );

const toggle = () => screen.getByRole('button', { name: 'Danh sách phòng' });
const rooms = () => screen.getByRole('navigation', { name: 'Chọn phòng' });

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('Homework3Chat', () => {
  it('shows the title and the home link', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Homework 3: Adaptive Chat Workspace' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Về trang chủ' }).getAttribute('href')).toBe('/');
  });

  it('starts in the community appeal hub with exactly one chat room', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 2, name: 'Community Appeal Hub' })).toBeTruthy();
    expect(screen.getAllByTestId('chat-room')).toHaveLength(1);
    expect(screen.getByTestId('chat-room').textContent).toBe('appeal-hub');
  });

  it('has a collapsed drawer toggle wired to the room list', () => {
    renderPage();

    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(toggle().getAttribute('aria-controls')).toBe('hw3-rooms');
    expect(rooms().id).toBe('hw3-rooms');
    expect(rooms().getAttribute('data-open')).toBe('false');
  });

  it('toggles the drawer open and closed', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(toggle());
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(rooms().getAttribute('data-open')).toBe('true');

    await user.click(toggle());
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(rooms().getAttribute('data-open')).toBe('false');
  });

  it('marks the selected room with aria-pressed', () => {
    renderPage();

    expect(screen.getByRole('button', { name: 'Community Appeal Hub' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Phòng chiến thuật' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('switches room, shows the new heading and closes the drawer', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(toggle());

    await user.click(screen.getByRole('button', { name: 'Phòng chiến thuật' }));

    expect(screen.getByRole('heading', { level: 2, name: 'Phòng chiến thuật' })).toBeTruthy();
    expect(screen.getAllByTestId('chat-room')).toHaveLength(1);
    expect(screen.getByTestId('chat-room').textContent).toBe('tactical-room');
    expect(screen.getByRole('button', { name: 'Phòng chiến thuật' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Community Appeal Hub' }).getAttribute('aria-pressed')).toBe('false');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the drawer with Escape and returns focus to the toggle', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(toggle());
    screen.getByRole('button', { name: 'Phòng chiến thuật' }).focus();
    expect(document.activeElement).not.toBe(toggle());

    await user.keyboard('{Escape}');

    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle());
  });

  it('ignores Escape while the drawer is closed', async () => {
    const user = userEvent.setup();
    renderPage();
    const other = screen.getByRole('link', { name: 'Về trang chủ' });
    other.focus();

    await user.keyboard('{Escape}');

    expect(document.activeElement).toBe(other);
  });

  it('accepts custom rooms', () => {
    render(
      <MemoryRouter>
        <Homework3Chat rooms={[{ id: 'only-room', label: 'Only room' }]} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Only room' })).toBeTruthy();
    expect(screen.getByTestId('chat-room').textContent).toBe('only-room');
  });
});
