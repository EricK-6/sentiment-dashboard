import { describe, it, expect } from 'vitest';
import {
  computeStats,
  detectAnomalies,
  confidenceOf,
  safeScore,
  netSentiment,
  computeTrend,
  ratePerMinute,
} from './sentiment.js';

const rec = (overrides = {}) => ({
  id: 'r-' + Math.random().toString(36).slice(2),
  sentiment: 'POSITIVE',
  source: 'twitter',
  timestamp: new Date().toISOString(),
  scores: { Positive: 0.9, Negative: 0.03, Neutral: 0.05, Mixed: 0.02 },
  text: '',
  ...overrides,
});

describe('safeScore', () => {
  it('returns numeric scores as-is', () => {
    expect(safeScore({ scores: { Positive: 0.42 } }, 'Positive')).toBe(0.42);
  });

  it('parses string scores (DynamoDB number-as-string shape)', () => {
    expect(safeScore({ scores: { Positive: '0.42' } }, 'Positive')).toBe(0.42);
  });

  it('returns 0 when the score is missing', () => {
    expect(safeScore({ scores: {} }, 'Positive')).toBe(0);
    expect(safeScore({}, 'Positive')).toBe(0);
  });

  it('returns 0 for a null record', () => {
    expect(safeScore(null, 'Positive')).toBe(0);
  });
});

describe('confidenceOf', () => {
  it('returns the score corresponding to the dominant sentiment', () => {
    expect(confidenceOf(rec({ sentiment: 'POSITIVE', scores: { Positive: 0.88 } }))).toBe(0.88);
    expect(confidenceOf(rec({ sentiment: 'NEGATIVE', scores: { Negative: 0.71 } }))).toBe(0.71);
    expect(confidenceOf(rec({ sentiment: 'NEUTRAL',  scores: { Neutral:  0.62 } }))).toBe(0.62);
    expect(confidenceOf(rec({ sentiment: 'MIXED',    scores: { Mixed:    0.55 } }))).toBe(0.55);
  });

  it('returns 0 for a null record', () => {
    expect(confidenceOf(null)).toBe(0);
  });
});

describe('computeStats', () => {
  it('returns zero counts and POSITIVE as default dominant for empty input', () => {
    const s = computeStats([]);
    expect(s.total).toBe(0);
    expect(s.counts).toEqual({ POSITIVE: 0, NEGATIVE: 0, NEUTRAL: 0, MIXED: 0 });
    expect(s.bySource).toEqual({});
    expect(s.dominant).toBe('POSITIVE');
  });

  it('counts records by sentiment and computes total', () => {
    const s = computeStats([
      rec({ sentiment: 'POSITIVE' }),
      rec({ sentiment: 'POSITIVE' }),
      rec({ sentiment: 'NEGATIVE' }),
      rec({ sentiment: 'NEUTRAL' }),
    ]);
    expect(s.total).toBe(4);
    expect(s.counts).toEqual({ POSITIVE: 2, NEGATIVE: 1, NEUTRAL: 1, MIXED: 0 });
    expect(s.dominant).toBe('POSITIVE');
  });

  it('groups counts by source', () => {
    const s = computeStats([
      rec({ sentiment: 'POSITIVE', source: 'twitter' }),
      rec({ sentiment: 'NEGATIVE', source: 'twitter' }),
      rec({ sentiment: 'POSITIVE', source: 'reddit'  }),
    ]);
    expect(s.bySource.twitter.total).toBe(2);
    expect(s.bySource.twitter.POSITIVE).toBe(1);
    expect(s.bySource.twitter.NEGATIVE).toBe(1);
    expect(s.bySource.reddit.total).toBe(1);
    expect(s.bySource.reddit.POSITIVE).toBe(1);
  });

  it('falls back to "unknown" when source is missing', () => {
    const s = computeStats([rec({ source: undefined })]);
    expect(s.bySource.unknown.total).toBe(1);
  });

  it('picks the most common sentiment as dominant', () => {
    const s = computeStats([
      rec({ sentiment: 'NEGATIVE' }),
      rec({ sentiment: 'NEGATIVE' }),
      rec({ sentiment: 'NEGATIVE' }),
      rec({ sentiment: 'POSITIVE' }),
    ]);
    expect(s.dominant).toBe('NEGATIVE');
  });
});

