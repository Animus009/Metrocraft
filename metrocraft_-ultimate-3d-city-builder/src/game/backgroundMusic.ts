import { useEffect, useState } from 'react';

const BGM_STORAGE_KEY = 'metrocraft_bgm_settings_v1';
const BGM_TRACK_URL = '/assets/aistudio/Peaceful_Game_-_usesuno.com_a19460f9.mp3';

export interface BackgroundMusicState {
  enabled: boolean;
  volume: number; // 0..100
  isPlaying: boolean;
  waitingForGesture: boolean;
}

interface PersistedBgmSettings {
  enabled: boolean;
  volume: number;
}

type BgmListener = (state: BackgroundMusicState) => void;

/**
 * Persistent singleton BackgroundMusicManager.
 * Maintains exactly one looping HTMLAudioElement across all screens, menus, and city loads,
 * with smooth fade-in/fade-out transitions, persistent user preferences, and mobile/Android gesture unlock.
 * Completely independent from Web Audio SFX in soundEngine.
 */
class BackgroundMusicManager {
  private static instance: BackgroundMusicManager | null = null;

  private audio: HTMLAudioElement | null = null;
  private enabled = true;
  private volume = 65; // 0..100
  private isPlaying = false;
  private waitingForGesture = false;
  private fadeRafId: number | null = null;
  private gestureListenersBound = false;
  private listeners = new Set<BgmListener>();

  private constructor() {
    this.restorePreferences();
    if (typeof window !== 'undefined') {
      this.ensureAudioElement();
      this.bindUnlockListeners();
    }
  }

  public static getInstance(): BackgroundMusicManager {
    if (!BackgroundMusicManager.instance) {
      BackgroundMusicManager.instance = new BackgroundMusicManager();
    }
    return BackgroundMusicManager.instance;
  }

