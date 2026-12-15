<script setup lang="ts">
import { useTimeFormat } from "@/composables/useTimeFormat";
import { useTogetherPresence } from "@/composables/useTogetherPresence";
import { useMediaStore } from "@/stores/media";
import { useSettingsStore } from "@/stores/settings";
import { useStatusStore } from "@/stores/status";

const status = useStatusStore();
const media = useMediaStore();
const settings = useSettingsStore();
const { timeDisplay } = useTimeFormat();
const { active: togetherActive } = useTogetherPresence();

const showTogether = computed(
  () => togetherActive.value && settings.player.togetherAvatarsInFullPlayer,
);
const hasLyric = computed(() => media.parsedLyric.length > 0 || media.lyricLoading);
const lyricVisible = computed(() => hasLyric.value && !status.fullQueueOpen);

/** 圆环进度（0~1） */
const progressRatio = computed(() => {
  if (!status.duration) return 0;
  return Math.min(1, Math.max(0, status.position / status.duration));
});
const ringCircumference = 2 * Math.PI * 140;
const ringOffset = computed(() => ringCircumference * (1 - progressRatio.value));
</script>

<template>
  <PlayerTopBar />

  <div class="absolute top-14 inset-x-0 bottom-20 flex items-center">
    <!-- 左侧时计光阴环形表盘 -->
    <div class="flex w-[44%] h-full flex-col items-center justify-center gap-4 px-6">
      <div v-if="showTogether" class="flex justify-center">
        <TogetherAudience compact :visible="showTogether && status.isPlayerExpanded" />
      </div>

      <div
        class="relative flex items-center justify-center aspect-square"
        :class="showTogether ? 'w-[min(34vh,28vw)]' : 'w-[min(42vh,32vw)]'"
      >
        <!-- 外环刻度与实时进度圈 -->
        <svg
          viewBox="0 0 300 300"
          class="pointer-events-none absolute inset-0 size-full -rotate-90"
        >
          <circle
            cx="150"
            cy="150"
            r="140"
            fill="none"
            stroke="rgb(var(--s-cover) / 0.14)"
            stroke-width="3"
            stroke-dasharray="4 6"
          />
          <circle
            cx="150"
            cy="150"
            r="140"
            fill="none"
            stroke="rgb(var(--s-cover) / 0.85)"
            stroke-width="3.5"
            stroke-linecap="round"
            :stroke-dasharray="ringCircumference"
            :stroke-dashoffset="ringOffset"
            class="transition-[stroke-dashoffset] duration-150 ease-linear"
          />
        </svg>

        <div class="size-[78%] overflow-hidden rounded-full shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
          <PlayerCover class="size-full rounded-full" />
        </div>
      </div>

      <div class="flex flex-col items-center gap-1 text-center max-w-[34vw]">
        <PlayerData simple align="center" />
        <span class="text-xs font-medium tabular-nums text-cover/55">
          {{ timeDisplay[0] }} / {{ timeDisplay[1] }}
        </span>
      </div>
    </div>

    <!-- 右侧歌词 / 队列 -->
    <div class="relative flex-1 h-full pr-14 flex flex-col">
      <div
        class="group absolute inset-0 pr-14 flex flex-col transition-opacity duration-400"
        :class="status.fullQueueOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'"
      >
        <PlayerLyric :visible="lyricVisible" />
        <LyricActions />
      </div>
      <div
        class="absolute inset-0 py-6 pr-6 flex items-center"
        :class="status.fullQueueOpen ? '' : 'pointer-events-none'"
      >
        <Transition
          enter-active-class="transition-opacity duration-400"
          enter-from-class="opacity-0"
          leave-active-class="transition-opacity duration-300"
          leave-to-class="opacity-0"
        >
          <div v-if="status.fullQueueOpen" class="w-full h-full">
            <QueuePanel @close="status.fullQueueOpen = false" />
          </div>
        </Transition>
      </div>
    </div>
  </div>

  <PlayerBottomBar />
</template>
