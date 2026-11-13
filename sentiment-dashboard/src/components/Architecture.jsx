// AWS architecture — two rows (snake) with an animated data-flow dot. Every
// stage is selectable and explains what it does in this project. On narrow
// screens the diagram becomes a vertical list with all descriptions visible.
// Icons are the service PNGs in /public.

import { useState } from 'react';
import { FONT_SANS, FONT_MONO, UI } from '../theme.js';
export const ARCH_NODES = [
  { id: 'producer', label: 'Producer', sub: 'python', img: '/ic-python.png',
    title: 'Producer · producer.py',
    desc: 'A local Python script streams sample reviews into Kinesis with PutRecord, one every two seconds. Each message carries its own UUID, which is what later makes every write idempotent.',
    tags: ['boto3', 'PutRecord', 'UUID per message'] },
  { id: 'kinesis', label: 'Kinesis', sub: 'stream', img: '/ic-kinesis.png',
    title: 'Kinesis Data Streams · sentiment-stream',
    desc: 'A single-shard stream buffers the incoming text for up to 24 hours and invokes the processor Lambda in batches of up to 10 through an event source mapping.',
    tags: ['1 shard', 'batches of 10', '24 h retention'] },
  { id: 'lambda', label: 'Lambda', sub: 'processor', img: '/ic-lambda.png',
    title: 'Lambda · SentimentProcessor',
    desc: 'Decodes each batch, scores it with a single Comprehend call and batch-writes the results to DynamoDB. Records that fail are reported individually, retried twice, then routed to an SQS dead-letter queue instead of being dropped.',
    tags: ['Python 3.13 · arm64', 'partial batch response', 'SQS dead-letter queue'] },
  { id: 'comprehend', label: 'Comprehend', sub: 'NLP', img: '/ic-comprehend.png',
    title: 'Amazon Comprehend · BatchDetectSentiment',
    desc: 'Managed NLP. Classifies up to 25 texts per call as Positive, Negative, Neutral or Mixed and returns a confidence score for every label — the numbers behind each feed row.',
    tags: ['up to 25 texts / call', '4 labels + confidence'] },
  { id: 'dynamo', label: 'DynamoDB', sub: 'table', img: '/ic-dynamodb.png',
    title: 'DynamoDB · SentimentResults',
    desc: 'An on-demand table keyed by the message UUID, so a retried record overwrites itself rather than duplicating. A ByTimestamp index returns the latest 100 results with a bounded Query — never a table Scan.',
    tags: ['on-demand billing', 'GSI · ByTimestamp', 'idempotent writes'] },
  { id: 'api', label: 'API Gateway', sub: '+ query λ', img: '/ic-api.png',
    title: 'API Gateway · GET /prod/sentiment',
    desc: 'A REST endpoint backed by a second Lambda, SentimentQuery, which reads the index newest-first and returns JSON with CORS headers.',
    tags: ['REST API', 'SentimentQuery Lambda', 'CORS'] },
  { id: 'react', label: 'Dashboard', sub: 'React', img: '/ic-react.png', aspect: 3.23,
    title: 'Dashboard · React + Vite on Amplify',
    desc: 'This page. It polls the API every five seconds and switches to a built-in simulated stream whenever the backend is offline, so the demo keeps working at no cost.',
    tags: ['React 19', 'hand-drawn SVG charts', 'simulation fallback'] },
];

// Snake layout: row 0 left→right (cols 0-3), then down, then row 1 right→left.
const ARCH_LAYOUT = [
  { col: 0, row: 0 }, { col: 1, row: 0 }, { col: 2, row: 0 }, { col: 3, row: 0 },
  { col: 3, row: 1 }, { col: 2, row: 1 }, { col: 1, row: 1 },
];

const ArchTags = ({ tags }) => (
  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
    {tags.map(t => <span key={t} className="sp-tag">{t}</span>)}
  </div>
);

