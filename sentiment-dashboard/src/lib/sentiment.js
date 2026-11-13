// Pure data helpers. Records mirror the DynamoDB schema exactly.
// No React in here, so all of it is covered by unit tests.

import { COLORS } from '../theme.js';
export function computeStats(records) {
  const counts = { POSITIVE: 0, NEGATIVE: 0, NEUTRAL: 0, MIXED: 0 };
  const bySource = {};
  for (const r of records) {
    counts[r.sentiment] = (counts[r.sentiment] || 0) + 1;
    const src = r.source || 'unknown';
    bySource[src] = bySource[src] || { POSITIVE: 0, NEGATIVE: 0, NEUTRAL: 0, MIXED: 0, total: 0 };
    bySource[src][r.sentiment] = (bySource[src][r.sentiment] || 0) + 1;
    bySource[src].total++;
  }
  const total = records.length;
  const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'POSITIVE';
  return { counts, bySource, total, dominant };
}

export function detectAnomalies(records) {
  const alerts = [];
  // records arrive newest-first from the API
  for (let i = 0; i <= records.length - 5; i++) {
    const window = records.slice(i, i + 5);
    const negCount = window.filter(r => r.sentiment === 'NEGATIVE').length;
    if (negCount >= 4) {
      alerts.push({
        id: `anom-${window[0].id}`,
        t: window[0].timestamp,
        severity: negCount === 5 ? 'high' : 'medium',
        label: `Negative spike · ${negCount}/5 records`,
        source: window[0].source,
      });
      i += 4;
    }
  }
  return alerts.slice(0, 5);
}

export function safeScore(r, label) {
  const v = r?.scores?.[label];
  if (v == null) return 0;
  return typeof v === 'string' ? parseFloat(v) : v;
}

export function confidenceOf(r) {
  if (!r) return 0;
  const label = (r.sentiment || '').charAt(0) + (r.sentiment || '').slice(1).toLowerCase();
  return safeScore(r, label);
}

// Net sentiment on a −100…+100 scale: share of positive minus share of negative.
export function netSentiment(counts, total) {
  return total > 0 ? ((counts.POSITIVE || 0) - (counts.NEGATIVE || 0)) / total * 100 : 0;
}

// Split the visible records into equal-count buckets, oldest → newest, so every
// point on the trend chart is backed by the same amount of evidence regardless
// of bursty timestamps. Never more buckets than records.
export function computeTrend(records, bucketCount = 12) {
  if (records.length === 0) return [];
  const ordered = [...records].reverse();
  const n = ordered.length;
  const size = Math.min(bucketCount, n);
  const buckets = Array.from({ length: size }, () => ({
    POSITIVE: 0, NEGATIVE: 0, NEUTRAL: 0, MIXED: 0, total: 0, t: null, tEnd: null, net: 0,
  }));
  ordered.forEach((r, idx) => {
    const b = buckets[Math.min(size - 1, Math.floor((idx / n) * size))];
    b[r.sentiment] = (b[r.sentiment] || 0) + 1;
    b.total++;
    const t = new Date(r.timestamp).getTime();
    if (!isNaN(t)) { if (b.t == null) b.t = t; b.tEnd = t; }
  });
  for (const b of buckets) b.net = netSentiment(b, b.total);
  return buckets;
}

// Messages per minute across the visible window (null until it can be measured).
export function ratePerMinute(records) {
  if (records.length < 2) return null;
  const newest = new Date(records[0].timestamp).getTime();
  const oldest = new Date(records[records.length - 1].timestamp).getTime();
  const span = newest - oldest;
  if (isNaN(span) || span <= 0) return null;
  return (records.length - 1) / (span / 60000);
}

export function moodOf(net) {
  if (net > 15) return { word: 'Positive', color: COLORS.POSITIVE };
  if (net < -15) return { word: 'Negative', color: COLORS.NEGATIVE };
  return { word: 'Mixed / Neutral', color: COLORS.NEUTRAL };
}

export const fmtTime = (ts) => {
  const d = new Date(ts);
  return isNaN(d) ? '—' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

export const fmtRelative = (ts, now = Date.now()) => {
  const d = new Date(ts).getTime();
  if (isNaN(d)) return '—';
  const s = Math.max(0, Math.floor((now - d) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

export const pct = (n, total) => (total > 0 ? (n / total) * 100 : 0);

export const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(0)}`;
