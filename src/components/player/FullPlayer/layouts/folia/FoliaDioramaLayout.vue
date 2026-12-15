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

  <!-- 镜台透视：3D 景深展示台 -->
  <div class="absolute top-14 inset-x-0 bottom-20 flex items-center px-8">
    <div class="diorama-stage flex w-[45%] h-full flex-col items-center justify-center gap-5">
      <div v-if="showTogether" class="flex justify-center">
        <TogetherAudience compact :visible="showTogether && status.isPlayerExpanded" />
      </div>

      <div
        class="diorama-card transition-[width] duration-300"
        :class="showTogether ? 'w-[min(36vh,28vw)]' : 'w-[min(44vh,34vw)]'"
      >
        <PlayerCover
          class="w-full aspect-square rounded-2xl shadow-[0_28px_60px_rgba(0,0,0,0.45)]"
        />
      </div>

      <div class="w-full max-w-[min(44vh,34vw)]">
        <PlayerData simple align="center" />
      </div>
    </div>

    <div class="relative flex-1 h-full">
      <div
        class="group absolute inset-0 pr-16 flex flex-col transition-opacity duration-400"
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
.diorama-stage {
  perspective: 1100px;
}

.diorama-card {
  transform: rotateY(12deg) rotateX(4deg);
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
}

.diorama-card:hover {
  transform: rotateY(0deg) rotateX(0deg) scale(1.03);
}
</style>
