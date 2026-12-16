import {
  DEFAULT_DIORAMA_GEOMETRY_VISIBILITY,
  DEFAULT_DIORAMA_TUNING,
  DIORAMA_MOTE_CIRCUMFERENCE_MAX,
  DIORAMA_MOTE_CIRCUMFERENCE_MIN,
  DIORAMA_MOTE_RADIAL_MAX,
  DIORAMA_MOTE_RADIAL_MIN,
  DIORAMA_PARTICLE_DENSITY_MAX,
  DIORAMA_PARTICLE_DENSITY_MIN,
  DIORAMA_PARTICLE_GLOW_INTENSITY_MAX,
  DIORAMA_PARTICLE_GLOW_INTENSITY_MIN,
  DIORAMA_PARTICLE_SCALE_MAX,
  DIORAMA_PARTICLE_SCALE_MIN,
  type DioramaTuning,
} from "../../../types";
import {
  defineVisualizerTuning,
  modChoice,
  modNumber,
  MOD_SWITCH,
  type StoredTuningFields,
} from "../tuningDefinition";

declare module "../tuningDefinition" {
  interface VisualizerTuningSettings extends StoredTuningFields<
    "dioramaTuning",
    "handleSetDioramaTuning",
    "handleResetDioramaTuning",
    DioramaTuning
  > {}
}

const clamp = (value: number, min: number, max: number, fallback: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

/** 解析并钳制镜台样式的微调参数，缺省字段沿用 base */
const resolve = (values: Partial<DioramaTuning>, base: DioramaTuning): DioramaTuning => ({
  render: values.render ?? base.render,
  cameraSpeed: clamp(values.cameraSpeed ?? base.cameraSpeed, 0.2, 3, base.cameraSpeed),
  motionAmount: clamp(values.motionAmount ?? base.motionAmount, 0, 2.5, base.motionAmount),
  audioReactivity: clamp(
    values.audioReactivity ?? base.audioReactivity,
    0,
    2.5,
    base.audioReactivity,
  ),
  geometryVisibility: {
    ...DEFAULT_DIORAMA_GEOMETRY_VISIBILITY,
    ...base.geometryVisibility,
    ...values.geometryVisibility,
  },
  particleDensity: Math.round(
    clamp(
      values.particleDensity ?? base.particleDensity,
      DIORAMA_PARTICLE_DENSITY_MIN,
      DIORAMA_PARTICLE_DENSITY_MAX,
      base.particleDensity,
    ),
  ),
  particleScale: clamp(
    values.particleScale ?? base.particleScale,
    DIORAMA_PARTICLE_SCALE_MIN,
    DIORAMA_PARTICLE_SCALE_MAX,
    base.particleScale,
  ),
  particleGlowEnabled: values.particleGlowEnabled ?? base.particleGlowEnabled,
  particleGlowIntensity: clamp(
    values.particleGlowIntensity ?? base.particleGlowIntensity,
    DIORAMA_PARTICLE_GLOW_INTENSITY_MIN,
    DIORAMA_PARTICLE_GLOW_INTENSITY_MAX,
    base.particleGlowIntensity,
  ),
  showParticles: values.showParticles ?? base.showParticles,
  backgroundParticleCircumference: Math.round(
    clamp(
      values.backgroundParticleCircumference ?? base.backgroundParticleCircumference,
      DIORAMA_MOTE_CIRCUMFERENCE_MIN,
      DIORAMA_MOTE_CIRCUMFERENCE_MAX,
      base.backgroundParticleCircumference,
    ),
  ),
  backgroundParticleRadial: Math.round(
    clamp(
      values.backgroundParticleRadial ?? base.backgroundParticleRadial,
      DIORAMA_MOTE_RADIAL_MIN,
      DIORAMA_MOTE_RADIAL_MAX,
      base.backgroundParticleRadial,
    ),
  ),
  glowEnabled: values.glowEnabled ?? base.glowEnabled,
  glowIntensity: clamp(values.glowIntensity ?? base.glowIntensity, 0, 2, base.glowIntensity),
  soulEnabled: values.soulEnabled ?? base.soulEnabled,
  soulIntensity: clamp(values.soulIntensity ?? base.soulIntensity, 0, 2, base.soulIntensity),
  soulActiveEnabled: values.soulActiveEnabled ?? base.soulActiveEnabled,
  gradientEnabled: values.gradientEnabled ?? base.gradientEnabled,
  gradientIntensity: clamp(
    values.gradientIntensity ?? base.gradientIntensity,
    0,
    2,
    base.gradientIntensity,
  ),
  keywordColoringEnabled: values.keywordColoringEnabled ?? base.keywordColoringEnabled,
});

export default defineVisualizerTuning<DioramaTuning>({
  mode: "diorama",
  defaults: DEFAULT_DIORAMA_TUNING,
  modKeys: {
    cameraSpeed: modNumber(0.2, 3),
    motionAmount: modNumber(0, 2.5),
    audioReactivity: modNumber(0, 2.5),
    particleDensity: modNumber(DIORAMA_PARTICLE_DENSITY_MIN, DIORAMA_PARTICLE_DENSITY_MAX),
    particleScale: modNumber(DIORAMA_PARTICLE_SCALE_MIN, DIORAMA_PARTICLE_SCALE_MAX),
    particleGlowEnabled: MOD_SWITCH,
    particleGlowIntensity: modNumber(
      DIORAMA_PARTICLE_GLOW_INTENSITY_MIN,
      DIORAMA_PARTICLE_GLOW_INTENSITY_MAX,
    ),
    showParticles: MOD_SWITCH,
    glowEnabled: MOD_SWITCH,
    glowIntensity: modNumber(0, 2),
    soulEnabled: MOD_SWITCH,
    soulIntensity: modNumber(0, 2),
    soulActiveEnabled: MOD_SWITCH,
    gradientEnabled: MOD_SWITCH,
    gradientIntensity: modNumber(0, 2),
    keywordColoringEnabled: MOD_SWITCH,
    "geometryVisibility.mode": modChoice(["clouds", "corridor"]),
  },
  settingsKey: "dioramaTuning",
  settingsSetterKey: "handleSetDioramaTuning",
  settingsResetterKey: "handleResetDioramaTuning",
  storage: {
    key: "diorama_tuning",
    read: (stored: Partial<DioramaTuning>) => resolve(stored, DEFAULT_DIORAMA_TUNING),
    merge: (held, patch) => resolve(patch, held),
    resetNotice: "notifications.dioramaReset",
  },
  apply: (props, tuning) => ({ ...props, dioramaTuning: tuning }),
});
