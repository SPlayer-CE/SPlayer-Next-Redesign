import React, { useMemo, useState } from "react";
import { useMotionValueEvent } from "framer-motion";
import { DEFAULT_DIORAMA_TUNING, type DioramaTuning, type Line } from "../../../types";
import { resolveThemeFontStack, resolveThemeFontWeight } from "../../../utils/fontStacks";
import { resolveLyricTextDirection } from "../../../utils/lyrics/textDirection";
import { getLineRenderEndTime } from "../../../utils/lyrics/renderHints";
import type { VisualizerSharedProps } from "../definition";
import { useVisualizerRuntime } from "../runtime";
import VisualizerShell from "../VisualizerShell";
import VisualizerSubtitleOverlay from "../VisualizerSubtitleOverlay";
import { resolveWordColor } from "../wordColoring";
import { DioramaCanvasStage } from "./DioramaCanvasStage";

type VisualizerDioramaProps = VisualizerSharedProps;

interface WindowLineItem {
  line: Line;
  index: number;
  rel: number;
}

const WINDOW_BEFORE = 2;
const WINDOW_AFTER = 3;

const resolveDioramaTuning = (tuning?: DioramaTuning): DioramaTuning => ({
  ...DEFAULT_DIORAMA_TUNING,
  ...tuning,
  geometryVisibility: {
    ...DEFAULT_DIORAMA_TUNING.geometryVisibility,
    ...tuning?.geometryVisibility,
  },
});

/** 获取行在当前时刻的归一化进度 0..1 */
const computeLineProgress = (line: Line, timeSec: number): number => {
  const start = line.startTime;
  const end = Math.max(start + 0.08, getLineRenderEndTime(line));
  return Math.min(1, Math.max(0, (timeSec - start) / (end - start)));
};

