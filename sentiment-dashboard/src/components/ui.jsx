// Shared building blocks: logo, cards, swatches, sparklines, pills.

import { smoothPath } from '../lib/smoothPath.js';
import { FONT_MONO, ACCENT, COLORS, LABELS, UI, glow } from '../theme.js';
export function PulseLogo({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true"
         style={{ display: 'block', flexShrink: 0, animation: 'sp-logo-pulse 2s ease-in-out infinite' }}>
      <defs>
        <linearGradient id="lg-badge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a1a1a" />
          <stop offset="1" stopColor="#000000" />
        </linearGradient>
        <filter id="lg-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect x="3" y="3" width="42" height="42" rx="12" fill="url(#lg-badge)" stroke="#ffffff" strokeWidth="1.2" opacity="0.98" />
      <path d="M 7 25 H 17 L 20 20 L 23 25 L 26 13 L 30 36 L 33 25 L 35 25 H 41"
            fill="none" stroke="#ffffff" strokeWidth="2.2"
            strokeLinecap="round" strokeLinejoin="round" filter="url(#lg-glow)" />
      <circle cx="26" cy="13" r="2" fill="#ffffff" filter="url(#lg-glow)" />
    </svg>
  );
}

export const GitHubMark = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
  </svg>
);

export const cardStyle = {
  background: UI.card, border: `1px solid ${UI.border}`, borderRadius: 14,
  boxShadow: '0 8px 30px rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)', minWidth: 0,
};

export function Card({ id, title, hint, children }) {
  return (
    <section id={id} style={{ ...cardStyle, scrollMarginTop: 16, display: 'flex', flexDirection: 'column' }}>
      {title && (
        <div style={{ padding: '13px 18px', borderBottom: `1px solid ${UI.border}`, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: UI.ink }}>{title}</h2>
          {hint && <span style={{ fontSize: 12, color: UI.inkMute, textAlign: 'right' }}>{hint}</span>}
        </div>
      )}
      <div style={{ padding: 18, flex: 1 }}>{children}</div>
    </section>
  );
}

export const Swatch = ({ color, size = 10 }) => (
  <span aria-hidden="true" style={{ width: size, height: size, borderRadius: 3, background: color, flexShrink: 0, display: 'inline-block' }} />
);

// Tiny trend line for a KPI card. Shape only — the number beside it is the value.
export function Spark({ values, color }) {
  if (!values || values.length < 2) return null;
  const W = 78, H = 30, pad = 4;
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const pts = values.map((v, i) => [
    pad + (i / (values.length - 1)) * (W - 2 * pad),
    H - pad - ((v - lo) / span) * (H - 2 * pad),
  ]);
  const end = pts[pts.length - 1];
  return (
    <svg className="sp-spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d={smoothPath(pts)} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      <circle cx={end[0]} cy={end[1]} r="2.6" fill={color} />
    </svg>
  );
}

export function StatCard({ label, value, sub, color, spark }) {
  return (
    <div style={{ ...cardStyle, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: UI.inkSoft, marginBottom: 12 }}>
        {color && <Swatch color={color} />}
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <div style={{
          fontFamily: FONT_MONO, fontSize: 34, fontWeight: 600, lineHeight: 1, color: UI.ink,
          letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums',
        }}>{value}</div>
        {spark && <Spark values={spark} color={color || UI.inkSoft} />}
      </div>
      {sub && <div style={{ fontSize: 12, color: UI.inkMute, marginTop: 11 }}>{sub}</div>}
    </div>
  );
}

export function Banner({ children, color }) {
  return (
    <div role="alert" style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10,
      background: `${color}1a`, border: `1px solid ${color}66`, color: UI.ink,
      borderRadius: 12, padding: '10px 14px', marginBottom: 16, fontSize: 13,
    }}>
      {children}
    </div>
  );
}

export function SentimentPill({ sentiment }) {
  const c = COLORS[sentiment] || UI.inkMute;
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 999,
      fontSize: 12, fontWeight: 600, color: c, background: `${c}20`, whiteSpace: 'nowrap',
    }}>
      {LABELS[sentiment] || sentiment}
    </span>
  );
}

export function EmptyState({ onDemo }) {
  return (
    <div style={{ ...cardStyle, textAlign: 'center', padding: '56px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}><PulseLogo size={52} /></div>
      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: UI.ink }}>No data yet</div>
      <div style={{ fontSize: 14, color: UI.inkSoft, marginBottom: 20 }}>
        Run <code>python producer.py</code> to start the stream, or watch the simulated one.
      </div>
      <button onClick={onDemo} style={{
        background: ACCENT, color: '#000', border: 'none', borderRadius: 10,
        padding: '11px 22px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
        boxShadow: glow(ACCENT, 22, '55'), letterSpacing: '0.02em',
      }}>
        Use demo data
      </button>
    </div>
  );
}
