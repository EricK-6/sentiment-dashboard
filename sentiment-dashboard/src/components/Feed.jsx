// Live feed with sentiment filter chips.

import { useState, useEffect, useMemo } from 'react';
import { confidenceOf, fmtTime, fmtRelative } from '../lib/sentiment.js';
import { COLORS, LABELS, ORDER, UI } from '../theme.js';
import { Swatch, SentimentPill } from './ui.jsx';
const FEED_ROWS = 8, FEED_ROWS_MORE = 24;

export function Feed({ records, counts, filter, onFilter, onSelect, now }) {
  const [held, setHeld] = useState(null);     // snapshot shown while the mouse is over the list
  const [expanded, setExpanded] = useState(false);
  const filtered = useMemo(
    () => (filter === 'ALL' ? records : records.filter(r => r.sentiment === filter)),
    [records, filter]
  );
  useEffect(() => { setHeld(null); }, [filter]);

  // Rows shift down every time a message arrives, which makes them hard to click.
  // While a mouse is over the list we hold it still and count what's waiting.
  const list = held || filtered;
  const waiting = held ? Math.max(0, filtered.findIndex(r => r.id === held[0]?.id)) : 0;
  const rows = list.slice(0, expanded ? FEED_ROWS_MORE : FEED_ROWS);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <div role="group" aria-label="Filter feed by sentiment" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button className="sp-chip" aria-pressed={filter === 'ALL'} onClick={() => onFilter('ALL')}>
            All <span className="sp-chip-n">{records.length}</span>
          </button>
          {ORDER.map(key => (
            <button key={key} className="sp-chip" aria-pressed={filter === key} onClick={() => onFilter(filter === key ? 'ALL' : key)}>
              <Swatch color={COLORS[key]} size={8} />{LABELS[key]} <span className="sp-chip-n">{counts[key] || 0}</span>
            </button>
          ))}
        </div>
        <span aria-live="polite" style={{ fontSize: 12, color: UI.inkMute, minHeight: 16 }}>
          {waiting > 0 && `Holding still while you hover · ${waiting} new`}
        </span>
      </div>

      {rows.length === 0 ? (
        <div style={{ padding: '26px 8px', fontSize: 13, color: UI.inkMute, textAlign: 'center' }}>
          No {(LABELS[filter] || '').toLowerCase()} messages in view right now.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}
             onPointerEnter={e => { if (e.pointerType === 'mouse') setHeld(filtered); }}
             onPointerLeave={() => setHeld(null)}>
          {rows.map(r => (
            <button key={r.id} className={`sp-feed-row${r.source === 'you' ? ' is-you' : ''}`} onClick={() => onSelect(r)}
                    aria-label={`${LABELS[r.sentiment] || r.sentiment}: ${r.text}. Open details.`}>
              <span className="sp-feed-pill"><SentimentPill sentiment={r.sentiment} /></span>
              <span className="sp-feed-text">{r.text}</span>
              <span className="sp-feed-meta">
                <span>{r.source}</span>
                <span title={`${fmtTime(r.timestamp)} · ${(confidenceOf(r) * 100).toFixed(1)}% confidence`}>
                  {fmtRelative(r.timestamp, now)} · {(confidenceOf(r) * 100).toFixed(0)}%
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {list.length > FEED_ROWS && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
          <button className="sp-chip" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}>
            {expanded ? 'Show fewer' : `Show more (${Math.min(list.length, FEED_ROWS_MORE)})`}
          </button>
        </div>
      )}
    </div>
  );
}
