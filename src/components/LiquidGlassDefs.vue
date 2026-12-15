<script setup lang="ts">
/**
 * 通过 Canvas 生成圆弧倒角（Bezel）物理凸透镜法线置换图
 * 中心保持平坦零畸变，确保前景文字锐利；边缘呈水滴圆弧斜率平滑弯曲，呈现 Liquid Glass 光学折射
 */
const lensMapUrl = ref("");

onMounted(() => {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;
  // 边缘倒角占比：中心 68% 完全平坦清澈，外圈 32% 按圆弧曲面折射
  const flatCore = 0.68;
  const bezelSpan = 1 - flatCore;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      // 平滑超椭圆距离近似圆角矩形边界
      const edge = Math.pow(Math.pow(ax, 4) + Math.pow(ay, 4), 0.25);

      let strength = 0;
      if (edge > flatCore) {
        const t = Math.min(1, (edge - flatCore) / bezelSpan);
        // 凸面水滴倒角斜率：边缘平滑起坡并在最外侧达到饱满折射
        const smoothT = t * t * (3 - 2 * t);
        strength = Math.sqrt(1 - Math.pow(1 - smoothT, 2));
      }

      const norm = Math.hypot(nx, ny) || 1;
      const dx = (nx / norm) * strength;
      const dy = (ny / norm) * strength;

      const idx = (y * size + x) * 4;
      // 128 为零偏移基准
      data[idx] = Math.round(128 + dx * 127);
      data[idx + 1] = Math.round(128 + dy * 127);
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  lensMapUrl.value = canvas.toDataURL("image/png");
  canvas.width = 0;
  canvas.height = 0;
});
</script>

<template>
  <!-- 全局 Liquid Glass 物理光学透镜折射滤镜定义 -->
  <svg
    aria-hidden="true"
    focusable="false"
    style="position: fixed; width: 0; height: 0; pointer-events: none; overflow: hidden"
  >
    <defs>
      <filter
        id="lg-lens-refract"
        x="0%"
        y="0%"
        width="100%"
        height="100%"
        color-interpolation-filters="sRGB"
      >
        <feImage
          v-if="lensMapUrl"
          :href="lensMapUrl"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          result="lensMap"
        />
        <feDisplacementMap
          v-if="lensMapUrl"
          in="SourceGraphic"
          in2="lensMap"
          scale="18"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
      <filter
        id="lg-lens-refract-subtle"
        x="0%"
        y="0%"
        width="100%"
        height="100%"
        color-interpolation-filters="sRGB"
      >
        <feImage
          v-if="lensMapUrl"
          :href="lensMapUrl"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          result="lensMapSubtle"
        />
        <feDisplacementMap
          v-if="lensMapUrl"
          in="SourceGraphic"
          in2="lensMapSubtle"
          scale="10"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </defs>
  </svg>
</template>
