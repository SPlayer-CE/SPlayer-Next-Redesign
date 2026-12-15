<script setup lang="ts">
import { useFavorite } from "@/composables/useFavorite";
import { useProgressLyric } from "@/composables/useProgressLyric";
import { useTogetherPresence } from "@/composables/useTogetherPresence";
import * as player from "@/core/player";
import { useMediaStore } from "@/stores/media";
import { useSettingsStore } from "@/stores/settings";
import { useStatusStore } from "@/stores/status";
import { useFullPlayer } from "../../context";

const { t } = useI18n();
const status = useStatusStore();
const media = useMediaStore();
const settings = useSettingsStore();
const fav = useFavorite();
const { snapToNearestLyric } = useProgressLyric();
const { immersive, onBarEnter, onBarLeave } = useFullPlayer();
const { active: togetherActive } = useTogetherPresence();

const showTogether = computed(
  () => togetherActive.value && settings.player.togetherAvatarsInFullPlayer,
);
const displayTrack = computed(() => media.track ?? status.currentTrack);
const hasTrack = computed(() => !!displayTrack.value);
const hasLyric = computed(() => media.parsedLyric.length > 0 || media.lyricLoading);
const lyricVisible = computed(() => hasLyric.value && !status.fullQueueOpen);

const onSeekDragEnd = (value: number): void => {
  player.seek(snapToNearestLyric(value));
};
</script>

<template>
  <PlayerTopBar />

  <div class="absolute top-14 inset-x-0 bottom-16">
    <!-- 左侧黑胶唱盘与控制 -->
    <div
      class="absolute inset-y-0 left-0 w-[45%] flex items-center justify-center"
      @mouseenter="onBarEnter"
      @mouseleave="onBarLeave"
    >
      <div
        class="flex flex-col items-center transition-[width,gap] duration-400"
        :class="showTogether ? 'w-[min(44vh,34vw)] gap-[2vh]' : 'w-[min(48vh,36vw)] gap-[2.6vh]'"
      >
        <div v-if="showTogether" class="flex justify-center">
          <TogetherAudience compact :visible="showTogether && status.isPlayerExpanded" />
        </div>

        <!-- 拟真黑胶唱片盘面与唱针 -->
        <div
          class="relative flex items-center justify-center aspect-square"
          :class="showTogether ? 'w-[min(32vh,26vw)]' : 'w-[min(38vh,30vw)]'"
        >
          <!-- 唱针 -->
          <div
            class="pointer-events-none absolute -top-2 right-[12%] z-20 h-[44%] w-2.5 origin-top rounded-full bg-gradient-to-b from-white/85 to-white/45 shadow-md transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            :class="status.isPlaying ? 'rotate-[22deg]' : 'rotate-0'"
          >
            <span
              class="absolute -top-1.5 -left-1.5 size-5.5 rounded-full border-2 border-white/70 bg-neutral-800"
            />
            <span class="absolute bottom-0 -left-0.5 h-3 w-3.5 rounded-sm bg-white/90" />
          </div>

          <!-- 旋转唱片 -->
          <div
            class="vinyl-disc relative flex size-full items-center justify-center rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
            :class="status.isPlaying ? 'vinyl-disc--spinning' : 'vinyl-disc--paused'"
          >
            <div
              class="size-[62%] overflow-hidden rounded-full border-2 border-black/50 shadow-inner"
            >
              <PlayerCover class="size-full rounded-full" />
            </div>
            <span
              class="pointer-events-none absolute size-3.5 rounded-full border border-white/35 bg-neutral-900"
            />
          </div>
        </div>

        <!-- 歌曲信息与收藏 -->
        <div class="flex w-full min-w-0 items-center gap-2">
          <PlayerData align="left" simple class="min-w-0 flex-1" />
          <SButton
            v-if="displayTrack?.source !== 'plugin'"
            type="cover"
            variant="secondary"
            :size="32"
            circle
            :disabled="!hasTrack || !fav.isSupported(displayTrack)"
            @click="fav.toggle(displayTrack)"
          >
            <PlayerFavoriteIcon
              :key="`${displayTrack?.source}:${displayTrack?.id}`"
              :active="fav.isLiked(displayTrack)"
              heart
            />
          </SButton>
          <ApplePlayerMenu :track="displayTrack" />
        </div>

        <AppleTransport :has-track="hasTrack" @seek="onSeekDragEnd" />
      </div>
    </div>

    <!-- 右侧歌词 -->
    <div
      class="group absolute inset-y-0 right-0 w-[55%] pr-20 flex flex-col transition-opacity duration-500"
      :class="lyricVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'"
    >
      <PlayerLyric :visible="lyricVisible" />
      <LyricActions />
    </div>

    <!-- 播放队列 -->
    <div
      class="absolute inset-y-0 right-0 w-[55%] pl-4 py-6 flex items-center"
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

  <!-- 底部角落快捷开关 -->
  <div
    class="absolute bottom-4 left-5 z-10 flex items-center transition-opacity duration-400"
    :class="immersive ? 'opacity-0 pointer-events-none' : 'opacity-100'"
    @mouseenter="onBarEnter"
    @mouseleave="onBarLeave"
  >
    <PlayerOutputMenu cover />
  </div>
  <div
    data-player-layout="bottom-bar"
    class="absolute bottom-4 right-5 z-10 flex items-center gap-3 transition-opacity duration-400"
    :class="immersive ? 'opacity-0 pointer-events-none' : 'opacity-100'"
    @mouseenter="onBarEnter"
    @mouseleave="onBarLeave"
  >
    <SButton
      v-if="!status.fmMode"
      type="cover"
      :variant="status.fullQueueOpen ? 'secondary' : 'ghost'"
      circle
      :size="36"
      :aria-label="t('player.appleMenu.queue')"
      :aria-pressed="status.fullQueueOpen"
      @click="status.fullQueueOpen = !status.fullQueueOpen"
    >
      <template #icon><IconLucideListMusic /></template>
    </SButton>
  </div>
</template>

<style scoped>
.vinyl-disc {
  background:
    radial-gradient(circle, transparent 0 31%, rgb(255 255 255 / 0.08) 31.5%, transparent 32%),
    repeating-radial-gradient(circle, #141416 0 2px, #1f1f24 2px 5px, #121214 5px 7px);
  border: 2px solid rgb(255 255 255 / 0.14);
}

.vinyl-disc--spinning {
  animation: vinyl-spin 18s linear infinite;
}

.vinyl-disc--paused {
  animation: vinyl-spin 18s linear infinite;
  animation-play-state: paused;
}

@keyframes vinyl-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
