import React, { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";
import {
  DEFAULT_DIORAMA_GEOMETRY_VISIBILITY,
  type AudioBands,
  type DioramaTuning,
  type Theme,
} from "../../../types";
import {
  beatImpact as beatImpactValue,
  downbeatImpact as downbeatImpactValue,
} from "../../../stores/motionSignals";
import { parseColorChannels } from "../../../utils/colorMix";

interface DioramaCanvasStageProps {
  currentTime: MotionValue<number>;
  audioPower: MotionValue<number>;
  audioBands: AudioBands;
  theme: Theme;
  tuning: DioramaTuning;
  paused?: boolean;
  staticMode?: boolean;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  colorKind: 0 | 1 | 2;
  clusterIndex: number;
}

interface RippleRing {
  bornAt: number;
  z: number;
  major: boolean;
}

const CLUSTER_COUNT = 6;
const TUNNEL_SPAN = 1400;
const FOCAL_LENGTH = 560;
const MAX_RIPPLES = 12;

/** 生成确定性伪随机数，保证相同索引下的粒子结构稳定 */
const seeded = (index: number, salt: number): number => {
  const raw = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
};

const toRgba = (color: string, alpha: number, fallback: string): string => {
  const ch = parseColorChannels(color);
  if (!ch) return fallback;
  return `rgba(${ch.r}, ${ch.g}, ${ch.b}, ${alpha.toFixed(3)})`;
};

/** 根据微调参数生成点云或走廊隧道 3D 粒子集合 */
const buildFormationPoints = (tuning: DioramaTuning): Point3D[] => {
  const visibility = tuning.geometryVisibility ?? DEFAULT_DIORAMA_GEOMETRY_VISIBILITY;
  if (!visibility.enabled) return [];

  const points: Point3D[] = [];
  const total = Math.max(48, Math.min(720, Math.round(tuning.particleDensity * 0.45)));
  const scale = tuning.particleScale;

  if (visibility.mode === "corridor") {
    for (let i = 0; i < total; i += 1) {
      const ring = Math.floor(i / 18);
      const angle = (i % 18) * ((Math.PI * 2) / 18) + ring * 0.22;
      const radius = (210 + seeded(i, 11) * 140) * scale;
      const z = ((ring / Math.max(1, Math.ceil(total / 18))) * TUNNEL_SPAN) % TUNNEL_SPAN;
      points.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.78,
        z,
        size: 1.4 + seeded(i, 12) * 1.9,
        alpha: 0.35 + seeded(i, 13) * 0.55,
        colorKind: (i % 3) as 0 | 1 | 2,
        clusterIndex: ring % CLUSTER_COUNT,
      });
    }
    return points;
  }

  const enabledFamilies: Array<"strands" | "blobs" | "ribbons" | "rings"> = [];
  if (visibility.strands) enabledFamilies.push("strands");
  if (visibility.blobs) enabledFamilies.push("blobs");
  if (visibility.ribbons) enabledFamilies.push("ribbons");
  if (visibility.rings) enabledFamilies.push("rings");
  if (enabledFamilies.length === 0) return [];

  const perCluster = Math.max(12, Math.floor(total / CLUSTER_COUNT));
  for (let c = 0; c < CLUSTER_COUNT; c += 1) {
    const family = enabledFamilies[c % enabledFamilies.length];
    const side = c % 2 === 0 ? -1 : 1;
    const cx = side * (160 + seeded(c, 21) * 210);
    const cy = (seeded(c, 22) - 0.5) * 240;
    const cz = (c / CLUSTER_COUNT) * TUNNEL_SPAN;
    const radius = (95 + seeded(c, 23) * 65) * scale;

    for (let j = 0; j < perCluster; j += 1) {
      const idx = c * perCluster + j;
      let lx = 0;
      let ly = 0;
      let lz = 0;
      if (family === "strands") {
        // 立方体点阵
        lx = (seeded(idx, 31) - 0.5) * radius * 1.7;
        ly = (seeded(idx, 32) - 0.5) * radius * 1.7;
        lz = (seeded(idx, 33) - 0.5) * radius * 1.7;
      } else if (family === "blobs") {
        // 柱壳点云
        const a = seeded(idx, 34) * Math.PI * 2;
        lx = Math.cos(a) * radius;
        lz = Math.sin(a) * radius;
        ly = (seeded(idx, 35) - 0.5) * radius * 1.8;
      } else if (family === "ribbons") {
        // 四面体晶簇
        const u = seeded(idx, 36);
        const v = seeded(idx, 37) * (1 - u);
        const w = 1 - u - v;
        lx = (u - w) * radius * 1.4;
        ly = (v - 0.35) * radius * 1.6;
        lz = (w - 0.35) * radius * 1.4;
      } else {
        // 环形点圈
        const a = (j / perCluster) * Math.PI * 2;
        const jitter = (seeded(idx, 38) - 0.5) * 18;
        lx = Math.cos(a) * (radius * 1.15 + jitter);
        ly = Math.sin(a) * (radius * 1.15 + jitter);
        lz = (seeded(idx, 39) - 0.5) * 32;
      }

      points.push({
        x: cx + lx,
        y: cy + ly,
        z: (cz + lz + TUNNEL_SPAN) % TUNNEL_SPAN,
        size: 1.3 + seeded(idx, 40) * 2.1,
        alpha: 0.32 + seeded(idx, 41) * 0.58,
        colorKind: (c % 3) as 0 | 1 | 2,
        clusterIndex: c,
      });
    }
  }

  return points;
};

