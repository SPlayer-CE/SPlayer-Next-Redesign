export const useVisualizerAssetStore = () => ({
  customBackgroundUrl: null as string | null,
  monetPortraitUrl: null as string | null,
});

export const useStatusMessageStore = () => ({
  pushMessage: () => {},
});

export const useAppViewStore = () => ({
  isPlayerOpen: true,
});

export const usePlaybackStore = () => ({
  currentTime: 0,
  duration: 0,
  paused: false,
});

export const usePlayerChromeSettingsStore = () => ({
  autoHide: true,
});

export const useVideoLayerSettingsStore = () => ({
  enabled: false,
  opacity: 0,
});

export const resolveVisualizerSetting = <T,>(_key: string, fallback: T): T => fallback;
