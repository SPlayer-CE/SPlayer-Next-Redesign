import type React from "react";

export const FoliumStageLayerSlot: React.FC<Record<string, unknown>> = () => null;
export const useFoliumTunings = () => ({});
export const useFoliumVisualizerSettings = () => ({});
export const useFoliumRegistryEntries = () => [];
export const useMissingFoliumSelections = () => [];
export const FoliumTuningCards: React.FC<Record<string, unknown>> = () => null;
export const visualizersRegistry = { get: () => null, list: () => [] };
export const tuningsRegistry = { get: () => null, list: () => [] };
export const backgroundsRegistry = { get: () => null, list: () => [] };
export const getModVisualizerEntry = () => null;
export const getModBackgroundEntry = () => null;
export const getMissingModVisualizer = () => null;
export const listModVisualizers = () => [];
export const listModBackgrounds = () => [];
export const resolveVisualizerTuningFromMods = (_mode: string, base: unknown) => base;
export const isModRegistryReady = () => true;
