import React from "react";
import { Sparkles } from "lucide-react";
import {
  DEFAULT_DIORAMA_GEOMETRY_VISIBILITY,
  type DioramaGeometryMode,
  type DioramaTuning,
} from "../../../types";
import { cycleValue, QuickControlChip, QuickControlToggle } from "../../shared/QuickControlChip";
import { defineVisualizer, type VisualizerQuickControlsProps } from "../definition";
import { DioramaSettingsPanel } from "../settingsPanels";

const VisualizerDiorama = React.lazy(() => import("./VisualizerDiorama"));

const GEOMETRY_MODES: DioramaGeometryMode[] = ["clouds", "corridor"];
const GEOMETRY_MODE_LABEL_KEYS: Record<DioramaGeometryMode, string> = {
  clouds: "options.dioramaGeometryModeClouds",
  corridor: "options.dioramaGeometryModeCorridor",
};

export default defineVisualizer({
  mode: "diorama",
  order: 80,
  labelKey: "ui.visualizerDiorama",
  labelFallback: "镜台",
  previewSeed: "diorama",
  previewStartOffset: 0,
  // 镜台：前后景深叠放的立体镜框
  glyph: (
    <>
      <rect x="3.5" y="6.5" width="13" height="11" rx="1.8" opacity="0.55" />
      <rect x="7.5" y="4.5" width="13" height="11" rx="1.8" />
    </>
  ),
  command: {
    title: "Visualizer: Diorama",
    description: "Switch to Diorama visualizer",
    keywords: ["diorama", "镜台", "3d"],
  },
  usesWordSegmentation: true,
  render: (props) => <VisualizerDiorama {...props} />,
  renderSettingsPanel: (props) => <DioramaSettingsPanel {...props} />,
  renderQuickControls: ({
    tuning,
    onTuningChange,
    t,
  }: VisualizerQuickControlsProps<DioramaTuning>) => {
    const visibility = tuning.geometryVisibility ?? DEFAULT_DIORAMA_GEOMETRY_VISIBILITY;
    const mode = visibility.mode ?? "clouds";
    const modeLabel = t(GEOMETRY_MODE_LABEL_KEYS[mode]);
    return (
      <>
        <QuickControlChip
          label={modeLabel}
          title={`${t("options.dioramaGeometryMode")}: ${modeLabel}`}
          onClick={() =>
            onTuningChange({
              geometryVisibility: {
                ...visibility,
                mode: cycleValue(GEOMETRY_MODES, mode),
              },
            })
          }
        />
        <QuickControlToggle
          active={tuning.showParticles}
          label={t("options.dioramaShowParticles")}
          onToggle={() => onTuningChange({ showParticles: !tuning.showParticles })}
        >
          <Sparkles size={14} />
        </QuickControlToggle>
      </>
    );
  },
});
