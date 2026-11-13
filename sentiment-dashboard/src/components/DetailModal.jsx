// Detail dialog for a single message: text plus confidence for every label.

import { useEffect, useRef } from 'react';
import { safeScore, fmtTime } from '../lib/sentiment.js';
import { FONT_MONO, COLORS, LABELS, UI, glow } from '../theme.js';
import { SentimentPill } from './ui.jsx';
export function DetailModal({ record, onClose }) {
  const sentiments = ['Positive', 'Negative', 'Neutral', 'Mixed'];
  const closeRef = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') { e.preventDefault(); closeRef.current?.focus(); } // only one control → keep focus inside
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
      backdropFilter: 'blur(3px)',
    }}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-modal="true"
        aria-label={`Message detail — ${LABELS[record.sentiment] || record.sentiment}`} style={{
        background: '#0b0b0d', border: `1px solid ${UI.border}`, borderRadius: 16, maxWidth: 520, width: '100%',
        boxShadow: `0 24px 60px rgba(0,0,0,0.7), ${glow(COLORS[record.sentiment] || '#ffffff', 40, '33')}`, overflow: 'hidden',
        animation: 'sp-pop-in .2s ease both',
      }}>
        <div style={{ padding: '14px 14px 14px 20px', borderBottom: `1px solid ${UI.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <SentimentPill sentiment={record.sentiment} />
            <span style={{ fontSize: 13, color: UI.inkSoft, fontFamily: FONT_MONO }}>{record.source} · {fmtTime(record.timestamp)}</span>
          </div>
          <button ref={closeRef} onClick={onClose} aria-label="Close" style={{
            all: 'unset', cursor: 'pointer', width: 32, height: 32, borderRadius: 8, flexShrink: 0,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: UI.inkSoft,
          }}>×</button>
        </div>
        <div style={{ padding: 20 }}>
          <div style={{ fontSize: 16, lineHeight: 1.5, color: UI.ink, marginBottom: 22 }}>“{record.text}”</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: UI.inkSoft, marginBottom: 12 }}>Confidence by label</div>
          {sentiments.map(sn => {
            const v = safeScore(record, sn);
            const key = sn.toUpperCase();
            return (
              <div key={sn} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4, color: key === record.sentiment ? UI.ink : UI.inkSoft }}>
                  <span>{sn}</span>
                  <span style={{ fontFamily: FONT_MONO }}>{(v * 100).toFixed(1)}%</span>
                </div>
                <div style={{ height: 8, background: UI.track, borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${v * 100}%`, height: '100%', background: COLORS[key], borderRadius: 4 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
