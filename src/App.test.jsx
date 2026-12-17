import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import App from './App.jsx';

vi.mock('./sprints/sprint-3-realtime-chat/Sprint3Chat.jsx', () => ({
  Sprint3Chat: () => <h1>Sprint 3 page</h1>,
}));

vi.mock('./homework/hw1-telemetry/Homework1Telemetry.jsx', () => ({
  Homework1Telemetry: () => <h1>Homework 1 page</h1>,
}));

vi.mock('./homework/hw2-webmcp/Homework2Copilot.jsx', () => ({
  Homework2Copilot: () => <h1>Homework 2 page</h1>,
}));

vi.mock('./homework/hw3-adaptive-chat/Homework3Chat.jsx', () => ({
  Homework3Chat: () => <h1>Homework 3 page</h1>,
}));

afterEach(() => {
  delete document.documentElement.dataset.theme;
  vi.unstubAllGlobals();
});

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('App routes', () => {
  it('home lists the exercises and links to the sprint 1 dashboard', () => {
    renderAt('/');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Lab 5 - 24520180' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(8);
    expect(
      screen.getByRole('link', { name: 'Sprint 1: Evidence Dashboard' }),
    ).toHaveAttribute('href', '/sprint-1');
  });

  it('renders the evidence dashboard at /sprint-1', () => {
    renderAt('/sprint-1');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Kho bằng chứng kỹ thuật' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Kho bằng chứng' })).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('navigates from home to the dashboard by clicking the link', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(
      screen.getByRole('link', { name: 'Sprint 1: Evidence Dashboard' }),
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Kho bằng chứng kỹ thuật' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Lab 5 - 24520180')).not.toBeInTheDocument();
  });

  it('renders the reels feed at /reels', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );

    renderAt('/reels');

    expect(
      screen.getByRole('region', { name: 'Danh sách reel' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(6);
  });

  it('home links to the reels demo', () => {
    renderAt('/');

    expect(
      screen.getByRole('link', { name: 'Demo Exercise 1.1: Reels' }),
    ).toHaveAttribute('href', '/reels');
  });

  it('renders the sprint 3 chat page at /sprint-3', () => {
    renderAt('/sprint-3');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Sprint 3 page' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Lab 5 - 24520180')).not.toBeInTheDocument();
  });

  it('home links to the sprint 3 chat page', async () => {
    const user = userEvent.setup();
    renderAt('/');

    const link = screen.getByRole('link', {
      name: 'Sprint 3: Phòng chat thời gian thực',
    });
    expect(link).toHaveAttribute('href', '/sprint-3');

    await user.click(link);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Sprint 3 page' }),
    ).toBeInTheDocument();
  });

  it('renders the homework 1 telemetry page at /homework-1', () => {
    renderAt('/homework-1');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Homework 1 page' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Lab 5 - 24520180')).not.toBeInTheDocument();
  });

  it('home links to the homework 1 telemetry page', () => {
    renderAt('/');

    expect(
      screen.getByRole('link', { name: 'Homework 1: Telemetry Reels' }),
    ).toHaveAttribute('href', '/homework-1');
  });

  it('renders the homework 2 copilot page at /homework-2', () => {
    renderAt('/homework-2');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Homework 2 page' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Lab 5 - 24520180')).not.toBeInTheDocument();
  });

  it('home links to the homework 2 copilot page', () => {
    renderAt('/');

    expect(
      screen.getByRole('link', { name: 'Homework 2: Evidence & Chat Copilot' }),
    ).toHaveAttribute('href', '/homework-2');
  });

  it('renders the homework 3 chat workspace at /homework-3', () => {
    renderAt('/homework-3');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Homework 3 page' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Lab 5 - 24520180')).not.toBeInTheDocument();
  });

  it('home links to the homework 3 chat workspace', () => {
    renderAt('/');

    expect(
      screen.getByRole('link', { name: 'Homework 3: Adaptive Chat Workspace' }),
    ).toHaveAttribute('href', '/homework-3');
  });
});