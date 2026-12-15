<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { LyricLine } from "lyric-kit";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { FoliaLyricStyle } from "@/types/settings";
import { useThemeStore } from "@/stores/theme";
import { useMediaStore } from "@/stores/media";
import { useStatusStore } from "@/stores/status";
import { getCurrentTime } from "@/services/playback";
import { usePlaybackTime } from "@/composables/usePlaybackTime";
import { getValidArtists } from "@shared/utils/track";
import type { Line, LyricBackgroundVocal, Theme, VisualizerMode, Word } from "./types";
import { detectChorusLines } from "./utils/chorusDetector";
import { segmentTextWords } from "./utils/lyrics/wordSegmentation";
import { foliaTuningPanelOpen } from "./tuningDrawerState";
import {
  FoliaVisualizerApp,
  type FoliaBridgeSnapshot,
  type FoliaBridgeStore,
} from "./FoliaVisualizerApp";

const props = withDefaults(
  defineProps<{
    lyricLines: LyricLine[];
    initialTime?: number;
    playing?: boolean;
    foliaStyle?: FoliaLyricStyle;
    showTranslation?: boolean;
    showRomanization?: boolean;
  }>(),
  {
    initialTime: 0,
    playing: false,
    foliaStyle: "classic",
    showTranslation: true,
    showRomanization: false,
  },
);

const emit = defineEmits<{
  (e: "seek", timeMs: number): void;
  (e: "ready"): void;
}>();

const themeStore = useThemeStore();
const media = useMediaStore();
const status = useStatusStore();

const hostRef = ref<HTMLElement | null>(null);
let reactRoot: Root | null = null;
const currentTimeMs = ref(props.initialTime);
let frozen = false;

