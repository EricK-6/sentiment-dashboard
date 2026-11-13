// "Try it" — demo mode only. A visitor's sentence is scored in the browser
// (lib/classify.js, because Comprehend is offline), walks the same seven stages
// as the architecture diagram, then lands at the top of the live feed.

import { useState, useEffect, useRef } from 'react';
import { classify } from '../lib/classify.js';
import { confidenceOf } from '../lib/sentiment.js';
import { UI } from '../theme.js';
import { cardStyle, SentimentPill } from './ui.jsx';
import { ARCH_NODES } from './Architecture.jsx';

const EXAMPLES = [
  'The new release is fast and I love it',
  'Checkout keeps crashing, this is unusable',
  'Great features, but the app is slow',
];
const STEP_MS = 380;
const LAST = ARCH_NODES.length - 1;

export function TryIt({ onArrive, reduceMotion }) {
  const [text, setText] = useState('');
  const [run, setRun] = useState(null);   // { record, step } — step = index of the stage reached
  const delivered = useRef(null);
  const travelling = run != null && run.step < LAST;

  // Advance one stage at a time…
  useEffect(() => {
    if (!run || run.step >= LAST) return;
    const id = setTimeout(() => setRun(r => (r ? { ...r, step: r.step + 1 } : r)), STEP_MS);
    return () => clearTimeout(id);
  }, [run]);

  // …and hand the record to the feed once it reaches the dashboard (exactly once).
  useEffect(() => {
    if (run && run.step >= LAST && delivered.current !== run.record.id) {
      delivered.current = run.record.id;
      onArrive(run.record);
    }
  }, [run, onArrive]);

  const send = (value) => {
    const clean = value.trim();
    if (!clean || travelling) return;
    const ts = Date.now();
    const record = { id: `you-${ts}`, timestamp: new Date(ts).toISOString(), text: clean, source: 'you', ...classify(clean) };
    setText('');
    setRun({ record, step: reduceMotion ? LAST : 0 });
  };

  return (
    <section aria-label="Try your own text" style={{ ...cardStyle, padding: '14px 16px', marginBottom: 16 }}>
      <form className="sp-try-form" onSubmit={e => { e.preventDefault(); send(text); }}>
        <label htmlFor="sp-try-input" style={{ fontSize: 14, fontWeight: 600, color: UI.ink, whiteSpace: 'nowrap' }}>Try it</label>
        <input id="sp-try-input" className="sp-try-input" value={text} onChange={e => setText(e.target.value)}
               maxLength={200} autoComplete="off" placeholder="Type a sentence and send it through the pipeline…" />
        <button type="submit" className="sp-try-send" disabled={!text.trim() || travelling}>
          {travelling ? 'Sending…' : 'Send'}
        </button>
      </form>

      {!run ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <span style={{ fontSize: 12, color: UI.inkMute }}>or try one:</span>
          {EXAMPLES.map(ex => (
            <button key={ex} type="button" className="sp-chip sp-try-example" onClick={() => send(ex)}>{ex}</button>
          ))}
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          <ol className="sp-try-stages" aria-hidden="true">
            {ARCH_NODES.map((node, i) => (
              <li key={node.id} className={`sp-try-stage${i <= run.step ? ' is-on' : ''}${i === run.step && travelling ? ' is-now' : ''}`}>
                <span className="sp-try-dot" />{node.label}
              </li>
            ))}
          </ol>
          <div aria-live="polite" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 10, fontSize: 13, color: UI.inkSoft, minHeight: 24 }}>
            {travelling ? (
              <span>“{run.record.text}” is at <strong style={{ color: UI.ink, fontWeight: 600 }}>{ARCH_NODES[run.step].label}</strong>…</span>
            ) : (
              <>
                <SentimentPill sentiment={run.record.sentiment} />
                <span>
                  <strong style={{ color: UI.ink, fontWeight: 600 }}>{(confidenceOf(run.record) * 100).toFixed(0)}% confidence</strong>
                  {' '}· “{run.record.text}” is now at the top of the live feed ↓
                </span>
              </>
            )}
          </div>
        </div>
      )}

      <p style={{ margin: '10px 0 0', fontSize: 12, color: UI.inkMute, lineHeight: 1.5 }}>
        Scored in your browser by a small keyword model — a stand-in for Amazon Comprehend, which is offline in demo mode.
      </p>
    </section>
  );
}
