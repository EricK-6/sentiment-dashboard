import { describe, it, expect } from 'vitest';
import { classify } from './classify.js';
import { confidenceOf } from './sentiment.js';

describe('classify (demo-mode stand-in for Comprehend)', () => {
  it('labels clearly positive and clearly negative sentences', () => {
    expect(classify('The new release is fast and I love it').sentiment).toBe('POSITIVE');
    expect(classify('Checkout keeps crashing, this is unusable').sentiment).toBe('NEGATIVE');
  });

  it('labels praise and complaint joined by "but" as mixed', () => {
    expect(classify('Great features, but the app is slow').sentiment).toBe('MIXED');
  });

  it('labels text with no opinion words as neutral', () => {
    expect(classify('Maintenance window scheduled for Sunday').sentiment).toBe('NEUTRAL');
    expect(classify('').sentiment).toBe('NEUTRAL');
  });

  it('flips polarity after a negator', () => {
    expect(classify('This is not good').sentiment).toBe('NEGATIVE');
    expect(classify("It doesn't crash anymore").sentiment).toBe('POSITIVE');
  });

  it('is more confident with more evidence', () => {
    const one = classify('good');
    const three = classify('good, fast and reliable');
    expect(confidenceOf(three) > confidenceOf(one)).toBe(true);
  });

  it('returns Comprehend-shaped scores that sum to 1 with the label on top', () => {
    for (const text of ['I love it', 'awful and slow', 'Great, but buggy', 'See the docs']) {
      const result = classify(text);
      const values = Object.values(result.scores);
      expect(Object.keys(result.scores)).toEqual(['Positive', 'Negative', 'Neutral', 'Mixed']);
      expect(Math.abs(values.reduce((a, b) => a + b, 0) - 1) < 1e-9).toBe(true);
      expect(confidenceOf(result)).toBe(Math.max(...values));
    }
  });
});
