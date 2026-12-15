<script setup lang="ts">
import type { Component, VNode, ComponentPublicInstance } from "vue";

export interface SMenuItem {
  /** 菜单项类型 */
  type?: "item" | "divider" | "group";
  key: string;
  label?: string;
  icon?: Component;
  /** 封面 URL */
  cover?: string;
  /** 是否以封面形式展示 */
  showCover?: boolean;
  disabled?: boolean;
  /** group 类型的自定义渲染内容 */
  render?: () => VNode;
  /** item 类型的行尾自定义内容 */
  trailing?: () => VNode;
}

interface SpringState {
  x: number;
  v: number;
}

/** 欠阻尼/临界阻尼弹簧步进（数学上保证位置与速度连续，绝不闪跳） */
const stepSpring = (
  s: SpringState,
  target: number,
  omega: number,
  zeta: number,
  dt: number,
): boolean => {
  const d = s.x - target;
  if (zeta >= 0.9995) {
    const b = s.v + omega * d;
    const e = Math.exp(-omega * dt);
    s.x = target + (d + b * dt) * e;
    s.v = (s.v - omega * b * dt) * e;
  } else {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const b = (s.v + zeta * omega * d) / wd;
    const e = Math.exp(-zeta * omega * dt);
    const cos = Math.cos(wd * dt);
    const sin = Math.sin(wd * dt);
    const x = (d * cos + b * sin) * e;
    s.x = target + x;
    s.v = e * wd * (b * cos - d * sin) - zeta * omega * x;
  }
  const settled =
    Math.abs(s.x - target) < 0.15 && Math.abs(s.v) < 0.5;
  if (settled) {
    s.x = target;
    s.v = 0;
  }
  return !settled;
};

const props = withDefaults(
  defineProps<{
    items: SMenuItem[];
    modelValue?: string;
    /** 尺寸：small（紧凑）| medium（默认）| large（宽松） */
    size?: "small" | "medium" | "large";
    /** 折叠模式 */
    collapsed?: boolean;
    /** 挂载时把选中项滚动到可视区中间 */
    centerActiveOnMount?: boolean;
  }>(),
  { size: "medium", collapsed: false, centerActiveOnMount: false },
);

const emit = defineEmits<{
  "update:modelValue": [key: string];
  select: [key: string];
}>();

const HOLD_MS = 100;

const navRef = ref<HTMLElement | null>(null);
const trackRef = ref<HTMLElement | null>(null);
/** 各菜单项行元素，按 key 收集，用于定位液态玻璃滑块指示器 */
const itemEls = new Map<string, HTMLElement>();
const setItemEl = (key: string, el: Element | ComponentPublicInstance | null): void => {
  if (el instanceof HTMLElement) {
    itemEls.set(key, el);
  } else {
    const existing = itemEls.get(key);
    if (existing && !existing.isConnected) itemEls.delete(key);
  }
};

/** 视觉状态（仅控制透明度与文字高亮，位置/尺寸完全由弹簧直接驱动 DOM） */
const indicatorVisible = ref(false);
const isSwelling = ref(false);
const isDragging = ref(false);
const previewKey = ref("");

/** 乐观选中键：仅在下次外部 modelValue 变化时同步 */
const optimisticKey = ref<string | null>(null);
const activeDisplayKey = computed(() => optimisticKey.value ?? props.modelValue);

/** 物理弹簧状态 */
const topSpring: SpringState = { x: 0, v: 0 };
const heightSpring: SpringState = { x: 0, v: 0 };
let targetTop = 0;
let targetHeight = 0;
let springInitialized = false;
let rafId = 0;
let lastFrameTime = 0;
let swellTimer: ReturnType<typeof setTimeout> | null = null;

const applyTrackTransform = (): void => {
  const el = trackRef.value;
  if (!el) return;
  el.style.transform = `translate3d(0, ${topSpring.x.toFixed(2)}px, 0)`;
  el.style.height = `${Math.max(0, heightSpring.x).toFixed(2)}px`;
};

