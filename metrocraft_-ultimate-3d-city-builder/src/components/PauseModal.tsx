import React from 'react';
import { Home, Music, Play, Save, Sliders, Volume2, VolumeX } from 'lucide-react';
import { useBackgroundMusic } from '../game/backgroundMusic';
import { GraphicsQuality } from '../game/types';

interface PauseModalProps {
  cityName: string;
  graphicsQuality: GraphicsQuality;
  sfxMuted: boolean;
  onChangeGraphics: (q: GraphicsQuality) => void;
  onToggleSfxMute: () => void;
  onResume: () => void;
  onSaveNow: () => void;
  onReturnToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  cityName,
  graphicsQuality,
  sfxMuted,
  onChangeGraphics,
  onToggleSfxMute,
  onResume,
  onSaveNow,
  onReturnToTitle,
}) => {
  const { enabled: musicEnabled, volume: musicVolume, toggleMusic, setMusicVolume } =
    useBackgroundMusic();

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-xl bg-[#0e1520] border border-white/14 shadow-2xl p-6 space-y-5">
        <div className="border-b border-white/10 pb-3">
          <h2 className="font-display text-xl font-bold text-white">Pause & Settings</h2>
          <p className="text-xs text-slate-400 mt-0.5">{cityName}</p>
        </div>

        <div className="space-y-2">
          <button
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Building
          </button>
          <button
            onClick={onSaveNow}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#162131] hover:bg-[#1e2d42] text-white border border-white/12 text-sm font-medium cursor-pointer"
          >
            <Save className="w-4 h-4 text-amber-400" />
            Save City Progress
          </button>
        </div>

        {/* Audio & Background Music Settings */}
        <div className="space-y-3 pt-3 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
            <Music className="w-3.5 h-3.5 text-emerald-400" />
            Audio & Background Music
          </div>

          <div className="p-3.5 rounded-lg bg-[#121a26] border border-white/8 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-white">Background Music</div>
                <div className="text-[11px] text-slate-400">
                  Plays continuously across menus & gameplay
                </div>
              </div>
              <button
                type="button"
                onClick={toggleMusic}
                aria-pressed={musicEnabled}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors touch-manipulation ${
                  musicEnabled
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-[#0b1018] text-slate-400 border-white/12 hover:text-white'
                }`}
              >
                {musicEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-300">Music Volume</span>
                <span className="font-mono-num font-semibold text-emerald-300">
                  {musicVolume}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={musicVolume}
                onChange={(e) => setMusicVolume(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
                aria-label="Background Music Volume"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                {sfxMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>Sound Effects (SFX)</span>
              </div>
              <button
                type="button"
                onClick={onToggleSfxMute}
                aria-pressed={!sfxMuted}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold border cursor-pointer transition-colors touch-manipulation ${
                  !sfxMuted
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-[#0b1018] text-slate-400 border-white/12 hover:text-white'
                }`}
              >
                {sfxMuted ? 'OFF' : 'ON'}
              </button>
            </div>
          </div>
        </div>

        {/* Graphics Quality Preset */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            Graphics Quality Preset
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(['low', 'medium', 'high', 'ultra'] as const).map((q) => (
              <button
                key={q}
                onClick={() => onChangeGraphics(q)}
                className={`py-2 rounded-md text-xs capitalize border cursor-pointer ${
                  graphicsQuality === q
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-[#121a26] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="text-[11px] text-slate-400 space-y-1 bg-[#121a26] p-3 rounded-lg border border-white/8">
          <div className="text-slate-200 font-medium mb-1">Controls</div>
          <div>WASD / Arrows or Left-Drag (Inspect) — Pan Camera</div>
          <div>Right-Drag / Q & E / Two-Finger Twist — Rotate</div>
          <div>Scroll Wheel / Pinch — Zoom · R — Rotate Building / Prop</div>
          <div>Ctrl+Z / Ctrl+Y — Undo / Redo · H — HUD · Esc — Pause</div>
        </div>

        {/* About & Developer Branding */}
        <div className="p-3 rounded-lg bg-[#111926] border border-amber-400/20 flex items-center justify-between gap-2 text-[11px]">
          <div>
            <div className="font-display font-bold text-white tracking-wide">
              METROCRAFT
            </div>
            <div className="text-slate-400">
              Developed by <span className="text-amber-300 font-semibold">ANIKET MUKHERJEE</span>
            </div>
          </div>
          <span className="font-mono-num text-[10px] text-slate-400 shrink-0">v2.2</span>
        </div>

        <button
          onClick={onReturnToTitle}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 text-rose-200 border border-rose-500/30 text-xs font-medium cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          Save & Return to Title Screen
        </button>
      </div>
    </div>
  );
};