describe('detectAnomalies', () => {
  // Build records newest-first (the order the API returns them in).
  const mkBatch = (sentiments) =>
    sentiments.map((s, i) =>
      rec({
        id: `id-${i}`,
        sentiment: s,
        source: 'twitter',
        timestamp: new Date(Date.now() - i * 60_000).toISOString(),
      }),
    );

  it('returns no alerts when no 5-record window has ≥4 negatives', () => {
    const records = mkBatch([
      'POSITIVE', 'NEGATIVE', 'POSITIVE', 'NEUTRAL',
      'POSITIVE', 'POSITIVE', 'POSITIVE',
    ]);
    expect(detectAnomalies(records)).toHaveLength(0);
  });

  it('flags a 5/5 negative window as high severity', () => {
    const records = mkBatch([
      'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE',
      'POSITIVE', 'POSITIVE',
    ]);
    const alerts = detectAnomalies(records);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].severity).toBe('high');
    expect(alerts[0].label).toContain('5/5');
    expect(alerts[0].source).toBe('twitter');
  });

  it('flags a 4/5 negative window as medium severity', () => {
    const records = mkBatch([
      'NEGATIVE', 'NEGATIVE', 'POSITIVE', 'NEGATIVE', 'NEGATIVE',
      'POSITIVE', 'POSITIVE',
    ]);
    const alerts = detectAnomalies(records);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].severity).toBe('medium');
    expect(alerts[0].label).toContain('4/5');
  });

  it('flags the last possible window — exactly 5 all-negative records', () => {
    // Regression: previously the loop bound was `i < length - 5`, missing
    // the final valid window. With exactly 5 negatives, no alert was raised.
    const records = mkBatch(['NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE']);
    const alerts = detectAnomalies(records);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].severity).toBe('high');
  });

  it('caps the alerts array at 5 entries', () => {
    // 35 all-negative records → 6 detected spikes pre-cap, sliced to 5
    const records = mkBatch(Array(35).fill('NEGATIVE'));
    const alerts = detectAnomalies(records);
    expect(alerts).toHaveLength(5);
  });
});

describe('netSentiment', () => {
  it('is the positive share minus the negative share on a ±100 scale', () => {
    expect(netSentiment({ POSITIVE: 6, NEGATIVE: 1 }, 10)).toBe(50);
    expect(netSentiment({ POSITIVE: 1, NEGATIVE: 3 }, 4)).toBe(-50);
  });

  it('returns 0 when there are no records', () => {
    expect(netSentiment({ POSITIVE: 0, NEGATIVE: 0 }, 0)).toBe(0);
  });
});

describe('computeTrend', () => {
  // newest-first, like the API: `count` records 10s apart ending at a fixed time
  const series = (sentiments) => sentiments.map((sentiment, i) =>
    rec({ sentiment, timestamp: new Date(Date.UTC(2026, 4, 20, 15, 0, 0) - i * 10000).toISOString() })
  );

  it('returns an empty array for empty input', () => {
    expect(computeTrend([])).toEqual([]);
  });

  it('splits records into equal buckets ordered oldest → newest', () => {
    // 12 newest are negative, 12 oldest are positive
    const records = series([...Array(12).fill('NEGATIVE'), ...Array(12).fill('POSITIVE')]);
    const trend = computeTrend(records, 4);
    expect(trend).toHaveLength(4);
    expect(trend.map(b => b.total)).toEqual([6, 6, 6, 6]);
    expect(trend.map(b => b.net)).toEqual([100, 100, -100, -100]);
  });

  it('records the time span each bucket covers', () => {
    const trend = computeTrend(series(Array(8).fill('NEUTRAL')), 2);
    expect(trend[0].t < trend[0].tEnd).toBe(true);
    expect(trend[0].tEnd < trend[1].t).toBe(true);
  });

  it('never makes more buckets than there are records', () => {
    const trend = computeTrend(series(['POSITIVE', 'MIXED', 'NEGATIVE']));
    expect(trend).toHaveLength(3);
    expect(trend.map(b => b.total)).toEqual([1, 1, 1]);
  });
});

describe('ratePerMinute', () => {
  const at = (secondsAgo) => rec({ timestamp: new Date(Date.UTC(2026, 4, 20, 15, 0, 0) - secondsAgo * 1000).toISOString() });

  it('returns null until there are two records to measure between', () => {
    expect(ratePerMinute([])).toBe(null);
    expect(ratePerMinute([at(0)])).toBe(null);
  });

  it('measures messages per minute across the visible window', () => {
    // 7 records, 10s apart → 6 intervals over 60s
    const records = [0, 10, 20, 30, 40, 50, 60].map(at);
    expect(ratePerMinute(records)).toBe(6);
  });

  it('returns null when every record shares a timestamp', () => {
    expect(ratePerMinute([at(5), at(5), at(5)])).toBe(null);
  });
});
