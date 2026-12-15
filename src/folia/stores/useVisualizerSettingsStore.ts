const defaultSettings = {
  visualizerMode: "classic",
  visualizerTunings: {},
  visualizerOpacity: 1,
  showTranslation: true,
  showPronunciation: false,
  showHarmonySubtitle: true,
  harmonySubtitleBackground: true,
  subtitleContentMode: "translation",
  lyricRenderQuality: { scale: 1, antialias: "auto" as const },
  lyricAntialias: true,
  glowBlurQuantize: false,
  reduceMotion: false,
};

export const useVisualizerSettingsStore = <T = typeof defaultSettings>(
  selector?: (s: typeof defaultSettings) => T,
): T => (selector ? selector(defaultSettings) : (defaultSettings as unknown as T));

useVisualizerSettingsStore.getState = () => defaultSettings;
export const selectVisualizerSettingsSnapshot = () => defaultSettings;
