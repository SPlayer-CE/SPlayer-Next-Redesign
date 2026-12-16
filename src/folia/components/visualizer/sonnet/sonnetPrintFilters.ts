import type { Filter } from "pixi.js";
import { PIXI_FILTER_VERTEX as vertex, PIXI_FILTER_WGSL_COMMON } from "../pixiFilterVertex";

// src/components/visualizer/sonnet/sonnetPrintFilters.ts
// Fixed-parameter print-style scene filters (RGB shift, halftone screen, ordered dither,
// vignette). Single full-screen pass each, no runtime uniforms — the post-process toggle
// in sonnet tuning enables or disables the whole group as-is.
type PixiModule = typeof import("pixi.js");

// Subtle constant chromatic aberration: ~1.25px split along a fixed 25-degree axis.
const rgbShiftFragment = `
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform vec4 uInputClamp;
uniform float uAmount;

vec4 sampleInside(vec2 uv) {
    if (uv.x < uInputClamp.x || uv.y < uInputClamp.y
        || uv.x > uInputClamp.z || uv.y > uInputClamp.w) {
        return vec4(0.0);
    }
    return texture(uTexture, uv);
}

void main(void) {
    vec2 offset = vec2(0.9063, 0.4226) * uAmount * 3.0 * uInputSize.zw;
    vec4 redSample = sampleInside(vTextureCoord + offset);
    vec4 center = sampleInside(vTextureCoord);
    vec4 blueSample = sampleInside(vTextureCoord - offset);
    float alpha = max(center.a, max(redSample.a, blueSample.a));
    float coreWeight = 0.84 - clamp(uAmount, 0.0, 1.0) * 0.18;
    vec3 core = center.rgb * coreWeight;
    vec3 separated = vec3(redSample.r, center.g, blueSample.b);
    // Preserve a neutral core for thin strokes so transparent red/blue offset samples cannot
    // collapse a white MG line into an unintended green-only result.
    finalColor = vec4(max(core, separated), alpha);
}
`;

// Single-sample halftone screen: dots are screened per RGB channel at classic CMYK
// angles, so dark areas stay dark and no paper color is introduced.
const halftoneFragment = `
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uInputPixel;
uniform float uAmount;

float dotScreen(vec2 fragCoord, float angle, float value, float cellSize, float edge) {
    float c = cos(angle);
    float s = sin(angle);
    vec2 rotated = mat2(c, s, -s, c) * fragCoord;
    float dist = length(fract(rotated / cellSize) - 0.5) * cellSize;
    float radius = sqrt(clamp(value, 0.0, 1.0)) * cellSize * 0.62;
    return 1.0 - smoothstep(radius - edge, radius + edge, dist);
}

void main(void) {
    vec4 color = texture(uTexture, vTextureCoord);
    if (color.a > 0.0) {
        color.rgb /= color.a;
    }
    // gl_FragCoord counts the pixels of the pass, which runs at the canvas resolution (a share
    // of it while a transition or outro blur is on): the screen is laid out in CSS pixels (cells
    // stay 5 wide whatever the resolution) and only the dot edge is kept at 1.2 pass pixels.
    float density = max(uInputPixel.x / uInputSize.x, 0.0001);
    vec2 cssCoord = gl_FragCoord.xy / density;
    float edge = 1.2 / density;
    float cellSize = 5.0;
    vec3 screened = vec3(
        dotScreen(cssCoord, radians(15.0), color.r, cellSize, edge),
        dotScreen(cssCoord, radians(75.0), color.g, cellSize, edge),
        dotScreen(cssCoord, radians(0.0), color.b, cellSize, edge)
    );
    color.rgb = mix(color.rgb, screened, uAmount);
    color.rgb *= color.a;
    finalColor = color;
}
`;

// Fixed vignette: darkens toward the screen edges. Computed in screen space (the input
// texture can extend past the viewport while the camera pans), and blended toward opaque
// black so it also reads over the scene's transparent background.
const vignetteFragment = `
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform float uAmount;

void main(void) {
    vec4 color = texture(uTexture, vTextureCoord);
    // The filtered container uses a viewport-sized filterArea, so this recovers stable
    // 0..1 viewport coordinates instead of coordinates derived from lyric bounds.
    vec2 screenUv = vTextureCoord * uInputSize.xy / uOutputFrame.zw;
    vec2 centered = screenUv - 0.5;
    centered.x *= uOutputFrame.z / uOutputFrame.w;
    float vignette = clamp(smoothstep(0.52, 1.08, length(centered)) * uAmount * 0.6, 0.0, 1.0);
    finalColor = mix(color, vec4(0.0, 0.0, 0.0, 1.0), vignette);
}
`;

