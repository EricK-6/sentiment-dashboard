// A deliberately small, transparent sentiment scorer for demo mode.
//
// The deployed pipeline scores text with Amazon Comprehend. That costs money
// per call and the backend is off between demos, so "Try it" uses this keyword
// model instead — and the UI says so. It returns the same shape Comprehend
// does ({ sentiment, scores }), so the rest of the dashboard can't tell the
// difference. It is not meant to be accurate beyond simple sentences.

import { LABELS } from '../theme.js';

const POSITIVE = new Set(`love loved loving great good nice awesome amazing excellent fantastic wonderful
  brilliant superb perfect best better fast faster quick smooth clean easy simple reliable solid stable
  helpful friendly happy glad pleased impressed impressive beautiful cool fun enjoy enjoyed recommend
  thanks thank works worked improved intuitive delightful wow`.split(/\s+/));

const NEGATIVE = new Set(`bad terrible awful horrible worst worse hate hated broken broke bug bugs buggy
  slow slower laggy crash crashes crashed crashing fail fails failed failing failure error errors unusable
  useless annoying annoyed frustrating frustrated disappointed disappointing poor waste wasted unacceptable
  confusing confused expensive overpriced scam mess problem problems issue issues sucks ugly angry outage
  refund wrong difficult painful nightmare unreliable unstable`.split(/\s+/));

const NEGATORS = new Set(['not', 'no', 'never', 'cannot', 'hardly', 'barely']);
const BOOSTERS = new Set(['very', 'really', 'so', 'extremely', 'absolutely', 'totally', 'incredibly', 'super']);
const CONTRAST = new Set(['but', 'however', 'though', 'although', 'yet', 'except']);

export function classify(text) {
  const tokens = String(text ?? '').toLowerCase().replace(/[’`]/g, "'").match(/[a-z']+/g) || [];
  let pos = 0, neg = 0, contrast = false;

  tokens.forEach((word, i) => {
    if (CONTRAST.has(word)) { contrast = true; return; }
    const polarity = POSITIVE.has(word) ? 1 : NEGATIVE.has(word) ? -1 : 0;
    if (!polarity) return;
    // "not good" / "doesn't crash": a negator in the two words before flips the meaning
    const before = tokens.slice(Math.max(0, i - 2), i);
    const negated = before.some(w => NEGATORS.has(w) || w.endsWith("n't"));
    const weight = before.some(w => BOOSTERS.has(w)) ? 1.5 : 1;
    if ((polarity > 0) !== negated) pos += weight; else neg += weight;
  });

  const total = pos + neg;
  let sentiment;
  if (total === 0) sentiment = 'NEUTRAL';
  else if (pos > 0 && neg > 0 && (contrast || Math.min(pos, neg) / Math.max(pos, neg) >= 0.5)) sentiment = 'MIXED';
  else sentiment = pos >= neg ? 'POSITIVE' : 'NEGATIVE';

  // Confidence: more matching words and a more one-sided split → more confident.
  const margin = total ? Math.abs(pos - neg) / total : 0;
  const evidence = Math.min(1, total / 3);
  const top = sentiment === 'NEUTRAL' ? 0.78
    : sentiment === 'MIXED' ? 0.52 + 0.2 * (1 - margin)
    : 0.58 + 0.3 * evidence * margin + 0.08 * evidence;

  // Share what's left between the other three labels.
  const minority = Math.min(pos, neg);
  const rest = sentiment === 'NEUTRAL' ? { Positive: 0.4, Negative: 0.3, Mixed: 0.3 }
    : sentiment === 'MIXED' ? { Positive: 0.2 + pos, Negative: 0.2 + neg, Neutral: 0.3 }
    : { [sentiment === 'POSITIVE' ? 'Negative' : 'Positive']: 0.1 + minority, Neutral: 0.5, Mixed: 0.2 + minority };
  const restSum = Object.values(rest).reduce((a, b) => a + b, 0);

  const scores = { Positive: 0, Negative: 0, Neutral: 0, Mixed: 0 };
  for (const label of Object.keys(rest)) scores[label] = (1 - top) * rest[label] / restSum;
  scores[LABELS[sentiment]] = top;
  return { sentiment, scores };
}
