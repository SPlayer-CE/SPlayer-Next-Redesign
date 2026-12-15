<script setup lang="ts">
import { useTogetherPresence } from "@/composables/useTogetherPresence";
import { useMediaStore } from "@/stores/media";
import { useSettingsStore } from "@/stores/settings";
import { useStatusStore } from "@/stores/status";

const status = useStatusStore();
const media = useMediaStore();
const settings = useSettingsStore();
const { active: togetherActive } = useTogetherPresence();

const showTogether = computed(
  () => togetherActive.value && settings.player.togetherAvatarsInFullPlayer,
);
const hasLyric = computed(() => media.parsedLyric.length > 0 || media.lyricLoading);
const lyricVisible = computed(() => hasLyric.value && !status.fullQueueOpen);
</script>

<template>
  <!-- 影厅上下遮幅黑边 -->
  <div class="pointer-events-none absolute inset-x-0 top-0 h-14 bg-black/55 backdrop-blur-sm z-0" />
  <div
    class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-black/65 backdrop-blur-sm z-0"
  />

  <PlayerTopBar />

  <!-- 影厅中央宽银幕视口 -->
  <div class="absolute top-14 inset-x-0 bottom-20 flex items-center justify-center px-6 py-4">
    <div
      class="relative flex h-full w-full max-w-[1280px] overflow-hidden rounded-2xl border border-white/10 bg-black/30 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-md"
    >
      <!-- 银幕左侧海报与信息 -->
      <div
        class="flex w-[38%] shrink-0 flex-col items-center justify-center gap-4 p-6 border-r border-white/8"
      >
        <TogetherAudience
          v-if="showTogether"
          compact
          :visible="showTogether && status.isPlayerExpanded"
        />
        <PlayerCover
          class="aspect-square rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.45)] transition-[width] duration-300"
          :class="showTogether ? 'w-[min(28vh,20vw)]' : 'w-[min(36vh,24vw)]'"
        />
        <PlayerData simple class="w-full" />
      </div>

      <!-- 银幕右侧主歌词区 / 队列 -->
      <div class="relative flex-1 min-w-0 flex flex-col">
        <div
          class="group absolute inset-0 px-8 flex flex-col transition-opacity duration-400"
          :class="status.fullQueueOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'"
        >
          <PlayerLyric :visible="lyricVisible" />
          <LyricActions />
        </div>
        <div
          class="absolute inset-0 p-6 flex items-center"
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
  </div>

  <PlayerBottomBar />
</template>
