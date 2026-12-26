import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import DashboardPage from './DashboardPage';

const { mockNavigate } = vi.hoisted(() => ({ mockNavigate: vi.fn() }));
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  Link: () => null,
}));

describe('account lookup', () => {
  let root;
  let element;
  const priorFetch = globalThis.fetch;
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    element = document.createElement('div');
    root = createRoot(element);
    localStorage.setItem('token', 'header.' + btoa(JSON.stringify({ role: 'employee' })) + '.signature');
    mockNavigate.mockClear();
  });
  afterEach(() => {
    act(() => root.unmount());
    localStorage.clear();
    globalThis.fetch = priorFetch;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  async function open(status, body) {
    globalThis.fetch = vi.fn().mockResolvedValue({ status, ok: status === 200, json: async () => body });
    await act(async () => root.render(<DashboardPage />));
  }

  test('temporary account lookup failure retains the session and shows feedback', async () => {
    await open(503, { message: 'Session temporarily unavailable.' });
    expect(localStorage.getItem('token')).toBeTruthy();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(element.querySelector('[role=alert]').textContent).toMatch(/temporarily unavailable/);
  });

  test('changed account role requires a fresh session before entering its workspace', async () => {
    await open(200, { role: 'manager' });
    expect(localStorage.getItem('token')).toBeNull();
    expect(mockNavigate).toHaveBeenCalledWith('/login', expect.objectContaining({ replace: true }));
  });
});
