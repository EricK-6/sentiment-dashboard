// Render tests for the whole dashboard, running on the simulated stream.
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

let App;

beforeAll(async () => {
  // Force demo mode even when a local .env.local points at a live API.
  vi.stubEnv('VITE_API_URL', '');
  // jsdom has no matchMedia. Report reduced motion so animations resolve instantly.
  window.matchMedia = (query) => ({
    matches: /reduce/.test(query), media: query, addEventListener() {}, removeEventListener() {},
  });
  ({ default: App } = await import('./App.jsx'));
});

afterEach(cleanup);

const feedRows = () => screen.getAllByRole('button', { name: /open details/i });

describe('App (demo mode)', () => {
  it('renders the dashboard on the simulated stream', () => {
    render(<App />);
    screen.getByRole('heading', { name: /sentiment pulse/i });
    screen.getByText('Demo stream');
    screen.getByRole('heading', { name: 'How it works' });
    expect(feedRows()).toHaveLength(8);
  });

  it('Stop Monitoring pauses the stream without raising an error', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /stop monitoring/i }));
    screen.getByRole('button', { name: /start monitoring/i });
    screen.getByText('Paused');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('filters the feed by sentiment', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Negative \d+$/ }));
    const labels = feedRows().map(row => row.getAttribute('aria-label'));
    expect(labels.every(label => label.startsWith('Negative:'))).toBe(true);
  });

  it('opens a message in a dialog and closes it with Escape', () => {
    render(<App />);
    fireEvent.click(feedRows()[0]);
    screen.getByRole('dialog');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it("puts a visitor's own sentence at the top of the feed", () => {
    render(<App />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'I love this, it works great' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(feedRows()[0].getAttribute('aria-label')).toBe('Positive: I love this, it works great. Open details.');
  });
});