const tickSpring = (now: number): void => {
  rafId = 0;
  if (isDragging.value) return;
  const dt = Math.min(0.032, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  const movingTop = stepSpring(topSpring, targetTop, 17, 0.78, dt);
  const movingHeight = stepSpring(heightSpring, targetHeight, 20, 0.88, dt);
  applyTrackTransform();

  if (movingTop || movingHeight) {
    rafId = requestAnimationFrame(tickSpring);
  }
};

const ensureSpringLoop = (): void => {
  if (rafId || isDragging.value) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(tickSpring);
};

const triggerSwell = (): void => {
  if (document.documentElement.hasAttribute("data-reduced-motion")) return;
  isSwelling.value = true;
  if (swellTimer) clearTimeout(swellTimer);
  swellTimer = setTimeout(() => {
    isSwelling.value = false;
  }, 360);
};

/** 重新测量选中项对应的目标位置，并驱动弹簧连续滑过去 */
const syncTarget = (animate = true): void => {
  if (isDragging.value) return;
  const key = activeDisplayKey.value;
  const el = key ? itemEls.get(key) : undefined;
  if (!el || !el.isConnected) return;

  const nextTop = el.offsetTop;
  const nextHeight = el.offsetHeight;
  if (nextHeight <= 0) return;

  const changed =
    springInitialized &&
    (Math.abs(targetTop - nextTop) > 1 || Math.abs(targetHeight - nextHeight) > 1);

  targetTop = nextTop;
  targetHeight = nextHeight;
  indicatorVisible.value = true;

  if (!springInitialized || !animate || document.documentElement.hasAttribute("data-reduced-motion")) {
    springInitialized = true;
    topSpring.x = nextTop;
    topSpring.v = 0;
    heightSpring.x = nextHeight;
    heightSpring.v = 0;
    applyTrackTransform();
    return;
  }

  if (changed) {
    triggerSwell();
  }
  ensureSpringLoop();
};

const dragState = {
  pointerId: -1,
  moved: false,
  suppressNextClick: false,
  downY: 0,
  startTop: 0,
  minTop: 0,
  maxTop: 0,
  holdTimer: null as ReturnType<typeof setTimeout> | null,
};

/** 按中心纵坐标寻找距离最近的可选菜单项 */
const findNearestItem = (centerY: number): { item: SMenuItem; el: HTMLElement } | null => {
  let best: { item: SMenuItem; el: HTMLElement; dist: number } | null = null;
  for (const item of props.items) {
    if ((item.type && item.type !== "item") || item.disabled) continue;
    const el = itemEls.get(item.key);
    if (!el || !el.isConnected) continue;
    const itemCenter = el.offsetTop + el.offsetHeight / 2;
    const dist = Math.abs(centerY - itemCenter);
    if (!best || dist < best.dist) {
      best = { item, el, dist };
    }
  }
  return best ? { item: best.item, el: best.el } : null;
};

/** 计算可滑动垂直区间 */
const computeBounds = (): { minTop: number; maxTop: number } => {
  let minTop = Infinity;
  let maxBottom = -Infinity;
  for (const item of props.items) {
    if ((item.type && item.type !== "item") || item.disabled) continue;
    const el = itemEls.get(item.key);
    if (!el || !el.isConnected) continue;
    if (el.offsetTop < minTop) minTop = el.offsetTop;
    if (el.offsetTop + el.offsetHeight > maxBottom) maxBottom = el.offsetTop + el.offsetHeight;
  }
  if (!Number.isFinite(minTop) || !Number.isFinite(maxBottom)) {
    return { minTop: 0, maxTop: 0 };
  }
  return { minTop, maxTop: Math.max(minTop, maxBottom - targetHeight) };
};

const appearGlassAt = (localY: number): void => {
  const nearest = findNearestItem(localY);
  if (!nearest) return;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  targetHeight = nearest.el.offsetHeight;
  heightSpring.x = targetHeight;
  heightSpring.v = 0;

  const bounds = computeBounds();
  dragState.minTop = bounds.minTop;
  dragState.maxTop = bounds.maxTop;

  const clamped = Math.max(bounds.minTop, Math.min(bounds.maxTop, localY - targetHeight / 2));
  topSpring.x = clamped;
  topSpring.v = 0;
  targetTop = clamped;
  springInitialized = true;
  indicatorVisible.value = true;
  isDragging.value = true;
  isSwelling.value = true;
  previewKey.value = nearest.item.key;
  dragState.startTop = clamped;
  applyTrackTransform();
};

const onWindowPointerMove = (e: PointerEvent): void => {
  if (e.pointerId !== dragState.pointerId) return;
  const nav = navRef.value;
  if (!nav) return;
  const dy = e.clientY - dragState.downY;
  if (!dragState.moved && Math.abs(dy) < 4) return;

  if (!dragState.moved) {
    dragState.moved = true;
    if (dragState.holdTimer) {
      clearTimeout(dragState.holdTimer);
      dragState.holdTimer = null;
    }
    const localY = e.clientY - nav.getBoundingClientRect().top;
    appearGlassAt(localY);
    dragState.downY = e.clientY;
  }

  const nextTop = Math.max(
    dragState.minTop,
    Math.min(dragState.maxTop, dragState.startTop + (e.clientY - dragState.downY)),
  );
  topSpring.x = nextTop;
  targetTop = nextTop;
  applyTrackTransform();

  const hit = findNearestItem(nextTop + heightSpring.x / 2);
  previewKey.value = hit?.item.key ?? "";
};

const cleanupListeners = (): void => {
  window.removeEventListener("pointermove", onWindowPointerMove);
  window.removeEventListener("pointerup", onWindowPointerUp);
  window.removeEventListener("pointercancel", onWindowPointerUp);
};

const onWindowPointerUp = (e: PointerEvent): void => {
  if (e.pointerId !== dragState.pointerId) return;
  dragState.pointerId = -1;
  cleanupListeners();
  if (dragState.holdTimer) {
    clearTimeout(dragState.holdTimer);
    dragState.holdTimer = null;
  }

  const wasMoved = dragState.moved;
  const targetKey = previewKey.value;
  dragState.moved = false;
  isDragging.value = false;
  isSwelling.value = false;
  previewKey.value = "";

  if (wasMoved && e.type === "pointerup") {
    dragState.suppressNextClick = true;
    const hit = targetKey
      ? props.items.find((i) => i.key === targetKey && !i.disabled)
      : findNearestItem(topSpring.x + heightSpring.x / 2)?.item;
    if (hit && hit.key !== props.modelValue) {
      optimisticKey.value = hit.key;
      emit("update:modelValue", hit.key);
      requestAnimationFrame(() => emit("select", hit.key));
    }
  }
  nextTick(() => syncTarget(true));
};

const onNavPointerDown = (e: PointerEvent): void => {
  if (
    e.button !== 0 ||
    dragState.pointerId !== -1 ||
    document.documentElement.hasAttribute("data-reduced-motion")
  ) {
    return;
  }
  const target = e.target as HTMLElement | null;
  if (target?.closest("button")) return;
  const itemEl = target?.closest<HTMLElement>("[data-menu-key]");
  if (!itemEl) return;

  const nav = navRef.value;
  if (!nav) return;

  dragState.pointerId = e.pointerId;
  dragState.moved = false;
  dragState.suppressNextClick = false;
  dragState.downY = e.clientY;

  const key = itemEl.dataset.menuKey;
  const localY = e.clientY - nav.getBoundingClientRect().top;

  if (key && key === activeDisplayKey.value) {
    if (swellTimer) clearTimeout(swellTimer);
    isSwelling.value = true;
  } else {
    if (dragState.holdTimer) clearTimeout(dragState.holdTimer);
    dragState.holdTimer = setTimeout(() => {
      dragState.holdTimer = null;
      if (dragState.pointerId !== -1 && !dragState.moved) {
        appearGlassAt(localY);
      }
    }, HOLD_MS);
  }

  window.addEventListener("pointermove", onWindowPointerMove);
  window.addEventListener("pointerup", onWindowPointerUp);
  window.addEventListener("pointercancel", onWindowPointerUp);
};

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  nextTick(() => {
    syncTarget(false);
    if (props.centerActiveOnMount && props.modelValue) {
      itemEls.get(props.modelValue)?.scrollIntoView({ block: "center" });
    }
  });
  if (typeof ResizeObserver !== "undefined" && navRef.value) {
    resizeObserver = new ResizeObserver(() => {
      // 尺寸变化时用平滑动画收敛，绝不瞬移闪跳
      syncTarget(springInitialized);
    });
    resizeObserver.observe(navRef.value);
  }
});

