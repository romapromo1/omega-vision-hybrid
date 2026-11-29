import React, { useEffect, useRef } from 'react';
import { initFluidSimulation } from '../utils/fluidSimulation';

export default function FluidCanvas() {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const cleanup = initFluidSimulation(host, { force2D: prefersReduced });
    return cleanup;
  }, []);

  return (
    <div
      ref={hostRef}
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-black"
      aria-hidden="true"
    />
  );
}
