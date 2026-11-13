// App.jsx — Sentiment PULSE. Owns the data flow (live API polling or the
// simulated stream) and lays out the dashboard; the pieces live in
// components/, the pure data helpers in lib/, design tokens in theme.js.
//
// Data comes from the live API (polled every 5s) or, when no backend is
// reachable, from a built-in simulated stream — so the demo always works.
// VITE_API_URL is read at build time (config.js). No chart library.

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { AwsArchitecture } from './components/Architecture.jsx';
import { Breakdown } from './components/Breakdown.jsx';
import { DetailModal } from './components/DetailModal.jsx';
import { Feed } from './components/Feed.jsx';
import { Header, Intro, Footer } from './components/Header.jsx';
import { SourceBreakdown, Alerts } from './components/Panels.jsx';
import { TrendChart } from './components/TrendChart.jsx';
import { TryIt } from './components/TryIt.jsx';
import { PulseLogo, Card, StatCard, Banner, EmptyState } from './components/ui.jsx';
import { API_URL, POLL_MS, FETCH_TIMEOUT_MS, DEMO_TICK_MS, MAX_RECORDS } from './config.js';
import { useMediaQuery } from './hooks.js';
import { generateMockRecord, generateMockBatch } from './lib/mockStream.js';
import { computeStats, detectAnomalies, netSentiment, computeTrend, ratePerMinute, moodOf, pct, signed } from './lib/sentiment.js';
import { FONT_SANS, COLORS, UI } from './theme.js';
export default function App() {
  // Two independent ideas: WHERE data comes from (mode) and WHETHER it is
  // flowing (paused). Start/Stop Monitoring only pauses — it never errors.
  const [mode, setMode] = useState(API_URL ? 'live' : 'demo');
  const [paused, setPaused] = useState(false);
  const [records, setRecords] = useState(() => (API_URL ? [] : generateMockBatch()));
  const [loading, setLoading] = useState(Boolean(API_URL));
  const [liveError, setLiveError] = useState(null);
  const [liveAvailable, setLiveAvailable] = useState(false); // the live API has answered at least once
  const [lastSync, setLastSync] = useState(() => (API_URL ? null : new Date()));
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [now, setNow] = useState(() => Date.now());
  const narrow = useMediaQuery('(max-width: 760px)');
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const liveLoaded = useRef(false);
  const choseLive = useRef(false); // the visitor explicitly asked for the live API → don't auto-fallback

  // Live mode: poll the API.
  useEffect(() => {
    if (mode !== 'live' || paused) return;
    let cancelled = false;
    const fetchData = async () => {
      if (document.hidden) return;            // don't poll a background tab
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(API_URL, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!Array.isArray(json)) throw new Error('unexpected response');
        if (cancelled) return;
        setRecords([...json].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
        setLastSync(new Date());
        setLiveError(null);
        setLoading(false);
        liveLoaded.current = true;
        setLiveAvailable(true);
      } catch (err) {
        if (cancelled) return;
        // No backend reachable on first load → quietly fall back to the built-in
        // demo so the dashboard is always populated (works with the stack deleted).
        if (!liveLoaded.current && !choseLive.current) { setMode('demo'); return; }
        setLiveError(err.name === 'AbortError' ? 'request timed out' : err.message);
        setLoading(false);
      } finally {
        clearTimeout(timer);
      }
    };
    fetchData();
    const id = setInterval(fetchData, POLL_MS);
    const onVis = () => { if (!document.hidden) fetchData(); };  // refresh on return
    document.addEventListener('visibilitychange', onVis);
    return () => { cancelled = true; clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [mode, paused]);

  // Demo mode: seed once, then append a simulated record on every tick.
  useEffect(() => {
    if (mode !== 'demo') return;
    setRecords(prev => (String(prev[0]?.id).startsWith('mock-') ? prev : generateMockBatch()));
    setLastSync(new Date());
    setLiveError(null);
    setLoading(false);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'demo' || paused) return;
    const id = setInterval(() => {
      setRecords(prev => [generateMockRecord(), ...prev].slice(0, MAX_RECORDS));
      setLastSync(new Date());
    }, DEMO_TICK_MS);
    return () => clearInterval(id);
  }, [mode, paused]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const switchMode = (next) => {
    if (next === mode) return;
    choseLive.current = next === 'live';
    liveLoaded.current = false;
    setPaused(false);
    setLiveError(null);
    setFilter('ALL');
    if (next === 'live') { setRecords([]); setLoading(true); }
    setMode(next);
  };

  // A visitor's own sentence (demo mode) joins the stream like any other record.
  const addOwnRecord = useCallback((record) => {
    setRecords(prev => [record, ...prev].slice(0, MAX_RECORDS));
    setLastSync(new Date());
    setFilter('ALL');
  }, []);

  const stats = useMemo(() => computeStats(records), [records]);
  const trend = useMemo(() => computeTrend(records), [records]);
  const anomalies = useMemo(() => detectAnomalies(records), [records]);
  const rate = useMemo(() => ratePerMinute(records), [records]);

  const net = netSentiment(stats.counts, stats.total);
  const mood = moodOf(net);

  const status = paused
    ? { label: 'Paused', color: UI.inkMute, pulse: false }
    : mode === 'demo'
      ? { label: 'Demo stream', color: COLORS.POSITIVE, pulse: true }
      : liveError
        ? { label: 'Live API unreachable', color: COLORS.NEGATIVE, pulse: false }
        : { label: 'Live · AWS', color: COLORS.POSITIVE, pulse: true };

  const page = {
    minHeight: '100vh', background: `radial-gradient(1100px 520px at 50% -12%, #161616 0%, ${UI.pageBg} 55%)`,
    color: UI.ink, fontFamily: FONT_SANS, padding: narrow ? '16px 14px 28px' : '24px 24px 36px',
  };

  if (loading) {
    return (
      <div role="status" style={{ ...page, display: 'flex', alignItems: 'center', justifyContent: 'center', color: UI.inkSoft }}>
        <PulseLogo size={28} /> <span style={{ marginLeft: 12 }}>Connecting to the live API…</span>
      </div>
    );
  }

  const toggleFilter = (key) => setFilter(f => (f === key ? 'ALL' : key));

  return (
    <div style={page}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Header
          status={status}
          paused={paused}
          onTogglePause={() => setPaused(p => !p)}
          lastSync={lastSync}
          now={now}
          mood={mood}
          hasData={records.length > 0}
        />

        <Intro mode={mode} onSwitchMode={liveAvailable ? switchMode : null} />

        {mode === 'demo' && <TryIt onArrive={addOwnRecord} reduceMotion={reduceMotion} />}

        {liveError && (
          <Banner color={COLORS.NEGATIVE}>
            <span>
              Couldn’t reach the live API ({liveError}) — the AWS backend is probably switched off.
              {records.length > 0 && ' Showing the last data received.'}
            </span>
            <button className="sp-chip" onClick={() => switchMode('demo')}>Use demo data</button>
          </Banner>
        )}

        {records.length === 0 ? (
          <EmptyState onDemo={() => switchMode('demo')} />
        ) : (
          <>
            <div className="sp-kpis">
              <StatCard label="Total analyzed" value={stats.total.toLocaleString()}
                        sub={rate ? `≈ ${rate.toFixed(rate < 10 ? 1 : 0)} messages / min` : 'messages in view'} />
              <StatCard label="Positive" color={COLORS.POSITIVE} value={stats.counts.POSITIVE.toLocaleString()}
                        sub={`${pct(stats.counts.POSITIVE, stats.total).toFixed(0)}% of total`}
                        spark={trend.map(b => pct(b.POSITIVE, b.total))} />
              <StatCard label="Negative" color={COLORS.NEGATIVE} value={stats.counts.NEGATIVE.toLocaleString()}
                        sub={`${pct(stats.counts.NEGATIVE, stats.total).toFixed(0)}% of total`}
                        spark={trend.map(b => pct(b.NEGATIVE, b.total))} />
              <StatCard label="Net sentiment" color={mood.color} value={signed(net)}
                        sub={`${mood.word} · % positive − % negative`}
                        spark={trend.map(b => b.net)} />
            </div>

            <div className="sp-row sp-row-charts">
              <Card title="Sentiment breakdown" hint="select a row to filter the feed">
                <Breakdown counts={stats.counts} total={stats.total} filter={filter} onToggle={toggleFilter} />
              </Card>
              <Card title="Net sentiment over time" hint="hover or tap for detail">
                <TrendChart trend={trend} />
              </Card>
            </div>

            <div className="sp-row sp-row-feed">
              <Card title="Live feed" hint={paused ? 'paused' : mode === 'demo' ? 'simulated' : `polling every ${POLL_MS / 1000}s`}>
                <Feed records={records} counts={stats.counts} filter={filter} onFilter={setFilter} onSelect={setSelected} now={now} />
              </Card>
              <div className="sp-stack">
                <Card title="By source">
                  <SourceBreakdown bySource={stats.bySource} />
                </Card>
                <Card title="Alerts">
                  <Alerts anomalies={anomalies} now={now} />
                </Card>
              </div>
            </div>

            <Card id="architecture" title="How it works" hint="AWS architecture">
              <AwsArchitecture reduceMotion={reduceMotion} narrow={narrow} />
            </Card>
          </>
        )}

        <Footer />
      </div>

      {selected && <DetailModal record={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
