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
  <PlayerTopBar />

  <!-- 云阶卡景：错落双卡层次 -->
  <div class="absolute top-16 inset-x-0 bottom-22 px-6 sm:px-10 flex items-center gap-6">
    <!-- 左侧云阶信息卡 -->
    <div class="flex w-[42%] h-full items-center justify-center">
      <div
        class="glass-cover flex flex-col gap-4 rounded-3xl border border-cover/15 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.28)] transition-[width] duration-300"
        :class="showTogether ? 'w-[min(42vh,34vw)]' : 'w-[min(46vh,36vw)]'"
      >
        <div v-if="showTogether" class="flex justify-center">
          <TogetherAudience compact :visible="showTogether && status.isPlayerExpanded" />
        </div>
        <PlayerCover
          class="mx-auto aspect-square rounded-2xl shadow-[0_14px_32px_rgba(0,0,0,0.3)] -mt-8 transition-[width] duration-300"
          :class="showTogether ? 'w-[min(30vh,26vw)]' : 'w-full'"
        />
        <PlayerData simple align="left" />
      </div>
    </div>

    <!-- 右侧云阶歌词卡 / 队列 -->
    <div class="relative flex-1 h-[86%] self-end mb-2">
      <div
        class="group absolute inset-0 rounded-3xl border border-cover/12 bg-cover/[0.06] px-8 flex flex-col backdrop-blur-md transition-opacity duration-400"
        :class="status.fullQueueOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'"
      >
        <PlayerLyric :visible="lyricVisible" />
        <LyricActions />
      </div>
      <div
        class="absolute inset-0 flex items-center"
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
