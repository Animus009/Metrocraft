import React, { useEffect, useState } from 'react';

interface StartupSplashProps {
  onComplete: () => void;
}

export const StartupSplash: React.FC<StartupSplashProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(12);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setProgress(54), 240);
    const t2 = window.setTimeout(() => setProgress(88), 720);
    const t3 = window.setTimeout(() => setProgress(100), 1150);
    const t4 = window.setTimeout(() => setFading(true), 1520);
    const t5 = window.setTimeout(() => onComplete(), 1920);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      className={`fixed inset-0 z-50 bg-[#090e16] flex flex-col items-center justify-center p-6 select-none cursor-pointer transition-opacity duration-400 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-label="Loading MetroCraft"
    >
      <div className="w-full max-w-md flex flex-col items-center text-center">
        {/* Architectural Skyline Emblem */}
        <svg
          viewBox="0 0 88 94"
          className="w-16 h-16 mb-5"
          aria-hidden="true"
        >
          <rect x="6" y="44" width="14" height="44" fill="#334155" />
          <rect x="24" y="24" width="16" height="64" fill="#475569" />
          <rect x="44" y="10" width="18" height="78" fill="#f59e0b" />
          <polygon points="53,1 44,10 62,10" fill="#fbbf24" />
          <rect x="66" y="34" width="14" height="54" fill="#64748b" />
          <rect x="4" y="88" width="80" height="3" fill="#e2e8f0" />
          <rect x="49" y="18" width="3.5" height="6" fill="#090e16" />
          <rect x="55" y="18" width="3.5" height="6" fill="#090e16" />
          <rect x="49" y="30" width="3.5" height="6" fill="#090e16" />
          <rect x="55" y="30" width="3.5" height="6" fill="#090e16" />
          <rect x="49" y="42" width="3.5" height="6" fill="#090e16" />
          <rect x="55" y="42" width="3.5" height="6" fill="#090e16" />
        </svg>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[0.14em] text-white">
          METROCRAFT
        </h1>
        <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400 mt-1.5">
          3D City Builder & Simulation
        </p>

        {/* Clean Loading Progress Track */}
        <div className="w-64 h-1.5 rounded-full bg-slate-800/90 overflow-hidden mt-8 border border-white/8">
          <div
            className="h-full bg-amber-500 transition-all duration-400 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Tasteful Developer Branding */}
        <div className="mt-7 pt-5 border-t border-white/10 w-72">
          <div className="text-[11px] uppercase tracking-[0.22em] text-slate-500">
            Developed by
          </div>
          <div className="font-display text-sm font-bold tracking-[0.16em] text-amber-300 mt-1">
            ANIKET MUKHERJEE
          </div>
        </div>

        <span className="mt-6 text-[10px] text-slate-500">
          Click anywhere to enter
        </span>
      </div>
    </div>
  );
};
