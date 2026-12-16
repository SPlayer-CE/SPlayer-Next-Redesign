import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig, motionValue } from "framer-motion";
import { RotateCcw, X } from "lucide-react";
import type { Line, Theme, VisualizerMode } from "./types";
import VisualizerRenderer from "./components/visualizer/VisualizerRenderer";
import { getVisualizerRegistryEntry } from "./components/visualizer/registry";
import {
  getVisualizerTuning,
  type VisualizerTuningBundle,
} from "./components/visualizer/tuningRegistry";
import { createEmptyAudioBands } from "./stores/motionSignals";
import { translateFolia } from "./shims/react-i18next";

const TUNINGS_STORAGE_KEY = "splayer-folia-tunings-v1";

export interface FoliaBridgeSnapshot {
  mode: VisualizerMode;
  lines: Line[];
  paused: boolean;
  theme: Theme;
  coverUrl: string | null;
  seed: string;
  songTitle: string | null;
  songArtist: string | null;
  songAlbum: string | null;
  isDaylight: boolean;
  showTranslation: boolean;
  showRomanization: boolean;
  tuningOpen: boolean;
  onCloseTuning: () => void;
}

export interface FoliaBridgeStore {
  getSnapshot: () => FoliaBridgeSnapshot;
  getTimeSec: () => number;
  subscribe: (listener: () => void) => () => void;
  subscribeTime: (listener: (timeSec: number) => void) => () => void;
}

class FoliaErrorBoundary extends Component<
  { mode: string; children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prevProps: { mode: string }) {
    if (prevProps.mode !== this.props.mode && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-white/70">
          Folia Visualizer ({this.props.mode}) render failed: {this.state.error.message}
        </div>
      );
    }
    return this.props.children;
  }
}

const findCurrentLineIndex = (lines: Line[], timeSec: number): number => {
  if (!lines.length) return -1;
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startTime <= timeSec) {
      active = i;
    } else {
      break;
    }
  }
  return active;
};

