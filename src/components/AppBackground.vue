<script setup lang="ts">
import { useThemeStore } from "@/stores/theme";

const theme = useThemeStore();

const visible = computed(() => theme.effectiveStyle === "image" && !!theme.imageBackground.src);

const imageStyle = computed<Record<string, string>>(() => ({
  objectFit: "cover",
  filter: theme.imageBackground.blur > 0 ? `blur(${theme.imageBackground.blur}px)` : "none",
  transform: `scale(${theme.imageBackground.scale})`,
}));
</script>

<template>
  <!-- 图片背景模式 -->
  <div v-if="visible" class="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
    <img
      :src="theme.imageBackground.src"
      class="w-full h-full select-none"
      :style="imageStyle"
      draggable="false"
      alt=""
    />
    <div
      class="absolute inset-0 bg-black transition-opacity"
      :style="{ opacity: theme.imageBackground.dim }"
    />
  </div>
  <!-- 默认模式：静态环境光晕衬底，使浮层与弹窗呈现真实 Liquid Glass 折射层次 -->
  <div
    v-else
    aria-hidden="true"
    class="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    style="
      background:
        radial-gradient(62% 52% at 14% 12%, rgb(var(--s-primary) / 0.14), transparent 72%),
        radial-gradient(50% 48% at 88% 82%, rgb(var(--s-primary) / 0.11), transparent 72%),
        radial-gradient(45% 40% at 62% 18%, rgb(var(--s-secondary) / 0.08), transparent 70%);
    "
  />
</template>
