import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Homework1Telemetry } from './Homework1Telemetry.jsx';
import { signAppeal } from './signaturesApi.js';

vi.mock('./signaturesApi.js', () => ({ signAppeal: vi.fn() }));
vi.mock('../../exercises/ex2-1-realtime-frontend/firebase.js', () => ({
  getCurrentIdToken: vi.fn(async () => 'default-token'),
}));

const CLIPS = [
  { _id: '66b000000000000000000001', title: 'Clip A1', player: 'Alpha', stage: 'Vòng bảng', fps: 60, verticalRecoilDeg: 14.2, syncOffsetMs: 0, endorsements: 2 },
  { _id: '66b000000000000000000002', title: 'Clip B1', player: 'Bravo', stage: 'Vòng bảng', fps: 57, verticalRecoilDeg: 8.1, syncOffsetMs: 12, endorsements: 0 },
  { _id: '66b000000000000000000003', title: 'Clip A2', player: 'Alpha', stage: 'Chung kết', fps: 52, verticalRecoilDeg: 20, syncOffsetMs: -40, endorsements: 5 },
];

const renderPage = (props = {}) =>
  render(
    <MemoryRouter>
      <Homework1Telemetry clips={CLIPS} getToken={vi.fn(async () => 'tok')} {...props} />
    </MemoryRouter>,
  );

const titles = () => screen.queryAllByRole('article').map((article) => within(article).getByRole('heading', { level: 2 }).textContent);
const group = (name) => screen.getByRole('group', { name });
const filterButton = (groupName, label) => within(group(groupName)).getByRole('button', { name: label });
const articleOf = (title) => screen.getByRole('heading', { level: 2, name: title }).closest('article');
const signButton = (title) => within(articleOf(title)).getByRole('button', { name: 'Ký kháng nghị' });

afterEach(() => {
  vi.resetAllMocks();
});

