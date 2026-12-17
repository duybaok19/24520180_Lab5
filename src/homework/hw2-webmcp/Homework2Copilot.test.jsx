import { act, cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Homework2Copilot } from './Homework2Copilot.jsx';

vi.mock('../../exercises/ex2-1-realtime-frontend/firebase.js', () => ({
  getCurrentIdToken: vi.fn(async () => 'default-token'),
}));

const REEL_A = '66b100000000000000000001';
const REEL_B = '66b100000000000000000002';
const SUMMARY = 'Telemetry shows a stable 60 fps handcam.';

const CLIPS = [
  { _id: REEL_A, title: 'Clip A', player: 'Alpha', stage: 'Vòng bảng', fps: 60, verticalRecoilDeg: 14.2, syncOffsetMs: 0 },
  { _id: REEL_B, title: 'Clip B', player: 'Bravo', stage: 'Chung kết', fps: 52.8, verticalRecoilDeg: 25.1, syncOffsetMs: -48 },
];
const BAN_LOG = [{ reelId: REEL_A, bannedAt: '2026-09-23T10:15:00Z', proofCapturedAt: '2026-09-23T10:14:00Z' }];
const client = { requestUserInteraction: (callback) => callback() };

const installModelContext = () => {
  const modelContext = { registerTool: vi.fn() };
  Object.defineProperty(document, 'modelContext', { configurable: true, value: modelContext });
  return modelContext;
};

const renderPage = (props = {}) =>
  render(
    <MemoryRouter>
      <Homework2Copilot
        clips={CLIPS}
        banLog={BAN_LOG}
        getToken={vi.fn(async () => 'tok')}
        baseUrl="http://api.test"
        askUser={vi.fn(async () => true)}
        {...props}
      />
    </MemoryRouter>,
  );

const toolsOf = (registerTool) =>
  Object.fromEntries(registerTool.mock.calls.map(([tool]) => [tool.name, tool]));

afterEach(() => {
  cleanup();
  delete document.modelContext;
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe('Homework2Copilot page', () => {
  it('shows the title, the home link and the clips with their HUD', () => {
    installModelContext();
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Homework 2: Evidence & Chat Copilot' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Về trang chủ' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('heading', { level: 3, name: 'Clip A' })).toBeTruthy();
    expect(screen.getAllByRole('group', { name: 'Telemetry HUD' })).toHaveLength(2);
  });

  it('reports that WebMCP is ready when the browser supports it', () => {
    installModelContext();
    renderPage();

    expect(screen.getByRole('status').textContent).toBe('WebMCP: sẵn sàng');
  });

  it('reports an unsupported browser and still shows the clips', () => {
    renderPage();

    expect(screen.getByRole('status').textContent).toBe('Trình duyệt chưa hỗ trợ WebMCP');
    expect(screen.getAllByRole('group', { name: 'Telemetry HUD' })).toHaveLength(2);
  });

  it('registers the five tools', () => {
    const { registerTool } = installModelContext();
    renderPage();

    expect(Object.keys(toolsOf(registerTool)).sort()).toStrictEqual([
      'compareBanTimeline',
      'draftCommunityAppeal',
      'queryEvidenceTelemetry',
      'searchEvidenceClips',
      'sendSupportMessage',
    ]);
  });

  it('marks only the appeal and message tools as writes', () => {
    const { registerTool } = installModelContext();
    renderPage();
    const tools = toolsOf(registerTool);

    const writes = Object.values(tools)
      .filter((tool) => tool.annotations.readOnlyHint === false)
      .map((tool) => tool.name)
      .sort();
    expect(writes).toStrictEqual(['draftCommunityAppeal', 'sendSupportMessage']);
  });

  it('aborts every registration when the page unmounts', () => {
    const { registerTool } = installModelContext();
    const { unmount } = renderPage();
    const signals = registerTool.mock.calls.map(([, options]) => options.signal);
    expect(signals.every((signal) => signal.aborted === false)).toBe(true);

    unmount();

    expect(signals.every((signal) => signal.aborted === true)).toBe(true);
  });

  it('searches clips by player name without caring about case', async () => {
    const { registerTool } = installModelContext();
    renderPage();

    const result = await toolsOf(registerTool).searchEvidenceClips.execute({ player: 'alpha' }, client);

    expect(result).toStrictEqual({
      player: 'alpha',
      clips: [{ reelId: REEL_A, title: 'Clip A', stage: 'Vòng bảng' }],
    });
  });

  it('starts without drafts', () => {
    installModelContext();
    renderPage();

    expect(screen.getByRole('heading', { level: 2, name: 'Bản nháp kháng nghị' })).toBeTruthy();
    expect(screen.getByText('Chưa có bản nháp')).toBeTruthy();
  });

  it('lists a draft only after the user approved it', async () => {
    const { registerTool } = installModelContext();
    const askUser = vi.fn(async () => true);
    renderPage({ askUser });

    await act(async () => {
      await toolsOf(registerTool).draftCommunityAppeal.execute({ reelId: REEL_A, summary: SUMMARY }, client);
    });

    expect(askUser).toHaveBeenCalledWith({ reelId: REEL_A, summary: SUMMARY });
    const list = screen.getByRole('list', { name: 'Bản nháp kháng nghị' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    expect(list.textContent).toContain(SUMMARY);
    expect(screen.queryByText('Chưa có bản nháp')).toBeNull();
  });

  it('adds no draft when the user declines', async () => {
    const { registerTool } = installModelContext();
    renderPage({ askUser: vi.fn(async () => false) });

    await act(async () => {
      await expect(
        toolsOf(registerTool).draftCommunityAppeal.execute({ reelId: REEL_A, summary: SUMMARY }, client),
      ).rejects.toThrow(new Error('Action canceled by user'));
    });

    expect(screen.getByText('Chưa có bản nháp')).toBeTruthy();
  });

  it('asks with window.confirm by default', async () => {
    const { registerTool } = installModelContext();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage({ askUser: undefined });

    await act(async () => {
      await toolsOf(registerTool).draftCommunityAppeal.execute({ reelId: REEL_A, summary: SUMMARY }, client);
    });

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).toContain(SUMMARY);
    expect(screen.getByRole('list', { name: 'Bản nháp kháng nghị' }).textContent).toContain(SUMMARY);
  });

  it('adds no draft when window.confirm is cancelled', async () => {
    const { registerTool } = installModelContext();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage({ askUser: undefined });

    await act(async () => {
      await expect(
        toolsOf(registerTool).draftCommunityAppeal.execute({ reelId: REEL_A, summary: SUMMARY }, client),
      ).rejects.toThrow(new Error('Action canceled by user'));
    });

    expect(screen.getByText('Chưa có bản nháp')).toBeTruthy();
  });
});
