// Simulated stream — drives demo mode so the dashboard works with no backend.
// Records mirror the real DynamoDB schema exactly. The positive/negative mix
// drifts slowly over time so the charts, mood and alerts have something to show.

import { ORDER } from '../theme.js';
const MOCK_SOURCES = ['twitter', 'reddit', 'hackernews', 'reviews', 'support'];

const MOCK_SAMPLES = {
  POSITIVE: [
    'Honestly the best release this year — everything just works.',
    'Loved how fast the new dashboard renders. Smooth all round.',
    'Customer support resolved my issue in under five minutes. Impressive.',
    'The redesign is clean. Hierarchy and density finally feel right.',
    'Performance gains are real — page loads dropped ~40% on my machine.',
    'Setup took ten minutes and the defaults were sensible. Rare.',
    'The new export feature saved our team hours this week.',
    'Migration guide was spot on. Zero downtime on our side.',
    'Dark mode looks fantastic. Thank you for listening.',
    'Rock solid for six months now. Renewing without a second thought.',
  ],
  NEGATIVE: [
    'API has been throwing 500s for the last hour. Anyone else seeing this?',
    'Latest update broke our integration. Rolling back to the previous version.',
    'Pricing change feels predatory. Looking at alternatives now.',
    'Documentation is wildly out of date. Wasted an afternoon on this.',
    'Support ticket open for 6 days with zero response. Unacceptable.',
    'Lost an hour of work to a crash on save. Not okay.',
    'The mobile app logs me out every single day.',
    'Search is basically unusable since the last release.',
    'Checkout failed three times and still charged my card.',
    'Notifications are a mess — either none or fifty at once.',
  ],
  NEUTRAL: [
    'Just published our Q3 roadmap. Feedback welcome.',
    'Maintenance window scheduled for Sunday 02:00 UTC.',
    'New endpoint available in beta — see docs for details.',
    'Weekly digest going out tomorrow morning.',
    'Reminder: rate limits apply per API key.',
    'Version 4.2 is rolling out to all regions today.',
    'Does the CLI support Windows on ARM yet?',
    'Changelog for this sprint is now in the docs.',
    'Office hours moved to Thursday this week.',
    'We are collecting feedback on the new billing page.',
  ],
  MIXED: [
    'Love the new UI, but the migration path is rough.',
    'Great feature set, though pricing puts it out of reach for small teams.',
    'Performance is solid; reliability still needs work.',
    'Onboarding improved a lot, but the docs lag behind.',
    'Faster than the old version, less customizable than the old version.',
    'Support was friendly but could not actually fix the problem.',
    'Beautiful charts, confusing settings page.',
    'The API is powerful once you get past the auth setup.',
    'Good value overall, even if the mobile app feels like an afterthought.',
    'Sync is finally reliable, yet search got slower.',
  ],
};

let mockSeq = 0;

const recentTexts = [];

function pickSentiment(ts) {
  const wave = Math.sin(ts / 45000); // slow mood drift, ~5 min per cycle
  const w = { POSITIVE: 0.36 + 0.2 * wave, NEGATIVE: 0.24 - 0.16 * wave, NEUTRAL: 0.24, MIXED: 0.16 };
  let roll = Math.random() * ORDER.reduce((sum, k) => sum + w[k], 0);
  for (const k of ORDER) { roll -= w[k]; if (roll <= 0) return k; }
  return 'NEUTRAL';
}

function pickText(sentiment) {
  const pool = MOCK_SAMPLES[sentiment];
  const fresh = pool.filter(t => !recentTexts.includes(t)); // avoid near-duplicates in the feed
  const from = fresh.length ? fresh : pool;
  const text = from[Math.floor(Math.random() * from.length)];
  recentTexts.push(text);
  if (recentTexts.length > 16) recentTexts.shift();
  return text;
}

export function generateMockRecord(ts = Date.now()) {
  mockSeq++;
  const sentiment = pickSentiment(ts);
  const text = pickText(sentiment);
  const source = MOCK_SOURCES[Math.floor(Math.random() * MOCK_SOURCES.length)];
  const primary = 0.55 + Math.random() * 0.43;
  const rest = (1 - primary) / 3;
  const noise = () => (Math.random() - 0.5) * rest * 0.6;
  const scores = {
    Positive: sentiment === 'POSITIVE' ? primary : Math.max(0, rest + noise()),
    Negative: sentiment === 'NEGATIVE' ? primary : Math.max(0, rest + noise()),
    Neutral:  sentiment === 'NEUTRAL'  ? primary : Math.max(0, rest + noise()),
    Mixed:    sentiment === 'MIXED'    ? primary : Math.max(0, rest + noise()),
  };
  return { id: `mock-${ts}-${mockSeq}`, timestamp: new Date(ts).toISOString(), text, source, sentiment, scores };
}

// Seed ~12 minutes of history so the charts open with a readable trend.
export function generateMockBatch(count = 120) {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => generateMockRecord(now - i * 6000));
}