/** 生成背景环形尘埃粒子 */
const buildMotePoints = (tuning: DioramaTuning): Point3D[] => {
  if (!tuning.showParticles) return [];
  const circumference = Math.max(4, tuning.backgroundParticleCircumference);
  const radial = Math.max(1, tuning.backgroundParticleRadial);
  const ringCount = 6;
  const points: Point3D[] = [];

  for (let r = 0; r < ringCount; r += 1) {
    const z = (r / ringCount) * TUNNEL_SPAN;
    for (let layer = 0; layer < radial; layer += 1) {
      const baseRadius = 220 + layer * 95;
      for (let c = 0; c < circumference; c += 1) {
        const idx = r * 1000 + layer * 100 + c;
        const angle = (c / circumference) * Math.PI * 2 + layer * 0.35 + r * 0.18;
        const radius = baseRadius + (seeded(idx, 51) - 0.5) * 44;
        points.push({
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius * 0.8,
          z: (z + seeded(idx, 52) * 110) % TUNNEL_SPAN,
          size: 0.9 + seeded(idx, 53) * 1.4,
          alpha: 0.18 + seeded(idx, 54) * 0.35,
          colorKind: ((r + layer) % 3) as 0 | 1 | 2,
          clusterIndex: r % CLUSTER_COUNT,
        });
      }
    }
  }

  return points;
};