const rgbShiftWgsl = `${PIXI_FILTER_WGSL_COMMON}
struct PrintUniforms {
  uAmount: f32,
};
@group(1) @binding(0) var<uniform> printUniforms: PrintUniforms;

fn sampleInside(uv: vec2<f32>) -> vec4<f32> {
  let clamped = clamp(uv, gfu.uInputClamp.xy, gfu.uInputClamp.zw);
  let sampled = textureSample(uTexture, uSampler, clamped);
  let inside = uv.x >= gfu.uInputClamp.x && uv.y >= gfu.uInputClamp.y
    && uv.x <= gfu.uInputClamp.z && uv.y <= gfu.uInputClamp.w;
  return select(vec4<f32>(0.0), sampled, inside);
}

@fragment
fn mainFragment(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let offset = vec2<f32>(0.9063, 0.4226) * printUniforms.uAmount * 3.0 * gfu.uInputSize.zw;
  let redSample = sampleInside(uv + offset);
  let center = sampleInside(uv);
  let blueSample = sampleInside(uv - offset);
  let alpha = max(center.a, max(redSample.a, blueSample.a));
  let coreWeight = 0.84 - clamp(printUniforms.uAmount, 0.0, 1.0) * 0.18;
  let core = center.rgb * coreWeight;
  let separated = vec3<f32>(redSample.r, center.g, blueSample.b);
  return vec4<f32>(max(core, separated), alpha);
}
`;

const halftoneWgsl = `${PIXI_FILTER_WGSL_COMMON}
struct PrintUniforms {
  uAmount: f32,
};
@group(1) @binding(0) var<uniform> printUniforms: PrintUniforms;

fn dotScreen(fragCoord: vec2<f32>, angle: f32, value: f32, cellSize: f32, edge: f32) -> f32 {
  let c = cos(angle);
  let s = sin(angle);
  let rotated = mat2x2<f32>(vec2<f32>(c, s), vec2<f32>(-s, c)) * fragCoord;
  let dist = length(fract(rotated / cellSize) - 0.5) * cellSize;
  let radius = sqrt(clamp(value, 0.0, 1.0)) * cellSize * 0.62;
  return 1.0 - smoothstep(radius - edge, radius + edge, dist);
}

@fragment
fn mainFragment(@location(0) uv: vec2<f32>, @builtin(position) fragCoord: vec4<f32>) -> @location(0) vec4<f32> {
  var color = textureSample(uTexture, uSampler, uv);
  if (color.a > 0.0) {
    color = vec4<f32>(color.rgb / color.a, color.a);
  }
  let density = max(gfu.uInputPixel.x / gfu.uInputSize.x, 0.0001);
  let cssCoord = fragCoord.xy / density;
  let edge = 1.2 / density;
  let cellSize = 5.0;
  let screened = vec3<f32>(
    dotScreen(cssCoord, radians(15.0), color.r, cellSize, edge),
    dotScreen(cssCoord, radians(75.0), color.g, cellSize, edge),
    dotScreen(cssCoord, radians(0.0), color.b, cellSize, edge)
  );
  let mixed = mix(color.rgb, screened, printUniforms.uAmount);
  return vec4<f32>(mixed * color.a, color.a);
}
`;

const vignetteWgsl = `${PIXI_FILTER_WGSL_COMMON}
struct PrintUniforms {
  uAmount: f32,
};
@group(1) @binding(0) var<uniform> printUniforms: PrintUniforms;

@fragment
fn mainFragment(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let color = textureSample(uTexture, uSampler, uv);
  let screenUv = uv * gfu.uInputSize.xy / gfu.uOutputFrame.zw;
  var centered = screenUv - 0.5;
  centered.x *= gfu.uOutputFrame.z / gfu.uOutputFrame.w;
  let vignette = clamp(smoothstep(0.52, 1.08, length(centered)) * printUniforms.uAmount * 0.6, 0.0, 1.0);
  return mix(color, vec4<f32>(0.0, 0.0, 0.0, 1.0), vignette);
}
`;

const createPass = (
  pixi: PixiModule,
  name: string,
  fragment: string,
  wgslSource: string,
  amount: number,
): Filter =>
  new pixi.Filter({
    glProgram: pixi.GlProgram.from({ vertex, fragment, name }),
    gpuProgram: pixi.GpuProgram.from({
      vertex: { source: wgslSource, entryPoint: "mainVertex" },
      fragment: { source: wgslSource, entryPoint: "mainFragment" },
      name,
    }),
    resources: {
      printUniforms: new pixi.UniformGroup({
        uAmount: { value: amount, type: "f32" },
      }),
    },
    compatibleRenderers: pixi.RendererType.BOTH,
    // The app canvas is MSAA (antialias: true), but filter passes render into an
    // offscreen texture that is not multisampled by default — thin strokes would
    // lose their AA and turn jagged. Keep MSAA on for these scene-wide passes.
    antialias: "on",
  });

export interface SonnetPrintEffectAmounts {
  rgbShift: number;
  halftone: number;
  vignette: number;
}

export const createSonnetPrintFilters = (
  pixi: PixiModule,
  amounts: SonnetPrintEffectAmounts,
): Filter[] => {
  const filters: Filter[] = [];
  if (amounts.rgbShift > 0)
    filters.push(
      createPass(pixi, "sonnet-print-rgb-shift", rgbShiftFragment, rgbShiftWgsl, amounts.rgbShift),
    );
  if (amounts.halftone > 0)
    filters.push(
      createPass(pixi, "sonnet-print-halftone", halftoneFragment, halftoneWgsl, amounts.halftone),
    );
  if (amounts.vignette > 0)
    filters.push(
      createPass(pixi, "sonnet-print-vignette", vignetteFragment, vignetteWgsl, amounts.vignette),
    );
  return filters;
};