const loadStoredTunings = (): Record<string, unknown> => {
  try {
    const raw = localStorage.getItem(TUNINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

const saveStoredTunings = (tunings: Record<string, unknown>): void => {
  try {
    localStorage.setItem(TUNINGS_STORAGE_KEY, JSON.stringify(tunings));
  } catch {
    // 忽略持久化写入异常
  }
};

const audioPower = motionValue(0);
const audioBands = createEmptyAudioBands();
const TRANSPARENT_BACKGROUND = { mode: "common" as const, transparent: true };

const isMacPlatform = typeof navigator !== "undefined" && navigator.platform.startsWith("Mac");

export const FoliaVisualizerApp: React.FC<{ store: FoliaBridgeStore }> = ({ store }) => {
  const [snap, setSnap] = useState<FoliaBridgeSnapshot>(() => store.getSnapshot());
  const [currentLineIndex, setCurrentLineIndex] = useState(() =>
    findCurrentLineIndex(store.getSnapshot().lines, store.getTimeSec()),
  );
  const [currentTimeMv] = useState(() => motionValue(store.getTimeSec()));
  const [tunings, setTunings] = useState<Record<string, unknown>>(() => loadStoredTunings());
  const linesRef = useRef<Line[]>(snap.lines);
  linesRef.current = snap.lines;

  useEffect(() => {
    const syncState = () => {
      const next = store.getSnapshot();
      linesRef.current = next.lines;
      setSnap(next);
      const nextIndex = findCurrentLineIndex(next.lines, store.getTimeSec());
      setCurrentLineIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };
    syncState();
    const unsubState = store.subscribe(syncState);
    const unsubTime = store.subscribeTime((timeSec) => {
      currentTimeMv.set(timeSec);
      const nextIndex = findCurrentLineIndex(linesRef.current, timeSec);
      setCurrentLineIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    });
    return () => {
      unsubState();
      unsubTime();
    };
  }, [store, currentTimeMv]);

  const currentAdapter = useMemo(() => getVisualizerTuning(snap.mode), [snap.mode]);
  const currentEntry = useMemo(() => getVisualizerRegistryEntry(snap.mode), [snap.mode]);

  const currentTuning = useMemo(() => {
    if (!currentAdapter) return undefined;
    const saved = tunings[snap.mode];
    if (!saved) return currentAdapter.defaults;
    if (!currentAdapter.storage)
      return { ...(currentAdapter.defaults as object), ...(saved as object) };
    try {
      return currentAdapter.storage.read(saved);
    } catch {
      return currentAdapter.defaults;
    }
  }, [currentAdapter, snap.mode, tunings]);

  const resolvedBundle = useMemo<VisualizerTuningBundle>(() => {
    const bundle: Record<string, unknown> = { ...tunings };
    if (currentAdapter && currentTuning !== undefined) {
      bundle[snap.mode] = currentTuning;
    }
    return bundle as VisualizerTuningBundle;
  }, [tunings, currentAdapter, currentTuning, snap.mode]);

  const handleTuningChange = useCallback(
    (patch: Record<string, unknown>) => {
      if (!currentAdapter) return;
      const storage = currentAdapter.storage;
      setTunings((prev) => {
        const base =
          prev[snap.mode] !== undefined
            ? (() => {
                if (!storage)
                  return { ...(currentAdapter.defaults as object), ...(prev[snap.mode] as object) };
                try {
                  return storage.read(prev[snap.mode]);
                } catch {
                  return currentAdapter.defaults;
                }
              })()
            : currentAdapter.defaults;
        const merged = storage
          ? storage.merge(base as never, patch as never)
          : { ...(base as object), ...patch };
        const next = { ...prev, [snap.mode]: merged };
        saveStoredTunings(next);
        return next;
      });
    },
    [currentAdapter, snap.mode],
  );

  const handleResetTuning = useCallback(() => {
    if (!currentAdapter) return;
    setTunings((prev) => {
      const next = { ...prev, [snap.mode]: currentAdapter.defaults };
      saveStoredTunings(next);
      return next;
    });
  }, [currentAdapter, snap.mode]);

  const hasSettingsPanel = Boolean(currentEntry?.renderSettingsPanel);
  const modeDisplayName = translateFolia(currentEntry.labelKey, {
    defaultValue: currentEntry.labelFallback,
  });

  return (
    <MotionConfig reducedMotion="user">
      <div className="absolute inset-0 overflow-hidden">
        <FoliaErrorBoundary mode={snap.mode}>
          <VisualizerRenderer
            mode={snap.mode}
            animateStyleSwitch={!isMacPlatform}
            lines={snap.lines}
            currentLineIndex={currentLineIndex}
            currentTime={currentTimeMv}
            paused={snap.paused}
            theme={snap.theme}
            subtitleTheme={snap.theme}
            coverUrl={snap.coverUrl}
            seed={snap.seed}
            songTitle={snap.songTitle}
            songArtist={snap.songArtist}
            songAlbum={snap.songAlbum}
            isDaylight={snap.isDaylight}
            audioPower={audioPower}
            audioBands={audioBands}
            showText
            showSubtitleTranslation={snap.showTranslation}
            hideTranslationSubtitle={!snap.showTranslation}
            subtitleContentMode={snap.showRomanization ? "romanization" : "translation"}
            showHarmonySubtitle
            harmonySubtitleBackground
            visualizerOpacity={1}
            isPreviewMode={false}
            isPanelOpen={snap.tuningOpen}
            alwaysShowBackButton={false}
            staticMode={false}
            backgroundStaticMode={false}
            background={TRANSPARENT_BACKGROUND as never}
            visualizerTunings={resolvedBundle}
            onVisualizerTuningChange={handleTuningChange as (patch: object) => void}
          />
        </FoliaErrorBoundary>

        {snap.tuningOpen && (
          <aside
            className="pointer-events-auto fixed top-16 bottom-24 right-4 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-white/18 bg-neutral-950/75 text-white shadow-2xl backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">
                  {modeDisplayName} · 动画微调
                </div>
                <div className="text-[11px] text-white/50">实时调整当前 Folia 动画参数</div>
              </div>
              <div className="flex items-center gap-1">
                {currentAdapter && (
                  <button
                    type="button"
                    title="重置默认"
                    onClick={handleResetTuning}
                    className="flex h-7 w-7 cursor-pointer appearance-none items-center justify-center rounded-lg border-0 bg-transparent text-white/75 transition-colors hover:bg-white/14 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  title="关闭"
                  onClick={snap.onCloseTuning}
                  className="flex h-7 w-7 cursor-pointer appearance-none items-center justify-center rounded-lg border-0 bg-transparent text-white/75 transition-colors hover:bg-white/14 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3">
              {hasSettingsPanel && currentEntry.renderSettingsPanel ? (
                <FoliaErrorBoundary mode={`${snap.mode}-panel`}>
                  {currentEntry.renderSettingsPanel({
                    t: translateFolia,
                    isDaylight: snap.isDaylight,
                    theme: snap.theme,
                    controlCardBg: "bg-white/[0.04]",
                    rangeInputClass: "",
                    tuning: currentTuning,
                    onTuningChange: handleTuningChange,
                    settings: {} as never,
                  })}
                </FoliaErrorBoundary>
              ) : (
                <div className="flex h-32 items-center justify-center text-xs text-white/50">
                  当前模式暂无可微调参数
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </MotionConfig>
  );
};
