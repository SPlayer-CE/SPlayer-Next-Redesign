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
  <!-- 雾笺玻璃凝露层 -->
  <div
    class="nebbia-mist pointer-events-none absolute inset-0 z-0 backdrop-blur-[18px] bg-black/15"
  />

  <PlayerTopBar />

  <div class="absolute top-14 inset-x-0 bottom-20 flex items-center px-8">
    <!-- 左侧雾笺竖卡 -->
    <div class="flex w-[40%] h-full items-center justify-center">
      <div
        class="glass-cover flex flex-col gap-4 rounded-[28px] border border-white/18 bg-white/[0.06] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.32)] backdrop-blur-2xl"
        :class="showTogether ? 'w-[min(40vh,32vw)]' : 'w-[min(44vh,34vw)]'"
      >
        <div v-if="showTogether" class="flex justify-center">
          <TogetherAudience compact :visible="showTogether && status.isPlayerExpanded" />
        </div>
        <PlayerCover
          class="mx-auto aspect-square rounded-2xl shadow-[0_12px_28px_rgba(0,0,0,0.3)] transition-[width] duration-300"
          :class="showTogether ? 'w-[min(28vh,24vw)]' : 'w-full'"
        />
        <PlayerData simple align="left" />
      </div>
    </div>

    <!-- 右侧高对比雾窗歌词 / 队列 -->
    <div class="relative flex-1 h-full">
      <div
        class="group absolute inset-0 px-8 flex flex-col transition-opacity duration-400"
        :class="status.fullQueueOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'"
      >
        <PlayerLyric :visible="lyricVisible" />
        <LyricActions />
      </div>
      <div
        class="absolute inset-0 py-6 pl-4 flex items-center"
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

<style scoped>
.nebbia-mist {
  background-image:
    radial-gradient(circle at 18% 24%, rgb(255 255 255 / 0.08) 0, transparent 36%),
    radial-gradient(circle at 82% 72%, rgb(255 255 255 / 0.06) 0, transparent 40%);
}
</style>
