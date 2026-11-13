// Page chrome: header (status, clock, Start/Stop Monitoring), intro strip, footer.

import { AUTHOR, REPO_URL } from '../config.js';
import { fmtTime } from '../lib/sentiment.js';
import { FONT_MONO, ACCENT, UI, glow, textGlow } from '../theme.js';
import { PulseLogo, GitHubMark } from './ui.jsx';
export function Header({ status, paused, onTogglePause, lastSync, now, mood, hasData }) {
  return (
    <header className="sp-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <PulseLogo size={48} />
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 600, letterSpacing: '-0.01em', color: UI.ink }}>
            Sentiment{' '}
            <span style={{ color: ACCENT, fontWeight: 700, animation: 'sp-title-glow 2.4s ease-in-out infinite' }}>PULSE</span>
          </h1>
          {hasData && (
            <div style={{ marginTop: 5, fontSize: 14, color: UI.inkSoft }}>
              Overall mood:{' '}
              <span style={{ color: mood.color, fontWeight: 600, textShadow: textGlow(mood.color, 10) }}>{mood.word}</span>
            </div>
          )}
        </div>
      </div>

      <div className="sp-header-right">
        <div className="sp-status">
          <div style={{
            fontFamily: FONT_MONO, fontSize: 17, fontWeight: 600, lineHeight: 1,
            color: UI.ink, letterSpacing: '0.04em', fontVariantNumeric: 'tabular-nums',
          }}>
            {fmtTime(now)}
          </div>
          <span role="status" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, color: UI.inkMute }}>
            <span style={{
              width: 8, height: 8, borderRadius: '50%', background: status.color,
              boxShadow: status.pulse ? glow(status.color, 9, 'aa') : 'none',
              animation: status.pulse ? 'sp-live 1.6s ease-in-out infinite' : 'none',
            }} />
            <span style={{ color: UI.inkSoft, fontWeight: 500 }}>{status.label}</span>
            {lastSync && <span>· updated {fmtTime(lastSync)}</span>}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* aria-pressed = monitoring is ON (filled white); click to pause/resume the stream. */}
          <button className="sp-monitor-btn" onClick={onTogglePause} aria-pressed={!paused}>
            {paused ? (
              <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><polygon points="2.5,1.5 11,6 2.5,10.5" fill="currentColor" /></svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="2" width="8" height="8" rx="1" fill="currentColor" /></svg>
            )}
            {paused ? 'Start Monitoring' : 'Stop Monitoring'}
          </button>
          <a className="sp-icon-btn" href={REPO_URL} target="_blank" rel="noreferrer" aria-label="View source on GitHub" title="View source on GitHub">
            <GitHubMark />
          </a>
        </div>
      </div>
    </header>
  );
}

// One paragraph of context for someone landing here cold, plus the honest
// "this is simulated" note whenever the backend isn't the one talking.
export function Intro({ mode, onSwitchMode }) {
  return (
    <section className="sp-intro" aria-label="About this project">
      <p>
        <strong>A serverless NLP pipeline on AWS.</strong>{' '}
        Text streams through Kinesis → Lambda → Comprehend → DynamoDB and lands on this dashboard seconds later.{' '}
        {mode === 'demo' && (
          <>
            <span className="sp-badge">Demo</span>
            You’re watching a simulated stream — the backend is switched off between demos so it costs $0.
          </>
        )}
      </p>
      <div className="sp-intro-actions">
        {onSwitchMode && (
          <div className="sp-seg" role="group" aria-label="Data source">
            <button aria-pressed={mode === 'live'} onClick={() => onSwitchMode('live')}>Live API</button>
            <button aria-pressed={mode === 'demo'} onClick={() => onSwitchMode('demo')}>Demo</button>
          </div>
        )}
        <a className="sp-link" href="#architecture">How it works ↓</a>
        <a className="sp-link" href={REPO_URL} target="_blank" rel="noreferrer">View source ↗</a>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer style={{
      display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 20px',
      marginTop: 22, paddingTop: 16, borderTop: `1px solid ${UI.border}`, fontSize: 12, color: UI.inkMute,
    }}>
      <span>
        Built by{' '}
        <a className="sp-link" style={{ fontSize: 12, color: UI.ink }} href={AUTHOR.url} target="_blank" rel="noreferrer">{AUTHOR.name}</a>
        {' '}· React 19 + Vite · AWS SAM · Kinesis · Lambda · Comprehend · DynamoDB · API Gateway
      </span>
      <a className="sp-link" style={{ fontSize: 12 }} href={REPO_URL} target="_blank" rel="noreferrer">Source on GitHub ↗</a>
    </footer>
  );
}
