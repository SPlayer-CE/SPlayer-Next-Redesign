<script setup lang="ts">
import { useFavorite } from "@/composables/useFavorite";
import { useProgressLyric } from "@/composables/useProgressLyric";
import { useTimeFormat } from "@/composables/useTimeFormat";
import { useTogetherPresence } from "@/composables/useTogetherPresence";
import * as player from "@/core/player";
import { setPlayerExpanded } from "@/services/playerTransition";
import { useMediaStore } from "@/stores/media";
import { useSettingsStore } from "@/stores/settings";
import { useStatusStore } from "@/stores/status";
import { getValidArtists } from "@shared/utils/track";
import { useFullPlayer } from "../../context";

const { t } = useI18n();
const status = useStatusStore();
const media = useMediaStore();
const settings = useSettingsStore();
const fav = useFavorite();
const { timeDisplay, toggleTimeFormat } = useTimeFormat();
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
const artistText = computed(() =>
  getValidArtists(displayTrack.value?.artists)
    .map((artist) => artist.name)
    .join(" / "),
);

const onSeekDragEnd = (value: number): void => {
  player.seek(snapToNearestLyric(value));
};
</script>

<template>
  <PlayerTopBar>
    <template #left>
      <div v-if="hasTrack" class="flex items-center gap-2.5 min-w-0 max-w-[44vw]">
        <PlayerCover
          class="size-9 shrink-0 rounded-lg shadow-sm cursor-pointer"
          @click="setPlayerExpanded(false)"
        />
        <div class="min-w-0">
          <div class="truncate text-xs font-semibold text-cover">{{ displayTrack?.title }}</div>
          <div v-if="artistText" class="truncate text-[11px] text-cover/60">{{ artistText }}</div>
        </div>
      </div>
    </template>
  </PlayerTopBar>

  <!-- 舞台沉浸全屏歌词与右侧队列抽屉 -->
  <div class="absolute top-14 inset-x-0 bottom-24 flex flex-col">
    <div v-if="showTogether" class="shrink-0 flex justify-center pt-1 pb-2 z-10">
      <TogetherAudience compact :visible="showTogether && status.isPlayerExpanded" />
    </div>
    <div class="relative flex-1 min-h-0">
      <div
        class="group absolute inset-0 px-12 sm:px-24 flex flex-col transition-opacity duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]"
        :class="status.fullQueueOpen ? 'opacity-20 pointer-events-none' : 'opacity-100'"
      >
        <PlayerLyric :visible="lyricVisible" />
        <LyricActions />
      </div>

      <div
        class="absolute inset-y-0 right-0 w-full sm:w-[46%] max-w-xl pr-4 py-4 flex items-center"
        :class="status.fullQueueOpen ? '' : 'pointer-events-none'"
      >
        <Transition
          enter-active-class="transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
          enter-from-class="opacity-0 translate-x-6"
          leave-active-class="transition-all duration-300 ease-in"
          leave-to-class="opacity-0 translate-x-6"
        >
          <div v-if="status.fullQueueOpen" class="w-full h-full">
            <QueuePanel @close="status.fullQueueOpen = false" />
          </div>
        </Transition>
      </div>
    </div>
  </div>

  <!-- 底部中央悬浮舞台控制坞 -->
  <div
    data-player-layout="bottom-bar"
    class="absolute bottom-5 inset-x-0 z-20 flex justify-center px-4 transition-opacity duration-400"
    :class="immersive ? 'opacity-0 pointer-events-none' : 'opacity-100'"
    @mouseenter="onBarEnter"
    @mouseleave="onBarLeave"
  >
    <div
      class="glass-cover flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-cover/15 px-4 py-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.28)]"
    >
      <div class="flex items-center gap-3 text-[11px] font-medium tabular-nums text-cover/65">
        <button
          type="button"
          class="cursor-pointer border-0 bg-transparent p-0 text-inherit hover:text-cover"
          @click="toggleTimeFormat"
        >
          {{ timeDisplay[0] }}
        </button>
        <SSlider
          :model-value="status.position"
          :min="0"
          :max="status.duration"
          :step="100"
          :always-show-thumb="false"
          :track-height="4"
          cover
          class="flex-1"
          :aria-label="t('player.appleMenu.progress')"
          @drag-end="onSeekDragEnd"
        />
        <button
          type="button"
          class="cursor-pointer border-0 bg-transparent p-0 text-inherit hover:text-cover"
          @click="toggleTimeFormat"
        >
          {{ timeDisplay[1] }}
        </button>
      </div>
      <div class="flex items-center justify-between gap-2 text-cover">
        <div class="flex items-center gap-1">
          <PlayerOutputMenu cover />
          <SButton
            v-if="displayTrack?.source !== 'plugin'"
            type="cover"
            variant="ghost"
            circle
            :size="32"
            :disabled="!hasTrack || !fav.isSupported(displayTrack)"
            @click="fav.toggle(displayTrack)"
          >
            <PlayerFavoriteIcon
              :key="`${displayTrack?.source}:${displayTrack?.id}`"
              :active="fav.isLiked(displayTrack)"
              heart
            />
          </SButton>
        </div>

        <div class="flex items-center gap-2">
          <SButton
            type="cover"
            variant="ghost"
            circle
            :size="36"
            :disabled="!hasTrack || status.fmMode"
            :aria-label="t('player.prev')"
            @click="player.prevTrack()"
          >
            <template #icon><IconLucideSkipBack /></template>
          </SButton>
          <SButton
            type="cover"
            variant="secondary"
            circle
            :size="38"
            :loading="status.isLoading"
            :disabled="!hasTrack && !status.isLoading"
            @click="player.togglePlay()"
          >
            <template #icon>
              <SIconSwap :active="status.isPlaying" class="size-5">
                <template #on><IconLucidePause /></template>
                <template #off><IconLucidePlay /></template>
              </SIconSwap>
            </template>
          </SButton>
          <SButton
            type="cover"
            variant="ghost"
            circle
            :size="36"
            :disabled="!hasTrack"
            :aria-label="t('player.next')"
            @click="player.nextTrack()"
          >
            <template #icon><IconLucideSkipForward /></template>
          </SButton>
        </div>

        <div class="flex items-center gap-1">
          <SButton
            v-if="!status.fmMode"
            type="cover"
            :variant="status.fullQueueOpen ? 'secondary' : 'ghost'"
            circle
            :size="32"
            :aria-label="t('player.appleMenu.queue')"
            @click="status.fullQueueOpen = !status.fullQueueOpen"
          >
            <template #icon><IconLucideListMusic /></template>
          </SButton>
          <ApplePlayerMenu :track="displayTrack" ghost-trigger />
        </div>
      </div>
    </div>
  </div>
</template>
