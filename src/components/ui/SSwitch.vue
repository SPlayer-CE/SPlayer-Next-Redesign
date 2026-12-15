<script setup lang="ts">
export interface SSwitchProps {
  modelValue?: boolean;
  disabled?: boolean;
  /** 是否为圆形（默认圆形，false 为圆角矩形） */
  round?: boolean;
}

const props = withDefaults(defineProps<SSwitchProps>(), {
  modelValue: false,
  disabled: false,
  round: true,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

/** 轨道尺寸 54×26，拇指 26×20，左右各留 3px，实际可滑动行程 22px */
const PAD_PX = 3;
const TRAVEL_PX = 22;
const FLICK_SPEED = 0.11;
const FLICK_WINDOW_MS = 80;

const pressing = ref(false);
const travelling = ref(false);
const dragProgress = ref<number | null>(null);
const startX = ref(0);
const startProgress = ref(0);
const moved = ref(false);
const suppressNextClick = ref(false);
const trail = ref<Array<{ x: number; t: number }>>([]);
let travelTimer: ReturnType<typeof setTimeout> | null = null;

/** 触发切换瞬间的液滴透镜膨胀态 */
const triggerTravel = (): void => {
  travelling.value = true;
  if (travelTimer) clearTimeout(travelTimer);
  travelTimer = setTimeout(() => {
    travelling.value = false;
  }, 260);
};

watch(
  () => props.modelValue,
  () => {
    triggerTravel();
  },
);

onBeforeUnmount(() => {
  if (travelTimer) clearTimeout(travelTimer);
});

const currentProgress = computed(() =>
  dragProgress.value !== null ? dragProgress.value : props.modelValue ? 1 : 0,
);
const isTrackActive = computed(() => currentProgress.value >= 0.5);
const isLensActive = computed(() => (pressing.value || travelling.value) && !props.disabled);

const thumbStyle = computed(() => {
  const tx = PAD_PX + currentProgress.value * TRAVEL_PX;
  const scale = isLensActive.value ? " scale(1.28, 1.24)" : "";
  return {
    transform: `translate3d(${tx.toFixed(2)}px, 0, 0)${scale}`,
    transition: dragProgress.value !== null ? "none" : undefined,
  };
});

const onPointerDown = (e: PointerEvent): void => {
  if (props.disabled || e.button !== 0) return;
  pressing.value = true;
  moved.value = false;
  suppressNextClick.value = false;
  startX.value = e.clientX;
  startProgress.value = props.modelValue ? 1 : 0;
  dragProgress.value = startProgress.value;
  trail.value = [{ x: e.clientX, t: performance.now() }];
  (e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId);
};

const onPointerMove = (e: PointerEvent): void => {
  if (!pressing.value || props.disabled) return;
  const dx = e.clientX - startX.value;
  if (Math.abs(dx) > 3) {
    moved.value = true;
  }
  const next = Math.max(0, Math.min(1, startProgress.value + dx / TRAVEL_PX));
  dragProgress.value = next;

  const now = performance.now();
  trail.value.push({ x: e.clientX, t: now });
  trail.value = trail.value.filter((pt) => now - pt.t <= FLICK_WINDOW_MS);
};

const finishDrag = (e: PointerEvent): void => {
  if (!pressing.value) return;
  pressing.value = false;
  (e.currentTarget as HTMLElement | null)?.releasePointerCapture?.(e.pointerId);

  if (moved.value && dragProgress.value !== null) {
    suppressNextClick.value = true;
    let nextValue = dragProgress.value >= 0.5;
    if (trail.value.length >= 2) {
      const first = trail.value[0];
      const last = trail.value[trail.value.length - 1];
      const dt = Math.max(1, last.t - first.t);
      const speed = (last.x - first.x) / dt;
      if (Math.abs(speed) >= FLICK_SPEED) {
        nextValue = speed > 0;
      }
    }
    dragProgress.value = null;
    if (nextValue !== props.modelValue) {
      emit("update:modelValue", nextValue);
    } else {
      triggerTravel();
    }
  } else {
    dragProgress.value = null;
  }
  trail.value = [];
};

const handleValueUpdate = (val: boolean): void => {
  if (suppressNextClick.value) {
    suppressNextClick.value = false;
    return;
  }
  emit("update:modelValue", val);
};
</script>

<template>
  <SwitchRoot
    :model-value="modelValue"
    :disabled="disabled"
    class="lg-switch group relative inline-flex items-center w-[54px] h-[26px] shrink-0 p-0 cursor-pointer outline-none select-none touch-none transition-[background-color,box-shadow] duration-250 disabled:opacity-40 disabled:cursor-not-allowed"
    :class="[
      isTrackActive
        ? 'bg-primary shadow-[inset_0_1px_2px_rgb(0_0_0/0.16),0_2px_10px_rgb(var(--s-primary)/0.34)]'
        : 'bg-on-surface/16 shadow-[inset_0_1px_2px_rgb(0_0_0/0.14)] hover:bg-on-surface/22',
      round ? 'rounded-full' : 'rounded-lg',
    ]"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="finishDrag"
    @pointercancel="finishDrag"
    @update:model-value="handleValueUpdate"
  >
    <SwitchThumb
      class="lg-switch-thumb block h-[20px] w-[26px] pointer-events-none transition-[transform,width,height,background-color,box-shadow] duration-320 ease-[var(--lg-spring)]"
      :class="[
        round ? 'rounded-full' : 'rounded-md',
        isLensActive ? 'lg-switch-thumb--lens' : 'lg-switch-thumb--rest',
      ]"
      :style="thumbStyle"
    />
  </SwitchRoot>
</template>

<style scoped>
.lg-switch-thumb--rest {
  background: #ffffff;
  box-shadow:
    0 2px 6px rgb(0 0 0 / 0.22),
    0 0 0 0.5px rgb(0 0 0 / 0.06),
    inset 0 1px 0.5px rgb(255 255 255 / 0.95);
}

/* 按下、滑动或切换时膨胀为清澈液态玻璃水滴透镜 */
.lg-switch-thumb--lens {
  background: radial-gradient(
    ellipse at 35% 28%,
    rgb(255 255 255 / 0.54) 0%,
    rgb(255 255 255 / 0.14) 68%,
    rgb(255 255 255 / 0.28) 100%
  );
  backdrop-filter: url(#lg-lens-refract) blur(1px) saturate(210%) brightness(1.08);
  -webkit-backdrop-filter: url(#lg-lens-refract) blur(1px) saturate(210%) brightness(1.08);
  box-shadow:
    0 6px 16px rgb(0 0 0 / 0.24),
    inset 0 0 0 0.8px rgb(255 255 255 / 0.65),
    inset 0 1.5px 2px rgb(255 255 255 / 0.75),
    inset 0 -1.5px 3px rgb(0 0 0 / 0.16);
}

@supports not (backdrop-filter: url(#lg-lens-refract)) {
  .lg-switch-thumb--lens {
    backdrop-filter: blur(1.5px) saturate(210%) brightness(1.08);
    -webkit-backdrop-filter: blur(1.5px) saturate(210%) brightness(1.08);
  }
}

html[data-reduced-motion] .lg-switch-thumb {
  transition: transform 120ms ease;
}
</style>