  private restorePreferences(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(BGM_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedBgmSettings>;
      if (typeof parsed.enabled === 'boolean') {
        this.enabled = parsed.enabled;
      }
      if (typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)) {
        this.volume = Math.max(0, Math.min(100, Math.round(parsed.volume)));
      }
    } catch {
      // Ignore storage read issues
    }
  }

  private persistPreferences(): void {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedBgmSettings = {
        enabled: this.enabled,
        volume: this.volume,
      };
      window.localStorage.setItem(BGM_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write issues
    }
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (this.audio) return this.audio;

    const el = new Audio();
    el.src = BGM_TRACK_URL;
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    // Improves inline playback reliability on mobile browsers / Android WebViews
    el.setAttribute('playsinline', 'true');

    el.addEventListener('play', () => {
      this.isPlaying = true;
      this.waitingForGesture = false;
      this.emit();
    });
    el.addEventListener('pause', () => {
      this.isPlaying = false;
      this.emit();
    });
    el.addEventListener('ended', () => {
      // Safeguard loop on mobile browsers if loop attribute ever hiccups
      if (this.enabled && this.audio) {
        this.audio.currentTime = 0;
        this.audio.play().catch(() => {});
      }
    });

    this.audio = el;
    return el;
  }

  private bindUnlockListeners(): void {
    if (this.gestureListenersBound || typeof window === 'undefined') return;
    this.gestureListenersBound = true;

    const unlock = () => {
      if (!this.enabled) return;
      if (this.isPlaying) {
        this.unbindUnlockListeners();
        return;
      }
      this.startPlayback(650);
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    this._unlockHandler = unlock;
  }

  private _unlockHandler: (() => void) | null = null;

  private unbindUnlockListeners(): void {
    if (!this.gestureListenersBound || !this._unlockHandler || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', this._unlockHandler);
    window.removeEventListener('touchstart', this._unlockHandler);
    window.removeEventListener('keydown', this._unlockHandler);
    this.gestureListenersBound = false;
    this._unlockHandler = null;
  }

  private cancelFade(): void {
    if (this.fadeRafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = null;
    }
  }

  private fadeTo(targetVolume: number, durationMs: number, onComplete?: () => void): void {
    const audio = this.ensureAudioElement();
    if (!audio || typeof window === 'undefined') return;

    this.cancelFade();
    const clampedTarget = Math.max(0, Math.min(1, targetVolume));
    const startVol = audio.volume;

    if (durationMs <= 16 || Math.abs(clampedTarget - startVol) < 0.005) {
      audio.volume = clampedTarget;
      onComplete?.();
      return;
    }

    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      // Smooth ease-out curve
      const eased = 1 - (1 - t) * (1 - t);
      audio.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * eased));
      if (t < 1) {
        this.fadeRafId = window.requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
        audio.volume = clampedTarget;
        onComplete?.();
      }
    };
    this.fadeRafId = window.requestAnimationFrame(step);
  }

  private startPlayback(fadeInMs = 800): void {
    const audio = this.ensureAudioElement();
    if (!audio || !this.enabled) return;

    const targetVol = this.volume / 100;

    // Already playing: never restart or spawn a second instance—just ensure volume is faded in
    if (!audio.paused) {
      this.isPlaying = true;
      this.waitingForGesture = false;
      this.fadeTo(targetVol, Math.min(fadeInMs, 350));
      this.emit();
      return;
    }

    audio.volume = 0;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.isPlaying = true;
          this.waitingForGesture = false;
          this.unbindUnlockListeners();
          if (this.enabled) {
            this.fadeTo(this.volume / 100, fadeInMs);
          } else {
            audio.pause();
            audio.volume = 0;
          }
          this.emit();
        })
        .catch(() => {
          // Autoplay blocked by browser policy until first user interaction
          this.waitingForGesture = true;
          this.isPlaying = false;
          this.bindUnlockListeners();
          this.emit();
        });
    } else {
      this.isPlaying = true;
      this.waitingForGesture = false;
      this.fadeTo(targetVol, fadeInMs);
      this.emit();
    }
  }

  /**
   * Called on game launch or when entering a city.
   * Respects saved ON/OFF preference and never restarts an already-playing track.
   */
  public ensureStarted(): void {
    if (!this.enabled) return;
    this.startPlayback(900);
  }

  public setEnabled(nextEnabled: boolean): void {
    if (this.enabled === nextEnabled) {
      // If already enabled but browser previously blocked autoplay, user clicking tries playback now
      if (nextEnabled && !this.isPlaying) {
        this.startPlayback(500);
      }
      return;
    }

    this.enabled = nextEnabled;
    this.persistPreferences();

    if (nextEnabled) {
      this.startPlayback(550);
    } else {
      this.waitingForGesture = false;
      const audio = this.audio;
      if (audio && !audio.paused) {
        this.fadeTo(0, 350, () => {
          if (!this.enabled && this.audio) {
            this.audio.pause();
          }
        });
      } else if (audio) {
        audio.volume = 0;
      }
    }
    this.emit();
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  public setVolume(nextVolume: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVolume)));
    this.volume = clamped;
    this.persistPreferences();

    if (this.enabled && this.audio && !this.audio.paused) {
      this.fadeTo(clamped / 100, 120);
    }
    this.emit();
  }

  public getState(): BackgroundMusicState {
    return {
      enabled: this.enabled,
      volume: this.volume,
      isPlaying: this.isPlaying,
      waitingForGesture: this.waitingForGesture,
    };
  }

  public subscribe(listener: BgmListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }
}

export const backgroundMusicManager = BackgroundMusicManager.getInstance();

export function useBackgroundMusic(): BackgroundMusicState & {
  toggleMusic: () => void;
  setMusicEnabled: (enabled: boolean) => void;
  setMusicVolume: (volume: number) => void;
} {
  const [state, setState] = useState<BackgroundMusicState>(() =>
    backgroundMusicManager.getState()
  );

  useEffect(() => {
    return backgroundMusicManager.subscribe(setState);
  }, []);

  return {
    ...state,
    toggleMusic: () => backgroundMusicManager.toggle(),
    setMusicEnabled: (enabled: boolean) => backgroundMusicManager.setEnabled(enabled),
    setMusicVolume: (volume: number) => backgroundMusicManager.setVolume(volume),
  };
}