onBeforeUnmount(() => {
  cleanupListeners();
  if (rafId) cancelAnimationFrame(rafId);
  if (swellTimer) clearTimeout(swellTimer);
  if (dragState.holdTimer) clearTimeout(dragState.holdTimer);
  resizeObserver?.disconnect();
});

watch(
  () => props.modelValue,
  (val, oldVal) => {
    if (val !== oldVal) {
      optimisticKey.value = null;
    }
  },
);

watch(
  () => [activeDisplayKey.value, props.collapsed, props.size, props.items.length],
  () => {
    nextTick(() => syncTarget(true));
  },
);

const sizeClass = computed(() => {
  const collapsed = props.collapsed;
  switch (props.size) {
    case "small":
      return {
        item: "h-9 px-2.5 text-sm gap-2.5",
        coverItem: "h-11 px-2.5 text-sm gap-2.5",
        icon: collapsed ? "size-5" : "size-4.5",
        cover: collapsed ? "size-6" : "size-8",
      };
    case "large":
      return {
        item: "h-11 px-3.5 text-[15px] gap-3.5",
        coverItem: collapsed
          ? "h-14 px-2.5 text-[15px] gap-3.5"
          : "h-14 px-3.5 text-[15px] gap-3.5",
        icon: collapsed ? "size-6" : "size-5.5",
        cover: collapsed ? "size-7" : "size-10",
      };
    default:
      return {
        item: "h-10.5 px-3 text-sm gap-3",
        coverItem: collapsed ? "h-13 px-2.5 text-sm gap-3" : "h-13 px-3 text-sm gap-3",
        icon: collapsed ? "size-5.5" : "size-5",
        cover: collapsed ? "size-7" : "size-9",
      };
  }
});