const VisualizerDiorama: React.FC<VisualizerDioramaProps> = (props) => {
  const {
    currentTime,
    currentLineIndex,
    lines,
    theme,
    subtitleTheme,
    audioPower,
    audioBands,
    showText = true,
    paused = false,
    staticMode = false,
    dioramaTuning,
    lyricsFontScale = 1,
    subtitleFontScale = 1,
    subtitleOverlayOpacity,
    subtitleOverlayBackground,
    subtitleUpcomingLyricsBlur,
    isPlayerChromeHidden = false,
    hideTranslationSubtitle = false,
    subtitleOverlayLayout,
    showTranslation = true,
  } = props;

  const tuning = useMemo(() => resolveDioramaTuning(dioramaTuning), [dioramaTuning]);
  const [timeSec, setTimeSec] = useState(() => currentTime.get());

  useMotionValueEvent(currentTime, "change", (latest) => {
    setTimeSec(latest);
  });

  const { activeLine, nextLines } = useVisualizerRuntime({
    currentTime,
    currentLineIndex,
    lines,
    getLineEndTime: getLineRenderEndTime,
  });

  const centerIndex = useMemo(() => {
    if (lines.length === 0) return -1;
    if (currentLineIndex >= 0 && currentLineIndex < lines.length) return currentLineIndex;
    if (activeLine) {
      const found = lines.findIndex((item) => item === activeLine);
      if (found >= 0) return found;
    }
    return 0;
  }, [activeLine, currentLineIndex, lines]);

  const windowLines = useMemo<WindowLineItem[]>(() => {
    if (centerIndex < 0 || lines.length === 0) return [];
    const items: WindowLineItem[] = [];
    const start = Math.max(0, centerIndex - WINDOW_BEFORE);
    const end = Math.min(lines.length - 1, centerIndex + WINDOW_AFTER);
    for (let i = start; i <= end; i += 1) {
      items.push({
        line: lines[i],
        index: i,
        rel: i - centerIndex,
      });
    }
    return items;
  }, [centerIndex, lines]);

  const fontFamily = resolveThemeFontStack(theme.fontStyle);
  const fontWeight = resolveThemeFontWeight(theme.fontWeight);
  const primaryColor = theme.primaryColor || "#ffffff";
  const accentColor = theme.accentColor || "#a5b4fc";
  const motionScale = tuning.motionAmount;

  return (
    <VisualizerShell
      theme={theme}
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
    >
      <DioramaCanvasStage
        currentTime={currentTime}
        audioPower={audioPower}
        audioBands={audioBands}
        theme={theme}
        tuning={tuning}
        paused={paused}
        staticMode={staticMode}
      />

      {showText && (
        <div
          className="relative z-10 flex h-full w-full items-center justify-center px-8"
          style={{ perspective: "1100px" }}
        >
          <div
            className="relative flex w-full max-w-5xl flex-col items-center justify-center gap-4"
            style={{ transformStyle: "preserve-3d" }}
          >
            {windowLines.map((item) => {
              const isActive = item.rel === 0;
              const absRel = Math.abs(item.rel);
              const zDepth = isActive ? 42 : -absRel * 115;
              const yShift = item.rel * 16;
              const rotateX = item.rel * -7.5 * motionScale;
              const rotateY = item.rel === 0 ? 0 : item.rel * 5.5 * motionScale;
              const depthOpacity = isActive ? 1 : Math.max(0.16, 0.62 - absRel * 0.16);
              const lineText =
                typeof item.line.text === "string"
                  ? item.line.text
                  : (item.line.words?.map((w) => w.text).join("") ?? "");
              const lineDirection = resolveLyricTextDirection(lineText);
              const words = item.line.words;

              return (
                <div
                  key={`${item.index}-${item.line.startTime}`}
                  dir={lineDirection}
                  className="w-full text-center transition-transform duration-500 ease-out"
                  style={{
                    fontFamily,
                    fontWeight,
                    opacity: depthOpacity,
                    transform: `translate3d(0, ${yShift}px, ${zDepth}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
                    filter: isActive ? "none" : `blur(${Math.min(3, absRel * 0.85)}px)`,
                  }}
                >
                  {isActive && words && words.length > 0 ? (
                    <div
                      className="flex flex-wrap items-center justify-center gap-x-1.5 leading-tight"
                      style={{
                        fontSize: `${Math.round(40 * lyricsFontScale)}px`,
                      }}
                    >
                      {words.map((word, wordIdx) => {
                        const wordEnd = Math.max(word.startTime + 0.05, word.endTime);
                        const wordProgress = Math.min(
                          1,
                          Math.max(0, (timeSec - word.startTime) / (wordEnd - word.startTime)),
                        );
                        const isSung = timeSec >= word.startTime;
                        const isCurrentWord = timeSec >= word.startTime && timeSec <= wordEnd;
                        const targetColor = tuning.keywordColoringEnabled
                          ? resolveWordColor(word.text, theme.wordColors, accentColor)
                          : accentColor;
                        const wordGlow =
                          tuning.glowEnabled && isCurrentWord
                            ? `0 0 ${Math.round(18 * tuning.glowIntensity)}px ${targetColor}`
                            : "none";
                        const gradientFill =
                          tuning.gradientEnabled && isSung && wordProgress < 1
                            ? {
                                backgroundImage: `linear-gradient(90deg, ${targetColor} ${Math.round(wordProgress * 100)}%, ${primaryColor} ${Math.min(100, Math.round(wordProgress * 100) + 12)}%)`,
                                WebkitBackgroundClip: "text",
                                color: "transparent",
                              }
                            : {
                                color: isSung ? targetColor : primaryColor,
                              };
                        const showSoulGhost =
                          tuning.soulEnabled &&
                          (tuning.soulActiveEnabled ? isSung : isSung && !isCurrentWord);

                        return (
                          <span
                            key={`${wordIdx}-${word.startTime}`}
                            className="relative inline-block transition-transform duration-150"
                            style={{
                              textShadow: wordGlow,
                              transform: isCurrentWord
                                ? `translateY(${(-2.5 * tuning.glowIntensity).toFixed(1)}px) scale(1.03)`
                                : "none",
                              ...gradientFill,
                            }}
                          >
                            {word.text}
                            {showSoulGhost && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0"
                                style={{
                                  color: targetColor,
                                  opacity: Math.min(0.45, 0.24 * tuning.soulIntensity),
                                  transform: `translate3d(0, ${-6 * tuning.soulIntensity}px, 0) scale(${1 + 0.05 * tuning.soulIntensity})`,
                                  filter: "blur(2px)",
                                }}
                              >
                                {word.text}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      className="leading-snug tracking-tight"
                      style={{
                        fontSize: isActive
                          ? `${Math.round(40 * lyricsFontScale)}px`
                          : `${Math.round(24 * lyricsFontScale)}px`,
                        color: isActive
                          ? computeLineProgress(item.line, timeSec) > 0.02
                            ? accentColor
                            : primaryColor
                          : primaryColor,
                        textShadow:
                          isActive && tuning.glowEnabled
                            ? `0 0 ${Math.round(16 * tuning.glowIntensity)}px ${accentColor}`
                            : "none",
                      }}
                    >
                      {lineText}
                    </div>
                  )}

                  {isActive &&
                    showTranslation &&
                    !hideTranslationSubtitle &&
                    item.line.translation && (
                      <div
                        className="mt-2 text-center opacity-75"
                        style={{
                          fontSize: `${Math.round(18 * subtitleFontScale)}px`,
                          color: primaryColor,
                        }}
                      >
                        {item.line.translation}
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <VisualizerSubtitleOverlay
        activeLine={activeLine}
        nextLines={nextLines}
        currentTime={currentTime}
        theme={subtitleTheme ?? theme}
        fontScale={subtitleFontScale}
        opacity={subtitleOverlayOpacity}
        background={subtitleOverlayBackground}
        upcomingBlur={subtitleUpcomingLyricsBlur}
        isPlayerChromeHidden={isPlayerChromeHidden}
        hideTranslationSubtitle={hideTranslationSubtitle}
        layout={subtitleOverlayLayout}
      />
    </VisualizerShell>
  );
};

export default VisualizerDiorama;
