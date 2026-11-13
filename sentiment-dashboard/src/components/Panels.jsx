// Side panels: sentiment by source, and negative-spike alerts.

import { netSentiment, fmtRelative, signed } from '../lib/sentiment.js';
import { FONT_MONO, COLORS, LABELS, ORDER, UI } from '../theme.js';
// Volume (bar length) and sentiment mix (segments) for each source.
export function SourceBreakdown({ bySource }) {
  const rows = Object.entries(bySource).sort((a, b) => b[1].total - a[1].total).slice(0, 6);
  const max = rows[0]?.[1].total || 1;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
      {rows.map(([src, c]) => (
        <div key={src} title={ORDER.map(k => `${LABELS[k]} ${c[k] || 0}`).join(' · ')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5, marginBottom: 6 }}>
            <span style={{ color: UI.ink, fontFamily: FONT_MONO, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{src}</span>
            <span style={{ color: UI.inkMute, fontFamily: FONT_MONO, whiteSpace: 'nowrap' }}>
              <span style={{ color: UI.ink }}>{c.total}</span> · net {signed(netSentiment(c, c.total))}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 2, height: 8, width: `${Math.max(6, (c.total / max) * 100)}%`, transition: 'width .4s ease' }}>
            {ORDER.map(key => c[key] > 0 && (
              <div key={key} style={{ flex: c[key], background: COLORS[key], borderRadius: 2, minWidth: 2 }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Alerts({ anomalies, now }) {
  if (anomalies.length === 0) {
    return (
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, color: UI.inkSoft, lineHeight: 1.5 }}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
          <circle cx="9" cy="9" r="8" fill="none" stroke={COLORS.POSITIVE} strokeWidth="1.5" />
          <path d="M5.5 9.3 L8 11.7 L12.5 6.6" fill="none" stroke={COLORS.POSITIVE} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>
          <span style={{ color: UI.ink, fontWeight: 500 }}>No negative spikes in view.</span><br />
          <span style={{ color: UI.inkMute, fontSize: 12 }}>A spike is flagged when 4 of any 5 consecutive messages are negative.</span>
        </span>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {anomalies.map(a => (
        <div key={a.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
            <path d="M9 2 L16.5 15.5 H1.5 Z" fill={a.severity === 'high' ? COLORS.NEGATIVE : 'none'} stroke={COLORS.NEGATIVE} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M9 7 V11 M9 13 V13.4" stroke={a.severity === 'high' ? '#000' : COLORS.NEGATIVE} strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, color: UI.ink }}>
              {a.label} <span style={{ color: UI.inkMute }}>· {a.severity}</span>
            </div>
            <div style={{ fontSize: 11.5, color: UI.inkMute, fontFamily: FONT_MONO, marginTop: 2 }}>
              {a.source || 'unknown'} · {fmtRelative(a.t, now)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
