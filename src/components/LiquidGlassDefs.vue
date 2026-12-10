<script setup lang="ts">
/**
 * 通过 Canvas 生成物理凸透镜法线置换图（中心平坦无畸变，边缘产生平滑光学弯曲）
 * 相比随机噪点 feTurbulence，能呈现出 Liquid Glass 特有的边缘透镜折射质感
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

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // 归一化到 [-1, 1]
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      // 使用圆角矩形距离近似，让边缘产生向内弯曲的透镜折射
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      const edge = Math.max(ax, ay);
      // 中心 58% 区域保持平坦清澈，边缘 42% 平滑弯曲
      const t = Math.max(0, (edge - 0.58) / 0.42);
      const strength = t * t * (3 - 2 * t);

      const dx = nx * strength;
      const dy = ny * strength;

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
          scale="10"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </defs>
  </svg>
</template>
