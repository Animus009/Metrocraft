import React from 'react';
import { Music } from 'lucide-react';
import { useBackgroundMusic } from '../game/backgroundMusic';

interface MusicToggleButtonProps {
  compact?: boolean;
  showLabel?: boolean;
  className?: string;
}

export const MusicToggleButton: React.FC<MusicToggleButtonProps> = ({
  compact = false,
  showLabel = false,
  className = '',
}) => {
  const { enabled, toggleMusic } = useBackgroundMusic();

  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-pressed={enabled}
      aria-label={enabled ? 'Turn background music off' : 'Turn background music on'}
      title={enabled ? 'Background Music: ON (Click to mute)' : 'Background Music: OFF (Click to play)'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border transition-colors cursor-pointer select-none touch-manipulation ${
        compact ? 'min-h-[34px] min-w-[36px] px-2 py-1.5 text-xs' : 'min-h-[38px] px-3 py-1.5 text-xs'
      } ${
        enabled
          ? 'bg-emerald-950/90 hover:bg-emerald-900/90 border-emerald-400/50 text-emerald-200 font-semibold'
          : 'bg-[#121a26] hover:bg-[#1a2536] border-white/12 text-slate-400 hover:text-slate-200'
      } ${className}`}
    >
      <span className="relative inline-flex items-center justify-center w-4 h-4 shrink-0">
        <Music className={`w-4 h-4 ${enabled ? 'text-emerald-300' : 'text-slate-500'}`} />
        {!enabled && (
          <svg
            viewBox="0 0 16 16"
            className="absolute inset-0 w-4 h-4 pointer-events-none"
            aria-hidden="true"
          >
            <line
              x1="2"
              y1="2"
              x2="14"
              y2="14"
              stroke="#f87171"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </span>
      {showLabel ? (
        <span className="whitespace-nowrap">
          Music: <span className="font-mono-num">{enabled ? 'ON' : 'OFF'}</span>
        </span>
      ) : (
        <span className="hidden xl:inline font-mono-num text-[11px] leading-none">
          {enabled ? 'ON' : 'OFF'}
        </span>
      )}
    </button>
  );
};
