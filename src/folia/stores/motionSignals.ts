import { motionValue } from "framer-motion";
import type { AudioBands } from "../types";

export const visualizerAudioPower = motionValue(0);
export const visualizerBeatPulse = motionValue(0);
export const beatImpact = motionValue(0);
export const downbeatImpact = motionValue(0);
export const audioPower = motionValue(0);
export const currentTime = motionValue(0);
export const lyricCurrentTime = motionValue(0);
export const handoffLyricCurrentTime = motionValue(0);
export const handoffProgress = motionValue(0);

export const createEmptyAudioBands = (): AudioBands => ({
  bass: motionValue(0),
  lowMid: motionValue(0),
  mid: motionValue(0),
  vocal: motionValue(0),
  treble: motionValue(0),
});

export const audioBands = createEmptyAudioBands();
