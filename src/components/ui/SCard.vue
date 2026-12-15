<script setup lang="ts">
import { vLiquidGlow } from "@/directives/liquidGlow";

export interface SCardProps {
  /** 卡片标题 */
  title?: string;
  /** 背景变体 */
  variant?: "default" | "primary" | "settings";
  /** 是否显示边框 */
  bordered?: boolean;
  /** 内边距尺寸 */
  size?: "small" | "medium" | "large";
  /** 圆角尺寸 */
  radius?: "md" | "lg" | "xl";
  /** 鼠标悬浮高亮 */
  hoverable?: boolean;
  /** 是否选中态 */
  selected?: boolean;
  /** 无内边距 */
  flush?: boolean;
}

withDefaults(defineProps<SCardProps>(), {
  variant: "default",
  bordered: true,
  size: "medium",
  radius: "lg",
  selected: false,
});

/** 变体到背景 / 边框样式的映射 */
const variantClass: Record<NonNullable<SCardProps["variant"]>, { bg: string; border: string }> = {
  default: {
    bg: "bg-surface-panel/42 backdrop-blur-lg backdrop-saturate-150 shadow-[inset_0_0.5px_0_0_rgb(255_255_255/0.08),0_6px_20px_-6px_rgb(0_0_0/0.12)]",
    border: "border-transparent",
  },
  primary: {
    bg: "bg-primary/8 backdrop-blur-lg backdrop-saturate-150 shadow-[0_6px_20px_-6px_rgb(var(--s-primary)/0.14)]",
    border: "border-primary/18",
  },
  settings: {
    bg: "bg-on-surface/[0.04] dark:bg-white/[0.045] backdrop-blur-lg backdrop-saturate-150 shadow-[inset_0_0.5px_0_0_rgb(255_255_255/0.06)]",
    border: "border-transparent",
  },
};

const sizePadding: Record<NonNullable<SCardProps["size"]>, string> = {
  small: "px-3 py-2",
  medium: "px-4 py-3",
  large: "px-5 py-4",
};

const radiusClass: Record<NonNullable<SCardProps["radius"]>, string> = {
  md: "rounded-xl",
  lg: "rounded-2xl",
  xl: "rounded-3xl",
};

const slots = useSlots();

const structured = computed(() => !!slots.header || !!slots["header-extra"] || !!slots.footer);
</script>

<template>
  <div
    v-liquid-glow="hoverable"
    class="transition-[background-color,border-color,box-shadow,transform] duration-240 ease-[var(--lg-spring)]"
    :class="[
      variantClass[variant].bg,
      radiusClass[radius],
      bordered && [
        'border border-solid',
        selected
          ? 'border-primary shadow-[0_0_0_1px_rgb(var(--s-primary)/0.35)]'
          : variantClass[variant].border,
      ],
      hoverable &&
        'lg-glow-surface cursor-pointer hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0',
      !structured && !title && !flush && sizePadding[size],
    ]"
  >
    <!-- 结构化：头部 -->
    <template v-if="structured || title">
      <div
        class="flex items-center justify-between gap-2"
        :class="[sizePadding[size], $slots.default && 'pb-2']"
      >
        <div class="min-w-0 flex-1 text-base font-medium">
          <slot name="header">{{ title }}</slot>
        </div>
        <div v-if="$slots['header-extra']" class="shrink-0">
          <slot name="header-extra" />
        </div>
      </div>
      <!-- 主体 -->
      <div v-if="$slots.default" :class="[sizePadding[size], 'pt-0', $slots.footer && 'pb-2']">
        <slot />
      </div>
      <!-- 底部 -->
      <div v-if="$slots.footer" :class="[sizePadding[size], 'pt-0']">
        <slot name="footer" />
      </div>
    </template>

    <!-- 简单模式 -->
    <slot v-else />
  </div>
</template>