export const DioramaCanvasStage: React.FC<DioramaCanvasStageProps> = ({
  currentTime,
  audioPower,
  audioBands,
  theme,
  tuning,
  paused = false,
  staticMode = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<RippleRing[]>([]);
  const lastBeatPulseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const formationPoints = buildFormationPoints(tuning);
    const motePoints = buildMotePoints(tuning);
    const allPoints = [...motePoints, ...formationPoints];

    let width = Math.max(canvas.clientWidth, 320);
    let height = Math.max(canvas.clientHeight, 240);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(canvas.clientWidth, 320);
      height = Math.max(canvas.clientHeight, 240);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();

    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);

    const intensityScale =
      theme.animationIntensity === "calm"
        ? 0.55
        : theme.animationIntensity === "chaotic"
          ? 1.45
          : 1;

    const drawFrame = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const t = currentTime.get();
      const power = audioPower.get();
      const bass = audioBands.bass.get();
      const beatImpact = beatImpactValue.get();
      const downbeatImpact = downbeatImpactValue.get();

      if (!staticMode && beatImpact > 0.55 && t - lastBeatPulseRef.current > 0.22) {
        lastBeatPulseRef.current = t;
        ripplesRef.current.push({
          bornAt: t,
          z: 260,
          major: downbeatImpact > 0.45,
        });
        if (ripplesRef.current.length > MAX_RIPPLES) {
          ripplesRef.current.shift();
        }
      }

      const travel = t * 92 * tuning.cameraSpeed * intensityScale;
      const swayX =
        Math.sin(t * 0.42 * tuning.cameraSpeed) * 42 * tuning.motionAmount * intensityScale;
      const swayY =
        Math.cos(t * 0.31 * tuning.cameraSpeed) * 26 * tuning.motionAmount * intensityScale;
      const reactiveBoost =
        1 + (power * 0.45 + bass * 0.35 + beatImpact * 0.25) * tuning.audioReactivity;
      const cx = width * 0.5;
      const cy = height * 0.5;

      const palette = [
        theme.primaryColor || "#ffffff",
        theme.accentColor || "#a5b4fc",
        theme.secondaryColor || "#f472b6",
      ];

      // 绘制星团柔光光晕
      if (tuning.particleGlowEnabled && tuning.geometryVisibility.enabled) {
        const auraStrength = 0.085 * tuning.particleGlowIntensity * reactiveBoost;
        for (let c = 0; c < CLUSTER_COUNT; c += 1) {
          const side = c % 2 === 0 ? -1 : 1;
          const ax = side * (160 + seeded(c, 21) * 210) - swayX;
          const ay = (seeded(c, 22) - 0.5) * 240 - swayY;
          const rawZ = (c / CLUSTER_COUNT) * TUNNEL_SPAN;
          const z = ((((rawZ - travel) % TUNNEL_SPAN) + TUNNEL_SPAN) % TUNNEL_SPAN) + 90;
          const scale = FOCAL_LENGTH / (FOCAL_LENGTH + z);
          const sx = cx + ax * scale;
          const sy = cy + ay * scale;
          const radius = 140 * tuning.particleScale * scale * (1 + beatImpact * 0.14);
          const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
          grad.addColorStop(
            0,
            toRgba(palette[c % 3], Math.min(0.24, auraStrength), "rgba(255,255,255,0.12)"),
          );
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 绘制 3D 粒子与背景尘埃
      for (let i = 0; i < allPoints.length; i += 1) {
        const pt = allPoints[i];
        const z = ((((pt.z - travel) % TUNNEL_SPAN) + TUNNEL_SPAN) % TUNNEL_SPAN) + 40;
        const perspective = FOCAL_LENGTH / (FOCAL_LENGTH + z);
        const sx = cx + (pt.x - swayX) * perspective * (0.94 + 0.06 * reactiveBoost);
        const sy = cy + (pt.y - swayY) * perspective * (0.94 + 0.06 * reactiveBoost);
        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

        const depthFade = Math.min(1, (TUNNEL_SPAN - z) / 260) * Math.min(1, z / 110);
        const alpha = Math.min(0.92, pt.alpha * depthFade * (0.8 + 0.25 * reactiveBoost));
        if (alpha <= 0.01) continue;

        const radius = Math.max(
          0.7,
          pt.size * perspective * (1.25 + power * 0.35 * tuning.audioReactivity),
        );
        ctx.fillStyle = toRgba(palette[pt.colorKind], alpha, "rgba(255,255,255,0.45)");
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 绘制节拍镜面涟漪
      const activeRipples: RippleRing[] = [];
      for (let i = 0; i < ripplesRef.current.length; i += 1) {
        const ripple = ripplesRef.current[i];
        const age = t - ripple.bornAt;
        if (age < 0 || age > 1.35) continue;
        activeRipples.push(ripple);
        const progress = age / 1.35;
        const fade = (1 - progress) * (ripple.major ? 0.42 : 0.24);
        const rx = (90 + progress * (ripple.major ? 460 : 320)) * (width / 1280 + 0.45);
        const ry = rx * 0.42;
        ctx.strokeStyle = toRgba(
          ripple.major ? theme.accentColor : theme.primaryColor,
          fade,
          "rgba(255,255,255,0.25)",
        );
        ctx.lineWidth = ripple.major ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.ellipse(
          cx - swayX * 0.35,
          cy + height * 0.14 - swayY * 0.25,
          rx,
          ry,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ripplesRef.current = activeRipples;
    };

    drawFrame();
    if (staticMode || paused) {
      return () => observer?.disconnect();
    }

    let rafId = 0;
    const loop = () => {
      drawFrame();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [audioBands, audioPower, currentTime, paused, staticMode, theme, tuning]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
};
