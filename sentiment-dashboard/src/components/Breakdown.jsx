// Sentiment breakdown — each row doubles as a filter for the feed.

import { pct } from '../lib/sentiment.js';
import { FONT_MONO, COLORS, LABELS, ORDER, UI } from '../theme.js';
import { Swatch } from './ui.jsx';
export function Breakdown({ counts, total, filter, onToggle }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 4, height: '100%' }}>
      {ORDER.map(key => {
        const value = counts[key] || 0;
        const p = pct(value, total);
        const on = filter === key;
        return (
          <button key={key} className={`sp-bd-row${filter !== 'ALL' && !on ? ' is-dim' : ''}`}
                  aria-pressed={on} onClick={() => onToggle(key)}
                  title={on ? 'Show all sentiments' : `Show only ${LABELS[key].toLowerCase()} messages in the feed`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 7 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: UI.ink }}>
                <Swatch color={COLORS[key]} />
                {LABELS[key]}
              </span>
              <span style={{ color: UI.ink, fontFamily: FONT_MONO, fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
                {p.toFixed(0)}% <span style={{ color: UI.inkMute }}>· {value.toLocaleString()}</span>
              </span>
            </div>
            <div style={{ height: 8, background: UI.track, borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ width: `${p}%`, height: '100%', background: COLORS[key], borderRadius: 4, transition: 'width .4s ease' }} />
            </div>
          </button>
        );
      })}
    </div>
  );
}