const handleSelect = (item: SMenuItem) => {
  if (dragState.suppressNextClick) {
    dragState.suppressNextClick = false;
    return;
  }
  if (item.disabled) return;
  optimisticKey.value = item.key;
  emit("update:modelValue", item.key);
  nextTick(() => syncTarget(true));
  requestAnimationFrame(() => {
    emit("select", item.key);
  });
};
</script>

<template>
  <nav
    ref="navRef"
    class="relative isolate flex flex-col gap-1 rounded-[24px] bg-black/[0.04] dark:bg-white/[0.05] select-none touch-pan-y"
    :class="collapsed ? 'px-1 py-2' : 'p-2'"
    @pointerdown="onNavPointerDown"
  >
    <!-- 垂直液态玻璃 Tabs 滑动透镜指示器：常驻 DOM 不销毁，由阻尼弹簧直接驱动坐标 -->
    <div
      ref="trackRef"
      aria-hidden="true"
      class="lg-tab-lens-track pointer-events-none absolute top-0 z-0 transition-opacity duration-150"
      :class="[
        collapsed ? 'inset-x-1' : 'inset-x-2',
        indicatorVisible ? 'opacity-100' : 'opacity-0',
      ]"
    >
      <div
        class="lg-tab-lens-body w-full h-full rounded-full"
        :class="isSwelling ? 'lg-tab-lens-body--swell' : ''"
      />
    </div>

    <template v-for="item in items" :key="item.key">
      <!-- 分隔线 -->
      <SDivider v-if="item.type === 'divider'" class="mx-1" />
      <!-- 分类标题 -->
      <div
        v-else-if="item.type === 'group' && item.render"
        class="overflow-hidden transition-[max-height,opacity] duration-300"
        :class="collapsed ? 'max-h-0 opacity-0' : 'max-h-11 opacity-100'"
      >
        <component :is="item.render" />
      </div>
      <!-- 菜单项 -->
      <STooltip
        v-else-if="!item.type || item.type === 'item'"
        :content="item.label ?? ''"
        :disabled="!collapsed"
        :side-offset="12"
        side="right"
      >
        <div
          :ref="(el) => setItemEl(item.key, el)"
          :data-menu-key="item.key"
          class="relative z-10 flex items-center rounded-full cursor-pointer select-none overflow-hidden whitespace-nowrap transition-[color,background-color,height,padding] duration-200"
          :class="[
            item.showCover ? sizeClass.coverItem : sizeClass.item,
            (isDragging ? previewKey === item.key : activeDisplayKey === item.key)
              ? isSwelling
                ? 'text-on-surface font-semibold'
                : 'text-neutral-900 dark:text-white font-semibold'
              : 'text-on-surface/65 hover:text-on-surface',
            item.disabled ? 'opacity-40 pointer-events-none' : '',
          ]"
          @click="handleSelect(item)"
        >
          <SImg
            v-if="item.showCover"
            :src="item.cover"
            :class="[
              sizeClass.cover,
              'shrink-0 rounded-md object-cover transition-[width,height] duration-300',
            ]"
          />
          <component
            :is="item.icon"
            v-else-if="item.icon"
            :class="[sizeClass.icon, 'shrink-0 transition-[width,height] duration-300']"
          />
          <span
            class="flex-1 min-w-0 truncate transition-opacity duration-300"
            :class="collapsed ? 'opacity-0' : 'opacity-100'"
          >
            {{ item.label }}
          </span>
          <div v-if="item.trailing && !collapsed" class="shrink-0 flex items-center">
            <component :is="item.trailing" />
          </div>
        </div>
      </STooltip>
    </template>
  </nav>
