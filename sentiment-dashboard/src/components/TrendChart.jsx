// Net sentiment over time, hand-drawn in SVG (no chart library).

import { useState, useMemo } from 'react';
import { useAnimatedArray } from '../hooks.js';
import { moodOf, fmtTime, signed } from '../lib/sentiment.js';
import { smoothPath } from '../lib/smoothPath.js';
import { FONT_SANS, FONT_MONO, COLORS, LABELS, ORDER, UI, glow } from '../theme.js';
import { Swatch } from './ui.jsx';
// Net sentiment (−100…+100) per bucket as one line around a zero baseline, with
// the sentiment mix of each bucket as a strip underneath. One measure, one axis.
export function TrendChart({ trend }) {
  const nets = useMemo(() => trend.map(b => b.net), [trend]);
  const anim = useAnimatedArray(nets);
  const [hover, setHover] = useState(null);
  if (trend.length < 2) {
    return <div style={{ color: UI.inkMute, fontSize: 13 }}>Not enough data yet.</div>;
  }
  const n = trend.length;
  const GUTTER = 34, PLOT_H = 150;
  const xOf = (i) => ((i + 0.5) / n) * 100;
  const yOf = (v) => 50 - (Math.max(-100, Math.min(100, v)) / 100) * 44;
  const pts = nets.map((v, i) => [xOf(i), yOf(anim[i] ?? v)]);
  const line = smoothPath(pts);
  const area = `${line} L ${pts[n - 1][0]} 50 L ${pts[0][0]} 50 Z`;
  const last = pts[n - 1];
  const lastMood = moodOf(trend[n - 1].net);
  const h = hover != null && hover < n ? hover : null;
  const hb = h != null ? trend[h] : null;
  const perBucket = Math.round(trend.reduce((s, b) => s + b.total, 0) / n);

  return (
    <div role="img" aria-label={`Net sentiment over time, from ${signed(trend[0].net)} to ${signed(trend[n - 1].net)} across ${n} intervals.`}>
      <div style={{ position: 'relative', paddingLeft: GUTTER }} onMouseLeave={() => setHover(null)}>
        {/* y-axis labels */}
        {[100, 0, -100].map(v => (
          <span key={v} style={{
            position: 'absolute', left: 0, width: GUTTER - 8, textAlign: 'right', top: (yOf(v) / 100) * PLOT_H - 7,
            fontFamily: FONT_MONO, fontSize: 10.5, color: UI.inkMute, lineHeight: '14px',
          }}>{v === 0 ? '0' : signed(v)}</span>
        ))}

        <div style={{ position: 'relative', height: PLOT_H }}>
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }} viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              {/* colour follows the value: green above +15, red below −15, grey around zero */}
              <linearGradient id="net-stroke" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
                <stop offset={yOf(15) / 100} stopColor={COLORS.POSITIVE} />
                <stop offset="0.5" stopColor={COLORS.NEUTRAL} />
                <stop offset={yOf(-15) / 100} stopColor={COLORS.NEGATIVE} />
              </linearGradient>
            </defs>
            {[100, 50, -50, -100].map(v => (
              <line key={v} x1="0" x2="100" y1={yOf(v)} y2={yOf(v)} stroke="rgba(255,255,255,0.07)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            <line x1="0" x2="100" y1="50" y2="50" stroke="rgba(255,255,255,0.28)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <path d={area} fill="url(#net-stroke)" opacity="0.16" stroke="none" />
            <path d={line} fill="none" stroke="url(#net-stroke)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
          </svg>

          {/* hover guide + point */}
          {h != null && (
            <>
              <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${xOf(h)}%`, width: 1, background: 'rgba(255,255,255,0.35)' }} />
              <div style={{
                position: 'absolute', left: `${pts[h][0]}%`, top: `${pts[h][1]}%`, width: 10, height: 10, margin: '-5px 0 0 -5px',
                borderRadius: '50%', background: moodOf(hb.net).color, border: '2px solid #141417',
              }} />
            </>
          )}
          {/* pulsing marker on the newest point, coloured by the current mood */}
          {h == null && (
            <div style={{
              position: 'absolute', left: `${last[0]}%`, top: `${last[1]}%`, width: 9, height: 9, margin: '-4.5px 0 0 -4.5px',
              borderRadius: '50%', background: lastMood.color, boxShadow: glow(lastMood.color, 10, 'cc'),
              animation: 'sp-dot 1.6s ease-in-out infinite',
            }} />
          )}

          {/* tooltip: sits beside the guide, flips sides past the midpoint */}
          {hb && (
            <div style={{
              position: 'absolute', top: 4, zIndex: 2, pointerEvents: 'none', minWidth: 158,
              ...(xOf(h) < 50 ? { left: `calc(${xOf(h)}% + 12px)` } : { right: `calc(${100 - xOf(h)}% + 12px)` }),
              background: '#0b0b0d', border: `1px solid ${UI.border}`, borderRadius: 10, padding: '9px 11px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.6)', fontSize: 12, color: UI.inkSoft,
            }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 11, color: UI.inkMute, marginBottom: 6 }}>
                {fmtTime(hb.t)} – {fmtTime(hb.tEnd)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: UI.ink, fontWeight: 600, marginBottom: 6 }}>
                <span>Net sentiment</span><span style={{ fontFamily: FONT_MONO }}>{signed(hb.net)}</span>
              </div>
              {ORDER.map(key => (
                <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, lineHeight: 1.7 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><Swatch color={COLORS[key]} size={8} />{LABELS[key]}</span>
                  <span style={{ fontFamily: FONT_MONO, color: UI.ink }}>{hb[key]}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* sentiment mix per interval */}
        <div style={{ display: 'flex', gap: 2, height: 30, marginTop: 10 }}>
          {trend.map((b, i) => (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, opacity: h == null || h === i ? 1 : 0.4, transition: 'opacity .15s ease' }}>
              {ORDER.map(key => b[key] > 0 && (
                <div key={key} style={{ flex: b[key], background: COLORS[key], borderRadius: 2, minHeight: 2 }} />
              ))}
            </div>
          ))}
        </div>

        {/* hover hit-areas: one full-height column per interval */}
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: GUTTER, right: 0, display: 'flex' }}>
          {trend.map((_, i) => (
            <div key={i} style={{ flex: 1 }} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11, color: UI.inkMute, margin: `8px 0 0 ${GUTTER}px`, fontFamily: FONT_MONO }}>
        <span>{fmtTime(trend[0].t)}</span>
        <span style={{ fontFamily: FONT_SANS }}>each interval ≈ {perBucket} message{perBucket === 1 ? '' : 's'}</span>
        <span>{fmtTime(trend[n - 1].tEnd)}</span>
      </div>
      <div style={{ display: 'flex', gap: '6px 16px', flexWrap: 'wrap', margin: `12px 0 0 ${GUTTER}px` }}>
        {ORDER.map(key => (
          <span key={key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: UI.inkSoft }}>
            <Swatch color={COLORS[key]} />{LABELS[key]}
          </span>
        ))}
      </div>
    </div>
  );
}
