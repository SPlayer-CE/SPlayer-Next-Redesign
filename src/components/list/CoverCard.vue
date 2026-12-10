<script setup lang="ts">
import type { CoverItem } from "@/types/artist";
import artistFallback from "@/assets/images/artist.jpg";
import { captureCover } from "@/services/coverTransition";

export interface CoverCardProps {
  /** 卡片数据 */
  item: CoverItem;
  /** 类型：default / artist */
  type?: "default" | "artist";
  /** 封面圆角 class */
  rounded?: string;
  /** 封面占位图 */
  fallback?: string;
  /** 可选加入一起听入口，由父级提供来源语义。 */
  addActionLabel?: string;
}

const props = withDefaults(defineProps<CoverCardProps>(), {
  type: "default",
  rounded: "rounded-xl",
});

const emit = defineEmits<{ click: []; addToTogether: [] }>();
/** 稳定的封面标识：页面重新挂载后仍能匹配，不能用组件实例 ID */
const coverKey = computed(() => `${props.type}:${props.item.id}`);

/** 记录封面后分发点击，由实际目标路由决定是否启用共享过渡 */
const handleClick = (): void => {
  captureCover(props.item, coverKey.value);
  emit("click");
};

const coverRounded = computed(() => (props.type === "artist" ? "rounded-full" : props.rounded));
const actualFallback = computed(() => (props.type === "artist" ? artistFallback : props.fallback));
</script>

<template>
  <div
    class="cursor-pointer group rounded-2xl p-1 -m-1 border border-solid border-transparent transition-[background-color,border-color,box-shadow,transform] duration-260 ease-[var(--lg-spring)]"
    :class="
      type !== 'artist'
        ? 'hover:bg-surface-panel/60 hover:backdrop-blur-md hover:border-white/25 dark:hover:border-white/10 hover:shadow-[0_10px_28px_-8px_rgb(0_0_0/0.14),inset_0_1px_0_rgb(255_255_255/0.35)]'
        : ''
    "
    @click="handleClick"
  >
    <!-- 封面 -->
    <div class="relative overflow-hidden group-hover:will-change-transform" :class="coverRounded">
      <SButton
        v-if="addActionLabel"
        size="small"
        variant="secondary"
        circle
        class="absolute right-2 top-2 z-10 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
        :aria-label="addActionLabel"
        :title="addActionLabel"
        @click.stop="$emit('addToTogether')"
      >
        <template #icon><IconLucideListPlus /></template>
      </SButton>
      <SImg
        :data-cover-key="coverKey"
        :src="item.cover"
        :fallback="actualFallback"
        :alt="item.title"
        class="cover-card-image w-full aspect-square transition-[transform,filter] duration-300 ease-out group-hover:scale-108 group-hover:brightness-80"
        :class="coverRounded"
      />
      <!-- 播放按钮 -->
      <div
        data-cover-action
        class="lg-spring-press absolute size-10 flex items-center justify-center rounded-full opacity-0 backdrop-blur-xl backdrop-saturate-180 border border-solid border-white/50 shadow-[0_8px_20px_rgb(0_0_0/0.25),inset_0_1px_1px_rgb(255_255_255/0.7)] transition-[opacity,transform] duration-300 ease-[var(--lg-spring)] group-hover:opacity-100"
        :class="
          type === 'artist'
            ? 'inset-0 m-auto bg-black/35'
            : 'right-2.5 bottom-2.5 bg-white/35 translate-y-2 group-hover:translate-y-0 hover:scale-108'
        "
      >
        <IconLucidePlay v-if="type !== 'artist'" class="size-4.5 text-white" />
        <IconLucideUser v-else class="size-8 text-white" />
      </div>
    </div>
    <!-- 信息 -->
    <div
      class="flex flex-col gap-0.5 px-2.5 py-2.5"
      :class="type === 'artist' ? 'items-center' : ''"
    >
      <div
        class="text-sm text-on-surface line-clamp-2 leading-snug text-pretty"
        :class="type === 'artist' ? 'text-center w-full' : ''"
      >
        {{ item.title }}
      </div>
      <div
        v-if="item.subtitle"
        class="text-xs text-on-surface-variant/50 truncate"
        :class="type === 'artist' ? 'text-center w-full' : ''"
      >
        {{ item.subtitle }}
      </div>
    </div>
  </div>
</template>

<style scoped>
[data-cover-shared] {
  transform: none !important;
  filter: none !important;
  transition: none;
}

[data-cover-shared] + [data-cover-action] {
  opacity: 0 !important;
  transition: none;
}
</style>