</template>

<style scoped>
.lg-tab-lens-track {
  will-change: transform, height;
}

/* 休息态：清晰饱满的高对比度胶囊（对齐 GlassTabs 休息态） */
.lg-tab-lens-body {
  background: rgb(255 255 255 / 0.92);
  box-shadow:
    0 2px 10px -2px rgb(15 23 42 / 0.1),
    inset 0 0.5px 0 0 rgb(255 255 255 / 0.95);
  transition:
    transform 300ms cubic-bezier(0.22, 1.55, 0.36, 1),
    background-color 160ms ease,
    box-shadow 160ms ease;
}

html.dark .lg-tab-lens-body {
  background: rgb(255 255 255 / 0.16);
  box-shadow:
    0 4px 12px -3px rgb(0 0 0 / 0.32),
    inset 0 0.5px 0 0 rgb(255 255 255 / 0.28),
    inset 0 -0.5px 0 0 rgb(0 0 0 / 0.2);
}

/* 按住、拖动或切换飞行途中：膨胀为清澈高透液滴玻璃透镜 */
.lg-tab-lens-body--swell {
  transform: scale(1.02, 1.11);
  background: rgb(255 255 255 / 0.24);
  backdrop-filter: url(#lg-lens-refract) blur(1px) saturate(215%) brightness(1.08);
  -webkit-backdrop-filter: url(#lg-lens-refract) blur(1px) saturate(215%) brightness(1.08);
  box-shadow:
    0 8px 18px -4px rgb(15 23 42 / 0.16),
    inset 0 1px 0 0 rgb(255 255 255 / 0.9),
    inset 0 -1px 2px 0 rgb(15 23 42 / 0.08);
}

html.dark .lg-tab-lens-body--swell {
  background: rgb(255 255 255 / 0.07);
  box-shadow:
    0 8px 20px -4px rgb(0 0 0 / 0.42),
    inset 0 1px 0 0 rgb(255 255 255 / 0.32),
    inset 0 -1px 2px 0 rgb(0 0 0 / 0.3);
}

@supports not (backdrop-filter: url(#lg-lens-refract)) {
  .lg-tab-lens-body--swell {
    backdrop-filter: blur(2px) saturate(215%);
    -webkit-backdrop-filter: blur(2px) saturate(215%);
  }
}

html[data-reduced-motion] .lg-tab-lens-body {
  transition: none;
}
</style>