export function AwsArchitecture({ reduceMotion, narrow }) {
  const [active, setActive] = useState(0);

  if (narrow) {
    return (
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
        {ARCH_NODES.map((node, i) => (
          <li key={node.id} style={{ display: 'flex', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
              <img src={node.img} alt="" width="44" height="44" style={{ borderRadius: 11, background: '#fff', objectFit: node.aspect ? 'contain' : 'cover' }} />
              {i < ARCH_NODES.length - 1 && <span style={{ flex: 1, width: 2, minHeight: 14, margin: '6px 0', background: 'rgba(255,255,255,0.18)', borderRadius: 1 }} />}
            </div>
            <div style={{ paddingBottom: i < ARCH_NODES.length - 1 ? 18 : 0, minWidth: 0 }}>
              <div style={{ fontSize: 11, fontFamily: FONT_MONO, color: UI.inkMute, letterSpacing: '0.08em' }}>STEP {i + 1}</div>
              <div style={{ fontSize: 14.5, fontWeight: 600, color: UI.ink, margin: '2px 0 5px' }}>{node.title}</div>
              <div style={{ fontSize: 13, lineHeight: 1.55, color: UI.inkSoft, marginBottom: 9 }}>{node.desc}</div>
              <ArchTags tags={node.tags} />
            </div>
          </li>
        ))}
      </ol>
    );
  }

  const W = 1000, H = 350;
  const margin = 100, cols = 4;
  const colStep = (W - 2 * margin) / (cols - 1);
  const boxW = 160, boxH = 120;
  const rowTop = [24, 204];
  const colX = (c) => margin + c * colStep;
  const rowCy = (r) => rowTop[r] + boxH / 2;
  const pos = ARCH_LAYOUT.map(({ col, row }) => ({ x: colX(col), y: rowCy(row) }));

  // Edge anchors for each node box.
  const rowOf = (i) => ARCH_LAYOUT[i].row;
  const edgeR = (i) => ({ x: pos[i].x + boxW / 2, y: pos[i].y });
  const edgeL = (i) => ({ x: pos[i].x - boxW / 2, y: pos[i].y });
  const edgeT = (i) => ({ x: pos[i].x, y: rowTop[rowOf(i)] });
  const edgeB = (i) => ({ x: pos[i].x, y: rowTop[rowOf(i)] + boxH });

  // A full S-curve between two anchors (horizontal or vertical section).
  const sCurve = (s, e) => {
    if (s.y === e.y) {
      const amp = 34, dx = e.x - s.x;
      return `C ${s.x + dx * 0.35} ${s.y - amp}, ${e.x - dx * 0.35} ${e.y + amp}, ${e.x} ${e.y}`;
    }
    const amp = 26, dy = e.y - s.y;
    return `C ${s.x - amp} ${s.y + dy * 0.35}, ${e.x + amp} ${e.y - dy * 0.35}, ${e.x} ${e.y}`;
  };

  // Each visible section is its own clear S, drawn edge-to-edge between boxes.
  const arcs = [
    [edgeR(0), edgeL(1)], [edgeR(1), edgeL(2)], [edgeR(2), edgeL(3)],
    [edgeB(3), edgeT(4)], [edgeL(4), edgeR(5)], [edgeL(5), edgeR(6)],
  ].map(([s, e]) => `M ${s.x} ${s.y} ${sCurve(s, e)}`);

  // One invisible continuous path drives the single flowing dot: it rides each
  // visible S in the gaps and hides behind the boxes between sections. Start and
  // end sit at the Producer/Dashboard centers so the loop restart is unseen.
  const flowD =
    `M ${pos[0].x} ${pos[0].y} L ${edgeR(0).x} ${edgeR(0).y} ${sCurve(edgeR(0), edgeL(1))}` +
    ` L ${edgeR(1).x} ${edgeR(1).y} ${sCurve(edgeR(1), edgeL(2))}` +
    ` L ${edgeR(2).x} ${edgeR(2).y} ${sCurve(edgeR(2), edgeL(3))}` +
    ` L ${edgeB(3).x} ${edgeB(3).y} ${sCurve(edgeB(3), edgeT(4))}` +
    ` L ${edgeL(4).x} ${edgeL(4).y} ${sCurve(edgeL(4), edgeR(5))}` +
    ` L ${edgeL(5).x} ${edgeL(5).y} ${sCurve(edgeL(5), edgeR(6))}` +
    ` L ${pos[6].x} ${pos[6].y}`;

  const current = ARCH_NODES[active];

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', height: 'auto' }} preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id="arc-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2.4" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {arcs.map((d, i) => (
          <g key={i}>
            <path d={d} fill="none" stroke="rgba(255,255,255,0.20)" strokeWidth="2" />
            <path d={d} fill="none" stroke="rgba(255,255,255,0.30)" strokeWidth="2" opacity="0.4" filter="url(#arc-glow)" />
          </g>
        ))}
        <path id="flow-all" d={flowD} fill="none" stroke="none" />
        {!reduceMotion && (
          <circle r="5" fill="#ffffff" filter="url(#arc-glow)">
            <animateMotion dur="7s" repeatCount="indefinite">
              <mpath href="#flow-all" />
            </animateMotion>
          </circle>
        )}

        {ARCH_NODES.map((node, i) => {
          const { x } = pos[i];
          const top = rowTop[ARCH_LAYOUT[i].row];
          const left = x - boxW / 2;
          // icon tile: square by default; wide (rectangular) for react so its
          // wordmark isn't cropped. contain-fit for wide, cover-fit for square.
          const tw = node.aspect ? Math.min(124, Math.round(58 * node.aspect)) : 58;
          const th = node.aspect ? Math.round(tw / node.aspect) : 58;
          const tx = x - tw / 2;
          const ty = top + 13 + (58 - th) / 2;
          const fit = node.aspect ? 'xMidYMid meet' : 'xMidYMid slice';
          const on = i === active;
          return (
            <g key={node.id} className={`sp-arch-node${on ? ' is-active' : ''}`} role="button" tabIndex={0}
               aria-pressed={on} aria-label={`Step ${i + 1}: ${node.title}`}
               onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}>
              <rect className="sp-arch-box" x={left} y={top} width={boxW} height={boxH} rx="16" fill="#0d0d0f" stroke="rgba(255,255,255,0.16)" strokeWidth="1.3" />
              <text x={left + 13} y={top + 22} fontFamily={FONT_MONO} fontSize="11" fill={on ? UI.ink : UI.inkMute}>{i + 1}</text>
              {/* icon fills its tile (source art trimmed); react keeps its wide aspect */}
              <clipPath id={`ic-clip-${node.id}`}><rect x={tx} y={ty} width={tw} height={th} rx="13" /></clipPath>
              <rect x={tx} y={ty} width={tw} height={th} rx="13" fill="#ffffff" />
              <image href={node.img} x={tx} y={ty} width={tw} height={th}
                     preserveAspectRatio={fit} clipPath={`url(#ic-clip-${node.id})`} />
              <text x={x} y={top + 90} textAnchor="middle" fontFamily={FONT_SANS} fontSize="15" fontWeight="600" fill={UI.ink}>{node.label}</text>
              <text x={x} y={top + 108} textAnchor="middle" fontFamily={FONT_MONO} fontSize="11" fill={UI.inkMute}>{node.sub}</text>
            </g>
          );
        })}

        {/* decorative faces mark tucked into the bottom-left corner (not part of the flow) */}
        <image href="/faces-mark.png" x={10} y={H - 76} width="66" height="66"
               preserveAspectRatio="xMidYMid meet" opacity="0.4" />
      </svg>

      {/* what the selected stage does in this project */}
      <div aria-live="polite" style={{
        marginTop: 14, padding: '14px 16px', minHeight: 132, borderRadius: 12,
        border: `1px solid ${UI.border}`, background: 'rgba(255,255,255,0.03)',
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginBottom: 6 }}>
          <span style={{ fontFamily: FONT_MONO, fontSize: 11, color: UI.inkMute, letterSpacing: '0.08em' }}>
            STEP {active + 1} / {ARCH_NODES.length}
          </span>
          <span style={{ fontSize: 15, fontWeight: 600, color: UI.ink }}>{current.title}</span>
        </div>
        <p style={{ margin: '0 0 11px', fontSize: 13.5, lineHeight: 1.6, color: UI.inkSoft, maxWidth: 860 }}>{current.desc}</p>
        <ArchTags tags={current.tags} />
      </div>
      <div style={{ color: UI.inkMute, fontSize: 12, marginTop: 10 }}>
        Hover or tab through the stages to follow a message from the producer to this page.
      </div>
    </div>
  );
}
