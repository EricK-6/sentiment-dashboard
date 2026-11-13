// Small React hooks used across the dashboard.

import { useState, useEffect, useRef } from 'react';
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches
  );
  useEffect(() => {
    const m = window.matchMedia?.(query);
    if (!m) return;
    const onChange = () => setMatches(m.matches);
    onChange();
    m.addEventListener('change', onChange);
    return () => m.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

// Tween an array of numbers toward its target whenever the target changes — used
// to make the trend curve move smoothly on every data update.
export function useAnimatedArray(target, ms = 550) {
  const [vals, setVals] = useState(target);
  const ref = useRef(target);
  const raf = useRef();
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      ref.current = target; setVals(target); return;   // no tween under reduced motion
    }
    const from = ref.current, to = target, start = performance.now();
    cancelAnimationFrame(raf.current);
    const tick = (t) => {
      const p = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      const next = to.map((v, i) => {
        const f = from[i] != null ? from[i] : v;
        return f + (v - f) * e;
      });
      ref.current = next;
      setVals(next);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, ms]);
  return vals;
}
