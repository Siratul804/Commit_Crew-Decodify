import Phaser from 'phaser';

export const MENU_MUSIC_KEY = 'menu-music';
export const LEVEL_MUSIC_KEY = 'level-music';

const SETTINGS_KEY = 'decodify.audio.v1';

interface AudioSettings {
  muted: boolean;
  volume: number;
}

const DEFAULT_SETTINGS: AudioSettings = { muted: false, volume: 0.7 };
let settings = loadSettings();
let music: Phaser.Sound.BaseSound | undefined;
let currentMusicKey: string | undefined;

function loadSettings(): AudioSettings {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_SETTINGS };
    const stored = parsed as Partial<AudioSettings>;
    return {
      muted: typeof stored.muted === 'boolean' ? stored.muted : DEFAULT_SETTINGS.muted,
      volume:
        typeof stored.volume === 'number' && Number.isFinite(stored.volume)
          ? Phaser.Math.Clamp(stored.volume, 0, 1)
          : DEFAULT_SETTINGS.volume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function persistSettings(): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Audio controls remain usable when browser storage is unavailable.
  }
}

function hasVolumeControl(
  sound: Phaser.Sound.BaseSound,
): sound is Phaser.Sound.BaseSound & { setVolume(volume: number): Phaser.Sound.BaseSound } {
  return 'setVolume' in sound && typeof sound.setVolume === 'function';
}

function applyVolume(): void {
  if (music && hasVolumeControl(music)) music.setVolume(settings.muted ? 0 : settings.volume);
}

export function getAudioSettings(): Readonly<AudioSettings> {
  return settings;
}

export function setMusicMuted(muted: boolean): void {
  settings = { ...settings, muted };
  persistSettings();
  applyVolume();
}

export function setMusicVolume(volume: number): void {
  settings = { ...settings, volume: Phaser.Math.Clamp(volume, 0, 1) };
  persistSettings();
  applyVolume();
}

function startMusic(scene: Phaser.Scene, key: string): void {
  let activeMusic = music;
  if (!activeMusic || currentMusicKey !== key) {
    activeMusic?.stop();
    activeMusic?.destroy();
    activeMusic = scene.sound.add(key, { loop: true });
    music = activeMusic;
    currentMusicKey = key;
  }
  applyVolume();
  if (!activeMusic.isPlaying) activeMusic.play();
}

export function startMenuMusic(scene: Phaser.Scene): void {
  startMusic(scene, MENU_MUSIC_KEY);
}

export function startLevelMusic(scene: Phaser.Scene): void {
  startMusic(scene, LEVEL_MUSIC_KEY);
}

export function stopMusic(): void {
  music?.stop();
}