describe('Homework1Telemetry', () => {
  it('shows the title, the home link and the fictional data note', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Homework 1: Telemetry Reels' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Về trang chủ' }).getAttribute('href')).toBe('/');
    expect(screen.getByText('Dữ liệu mẫu hư cấu')).toBeTruthy();
  });

  it('lists every clip with its telemetry HUD', () => {
    renderPage();

    expect(titles()).toStrictEqual(['Clip A1', 'Clip B1', 'Clip A2']);
    const first = articleOf('Clip A1');
    expect(within(first).getByRole('group', { name: 'Telemetry HUD' }).textContent).toContain(
      'fps: 60.0 | verticalRecoilDeg: 14.2° | syncOffset: 0ms',
    );
    expect(within(articleOf('Clip A2')).getAllByText('DESYNC').length).toBeGreaterThan(0);
  });

  it('offers an all button plus one button per value, with all pressed by default', () => {
    renderPage();

    const players = within(group('Lọc theo người chơi')).getAllByRole('button').map((button) => button.textContent);
    const stages = within(group('Lọc theo giai đoạn')).getAllByRole('button').map((button) => button.textContent);
    expect(players).toStrictEqual(['Tất cả', 'Alpha', 'Bravo']);
    expect(stages).toStrictEqual(['Tất cả', 'Chung kết', 'Vòng bảng']);
    expect(filterButton('Lọc theo người chơi', 'Tất cả').getAttribute('aria-pressed')).toBe('true');
    expect(filterButton('Lọc theo giai đoạn', 'Tất cả').getAttribute('aria-pressed')).toBe('true');
    expect(filterButton('Lọc theo người chơi', 'Alpha').getAttribute('aria-pressed')).toBe('false');
  });

  it('filters by player, then by stage, then resets', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(filterButton('Lọc theo người chơi', 'Alpha'));
    expect(titles()).toStrictEqual(['Clip A1', 'Clip A2']);
    expect(filterButton('Lọc theo người chơi', 'Alpha').getAttribute('aria-pressed')).toBe('true');
    expect(filterButton('Lọc theo người chơi', 'Tất cả').getAttribute('aria-pressed')).toBe('false');

    await user.click(filterButton('Lọc theo giai đoạn', 'Chung kết'));
    expect(titles()).toStrictEqual(['Clip A2']);

    await user.click(filterButton('Lọc theo người chơi', 'Tất cả'));
    expect(titles()).toStrictEqual(['Clip A2']);

    await user.click(filterButton('Lọc theo giai đoạn', 'Tất cả'));
    expect(titles()).toStrictEqual(['Clip A1', 'Clip B1', 'Clip A2']);
  });

  it('says so when no clip matches the filters', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(filterButton('Lọc theo người chơi', 'Bravo'));
    await user.click(filterButton('Lọc theo giai đoạn', 'Chung kết'));

    expect(titles()).toStrictEqual([]);
    expect(screen.getByRole('status').textContent).toBe('Không có clip phù hợp');
  });

  it('signs with the token and shows the new total only on that clip', async () => {
    const user = userEvent.setup();
    signAppeal.mockResolvedValue({ status: 'signed', endorsements: 3 });
    renderPage();

    await user.click(signButton('Clip A1'));

    expect(signAppeal).toHaveBeenCalledTimes(1);
    expect(signAppeal.mock.calls[0][0]).toBe('66b000000000000000000001');
    expect(signAppeal.mock.calls[0][1].token).toBe('tok');
    expect(signAppeal.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(within(articleOf('Clip A1')).getByRole('status').textContent).toBe('Đã ký, tổng 3 chữ ký');
    expect(within(articleOf('Clip B1')).getByRole('status').textContent).toBe('');
  });

  it('reports a duplicate signature', async () => {
    const user = userEvent.setup();
    signAppeal.mockResolvedValue({ status: 'duplicate' });
    renderPage();

    await user.click(signButton('Clip B1'));

    expect(within(articleOf('Clip B1')).getByRole('status').textContent).toBe('Bạn đã ký kháng nghị này rồi');
  });

  it('shows an alert when signing fails', async () => {
    const user = userEvent.setup();
    signAppeal.mockRejectedValue(new Error('boom'));
    renderPage();

    await user.click(signButton('Clip A1'));

    expect(within(articleOf('Clip A1')).getByRole('alert').textContent).toBe('Không ký được');
  });

  it('asks the user to sign in when there is no token and sends nothing', async () => {
    const user = userEvent.setup();
    renderPage({ getToken: vi.fn(async () => null) });

    await user.click(signButton('Clip A1'));

    expect(within(articleOf('Clip A1')).getByRole('alert').textContent).toBe('Cần đăng nhập để ký');
    expect(signAppeal).toHaveBeenCalledTimes(0);
  });

  it('disables the button while sending and sends once despite repeated clicks', async () => {
    const user = userEvent.setup();
    let finish;
    signAppeal.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    renderPage();
    const button = signButton('Clip A1');

    await user.click(button);
    await user.click(button);

    expect(signAppeal).toHaveBeenCalledTimes(1);
    expect(button.disabled).toBe(true);

    finish({ status: 'signed', endorsements: 3 });
    await waitFor(() => expect(button.disabled).toBe(false));
  });

  it('sends only one request when the button is clicked twice before the page re-renders', async () => {
    signAppeal.mockReturnValue(new Promise(() => {}));
    renderPage();
    const button = signButton('Clip A1');

    await act(async () => {
      button.click();
      button.click();
    });

    expect(signAppeal).toHaveBeenCalledTimes(1);
  });

  it('keeps each result on its own clip when the filter changes (stable keys)', async () => {
    const user = userEvent.setup();
    signAppeal.mockResolvedValue({ status: 'signed', endorsements: 3 });
    renderPage();

    await user.click(signButton('Clip A1'));
    expect(within(articleOf('Clip A1')).getByRole('status').textContent).toBe('Đã ký, tổng 3 chữ ký');

    await user.click(filterButton('Lọc theo người chơi', 'Bravo'));

    expect(titles()).toStrictEqual(['Clip B1']);
    expect(within(articleOf('Clip B1')).getByRole('status').textContent).toBe('');
  });

  it('aborts a pending request when the page unmounts', async () => {
    const user = userEvent.setup();
    signAppeal.mockReturnValue(new Promise(() => {}));
    const { unmount } = renderPage();

    await user.click(signButton('Clip A1'));
    const { signal } = signAppeal.mock.calls[0][1];
    expect(signal.aborted).toBe(false);

    unmount();

    expect(signal.aborted).toBe(true);
  });

  it('uses the default sample clips when none are passed', () => {
    render(
      <MemoryRouter>
        <Homework1Telemetry />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('article').length).toBeGreaterThanOrEqual(4);
  });
});