/** 将 CSS 变量 "R G B" 转换为 #rrggbb */
const rgbVarToHex = (varName: string, fallback: string): string => {
  if (typeof document === "undefined") return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  const parts = raw.split(/\s+/).map(Number);
  if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
    return (
      "#" +
      parts
        .slice(0, 3)
        .map((n) =>
          Math.max(0, Math.min(255, Math.round(n)))
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  }
  return fallback;
};

/** 将过长的整行/长词拆分为短词元并按字符长度比例插值时间，避免 nowrap 容器溢出与重叠 */
const splitLongWord = (text: string, startSec: number, endSec: number): Word[] => {
  const normalized = text.replace(/\r?\n+/g, " ");
  if (normalized.length <= 4) {
    return [{ text: normalized, startTime: startSec, endTime: endSec }];
  }
  const rawSegments = segmentTextWords(normalized);
  const tokens: string[] = [];
  for (const seg of rawSegments) {
    if (!seg.segment) continue;
    // 空白或标点并入前一个词，避免孤立标点或多余空格撑破排版
    if (!seg.isWordLike && tokens.length > 0) {
      tokens[tokens.length - 1] += seg.segment;
    } else {
      tokens.push(seg.segment);
    }
  }
  if (tokens.length <= 1) {
    return [{ text: normalized, startTime: startSec, endTime: endSec }];
  }
  const totalLen = Math.max(
    1,
    tokens.reduce((sum, tok) => sum + tok.length, 0),
  );
  const duration = Math.max(0.1, endSec - startSec);
  let cursor = startSec;
  return tokens.map((tok, i) => {
    const share = (tok.length / totalLen) * duration;
    const tStart = cursor;
    const tEnd =
      i === tokens.length - 1 ? endSec : Math.min(endSec, cursor + Math.max(0.04, share));
    cursor = tEnd;
    return { text: tok, startTime: tStart, endTime: Math.max(tStart + 0.04, tEnd) };
  });
};

/** 将 SPlayer LyricLine[] 精确转换为 Folia 原版 Line[]，分离和声、自动分词并防止时间重叠 */
const adaptLines = (lines: LyricLine[]): Line[] => {
  const mainSource = lines.filter((line) => !line.isBG);
  const bgSource = lines.filter((line) => line.isBG);

  const result: Line[] = [];
  for (let idx = 0; idx < mainSource.length; idx++) {
    const line = mainSource[idx];
    const startSec = line.startTime / 1000;
    const nextStartSec = mainSource[idx + 1] ? mainSource[idx + 1].startTime / 1000 : undefined;
    const rawEndSec =
      (line.endTime || (nextStartSec ? nextStartSec * 1000 : line.startTime + 3000)) / 1000;
    const clampedEndSec =
      nextStartSec !== undefined && nextStartSec > startSec
        ? Math.min(rawEndSec, nextStartSec)
        : rawEndSec;
    const endSec = Math.max(startSec + 0.15, clampedEndSec);

    const rawWords = line.words.filter((w) => w.word.length > 0);
    const fullText = rawWords
      .map((w) => w.word.replace(/\r?\n+/g, " "))
      .join("")
      .trim();
    if (!fullText) continue;

    const words: Word[] =
      rawWords.length > 0
        ? rawWords.flatMap((w, wIdx) => {
            const wStart = Math.max(startSec, w.startTime / 1000);
            const nextWStart = rawWords[wIdx + 1] ? rawWords[wIdx + 1].startTime / 1000 : endSec;
            const rawWEnd = w.endTime ? w.endTime / 1000 : nextWStart;
            const wEnd = Math.max(wStart + 0.05, Math.min(endSec, rawWEnd));
            return splitLongWord(w.word, wStart, wEnd);
          })
        : splitLongWord(fullText, startSec, endSec);

    result.push({
      id: `${idx}-${line.startTime}`,
      startTime: startSec,
      endTime: endSec,
      fullText,
      words,
      translation: line.translatedLyric?.replace(/\r?\n+/g, " ").trim() || undefined,
      romanization: line.romanLyric?.replace(/\r?\n+/g, " ").trim() || undefined,
      agentId: line.isDuet ? "v2" : "v1",
    });
  }

  // 将背景和声行挂到对应主行，避免作为重复主行叠加渲染
  if (bgSource.length > 0 && result.length > 0) {
    for (const bg of bgSource) {
      const bgStart = bg.startTime / 1000;
      const bgEnd = Math.max(bgStart + 0.2, (bg.endTime || bg.startTime + 2000) / 1000);
      const bgText = bg.words
        .map((w) => w.word)
        .join("")
        .trim();
      if (!bgText) continue;

      let host = result[0];
      for (let i = 0; i < result.length; i++) {
        if (result[i].startTime <= bgStart + 0.5) host = result[i];
        else break;
      }
      const vocal: LyricBackgroundVocal = {
        text: bgText,
        startTime: bgStart,
        endTime: bgEnd,
        words: [{ text: bgText, startTime: bgStart, endTime: bgEnd }],
        translation: bg.translatedLyric?.trim() || undefined,
        romanization: bg.romanLyric?.trim() || undefined,
      };
      host.backgroundVocals = host.backgroundVocals ? [...host.backgroundVocals, vocal] : [vocal];
    }
  }

  // 复用 Folia 原版副歌检测：标记 isChorus 以触发浮名 Hero 错落块、花火副歌绽放及高潮特效
  const chorusSet = detectChorusLines(result.map((l) => l.fullText).join("\n"));
  if (chorusSet.size > 0) {
    const effects: Array<"bars" | "circles" | "beams"> = ["bars", "circles", "beams"];
    for (let i = 0; i < result.length; i++) {
      if (chorusSet.has(result[i].fullText.trim())) {
        result[i].isChorus = true;
        result[i].chorusEffect = effects[i % effects.length];
        result[i].chorusOrigin = "text";
      }
    }
  }

  return result;
};

/** 构造 Folia 原版 Theme 对象 */
const buildTheme = (): Theme => {
  const isDark = themeStore.isDark;
  const backgroundColor = isDark ? "#0d1117" : "#f4f6f9";
  const primaryColor = isDark ? "#f5f7fa" : "#111827";
  const secondaryColor = isDark ? "#475569" : "#cbd5e1";
  const accentColor = rgbVarToHex("--s-primary", "#fa2d48");

  return {
    name: isDark ? "SPlayer Dark" : "SPlayer Light",
    backgroundColor,
    primaryColor,
    accentColor,
    secondaryColor,
    fontStyle: "sans",
    fontWeight: 700,
    animationIntensity: "normal",
  };
};

/** 映射未引入的 3D 模式到最接近的已接入原版模式 */
const resolveMode = (style: FoliaLyricStyle): VisualizerMode => {
  if (style === "diorama") return "partita";
  return style as VisualizerMode;
};

const adaptedLines = computed<Line[]>(() => adaptLines(props.lyricLines));
const foliaTheme = computed<Theme>(() => {
  void themeStore.isDark;
  void media.track?.id;
  return buildTheme();
});

const stateSnapshot = computed<FoliaBridgeSnapshot>(() => {
  const track = media.track ?? status.currentTrack;
  const artist = getValidArtists(track?.artists)
    .map((a) => a.name)
    .join(" / ");
  return {
    mode: resolveMode(props.foliaStyle),
    lines: adaptedLines.value,
    paused: !props.playing,
    theme: foliaTheme.value,
    coverUrl: track?.cover ?? null,
    seed: String(track?.id ?? "splayer"),
    songTitle: track?.title ?? null,
    songArtist: artist || null,
    songAlbum: track?.album?.name ?? null,
    isDaylight: !themeStore.isDark,
    showTranslation: props.showTranslation,
    showRomanization: props.showRomanization,
    tuningOpen: foliaTuningPanelOpen.value,
    onCloseTuning: () => {
      foliaTuningPanelOpen.value = false;
    },
  };
});

const stateListeners = new Set<() => void>();
const timeListeners = new Set<(timeSec: number) => void>();

const notifyState = () => {
  for (const fn of stateListeners) fn();
};

const notifyTime = () => {
  const sec = currentTimeMs.value / 1000;
  for (const fn of timeListeners) fn(sec);
};

const bridgeStore: FoliaBridgeStore = {
  getSnapshot: () => stateSnapshot.value,
  getTimeSec: () => currentTimeMs.value / 1000,
  subscribe: (fn) => {
    stateListeners.add(fn);
    return () => stateListeners.delete(fn);
  },
  subscribeTime: (fn) => {
    timeListeners.add(fn);
    return () => timeListeners.delete(fn);
  },
};

const { start: startTick, stop: stopTick } = usePlaybackTime((ms) => {
  if (!frozen) {
    currentTimeMs.value = ms + status.lyricOffsetMs;
    notifyTime();
  }
});

watch(stateSnapshot, () => notifyState());

watch(
  () => props.playing,
  (playing) => {
    if (playing && !frozen) startTick();
    else stopTick();
  },
);

const setCurrentTime = (time: number): void => {
  currentTimeMs.value = time;
  notifyTime();
};

const freeze = (): void => {
  frozen = true;
  stopTick();
};

const resume = (): void => {
  frozen = false;
  currentTimeMs.value = getCurrentTime() + status.lyricOffsetMs;
  notifyTime();
  if (props.playing) startTick();
};

onMounted(() => {
  if (hostRef.value) {
    reactRoot = createRoot(hostRef.value);
    reactRoot.render(createElement(FoliaVisualizerApp, { store: bridgeStore }));
  }
  if (props.playing) startTick();
  emit("ready");
});

onBeforeUnmount(() => {
  stopTick();
  reactRoot?.unmount();
  reactRoot = null;
});

defineExpose({
  setCurrentTime,
  freeze,
  resume,
});
</script>

<template>
  <div ref="hostRef" class="absolute inset-0 overflow-hidden" />
</template>
