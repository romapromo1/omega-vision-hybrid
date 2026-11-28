import React, { useEffect, useRef, useState } from 'react';
import { initFluidSimulation } from '../utils/fluidSimulation';

export default function FluidCanvas() {
  const canvasRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setFallbackMode(true);
      return undefined;
    }

    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    try {
      const cleanup = initFluidSimulation(canvas);
      return cleanup;
    } catch {
      setFallbackMode(true);
      return undefined;
    }
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-black" aria-hidden="true">
      {!fallbackMode ? (
        <canvas ref={canvasRef} className="block w-full h-full" />
      ) : (
        <div
          className="w-full h-full"
          style={{
            background:
              'radial-gradient(circle at 20% 30%, rgba(79, 5, 255, 0.25), transparent 46%), radial-gradient(circle at 48% 52%, rgba(248, 76, 255, 0.2), transparent 48%), radial-gradient(circle at 75% 42%, rgba(255, 143, 240, 0.16), transparent 48%), radial-gradient(circle at 82% 72%, rgba(143, 190, 255, 0.2), transparent 50%), #000000',
          }}
        />
      )}
    </div>
  );
}
