<script setup lang="ts">
import type { FoliaLyricStyle } from "@/types/settings";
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
import { foliaTuningPanelOpen } from "@/folia/tuningDrawerState";
import { useFullPlayer } from "../../context";

const FOLIA_STYLES: { value: FoliaLyricStyle; labelKey: string }[] = [
  { value: "sonnet", labelKey: "settings.foliaStyle.sonnet" },
  { value: "tempera", labelKey: "settings.foliaStyle.tempera" },
  { value: "lumiere", labelKey: "settings.foliaStyle.lumiere" },
  { value: "classic", labelKey: "settings.foliaStyle.classic" },
  { value: "cadenza", labelKey: "settings.foliaStyle.cadenza" },
  { value: "partita", labelKey: "settings.foliaStyle.partita" },
  { value: "fume", labelKey: "settings.foliaStyle.fume" },
  { value: "tilt", labelKey: "settings.foliaStyle.tilt" },
  { value: "claddagh", labelKey: "settings.foliaStyle.claddagh" },
  { value: "monet", labelKey: "settings.foliaStyle.monet" },
  { value: "pendolo", labelKey: "settings.foliaStyle.pendolo" },
  { value: "cappella", labelKey: "settings.foliaStyle.cappella" },
  { value: "diorama", labelKey: "settings.foliaStyle.diorama" },
  { value: "nebbia", labelKey: "settings.foliaStyle.nebbia" },
  { value: "hanabi", labelKey: "settings.foliaStyle.hanabi" },
  { value: "still", labelKey: "settings.foliaStyle.still" },
];

const { t } = useI18n();
const status = useStatusStore();
const media = useMediaStore();
const settings = useSettingsStore();
const fav = useFavorite();
const { timeDisplay, toggleTimeFormat } = useTimeFormat();
const { snapToNearestLyric } = useProgressLyric();
const { immersive, onBarEnter, onBarLeave } = useFullPlayer();
const { active: togetherActive } = useTogetherPresence();

const stylePopoverOpen = ref(false);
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

const currentStyle = computed(() => settings.lyric.foliaStyle);

const selectFoliaStyle = (style: FoliaLyricStyle): void => {
  settings.lyric.foliaStyle = style;
  stylePopoverOpen.value = false;
};

const onSeekDragEnd = (value: number): void => {
  player.seek(snapToNearestLyric(value));
};
</script>

<template>
  <!-- 全屏覆盖的 Folia 原版可视化主舞台（z-1，不遮挡 z-10 的顶栏与 z-20 的底部控制坞） -->
  <div class="absolute inset-0 z-1 flex flex-col">
    <!-- 一起听头像条：悬浮在顶部，不占用布局高度也不压缩全屏歌词舞台 -->
    <div
      v-if="showTogether"
      class="absolute top-15 inset-x-0 flex justify-center pointer-events-none z-20"
    >
      <div class="pointer-events-auto">
        <TogetherAudience compact auto-hide :visible="showTogether && status.isPlayerExpanded" />
      </div>
    </div>

    <!-- 原版 Folia 可视化舞台全屏铺满 -->
    <div class="relative flex-1 min-h-0">
      <div
        class="group absolute inset-0 flex flex-col transition-opacity duration-500"
        :class="status.fullQueueOpen ? 'opacity-15 pointer-events-none' : 'opacity-100'"
      >
        <PlayerLyric :visible="lyricVisible" />
        <LyricActions />
      </div>

      <!-- 右侧边缘弹出的队列抽屉 -->
      <div
        class="absolute inset-y-16 right-0 w-full sm:w-[44%] max-w-xl pr-5 py-4 flex items-center"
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

  <!-- 顶部导航（置于舞台之上，确保所有按钮可点击） -->
  <PlayerTopBar>
    <template #left>
      <div class="flex items-center gap-3 min-w-0 max-w-[52vw]">
        <div
          v-if="hasTrack"
          class="flex items-center gap-2.5 min-w-0 cursor-pointer"
          @click="setPlayerExpanded(false)"
        >
          <PlayerCover class="size-9 shrink-0 rounded-lg shadow-sm" />
          <div class="min-w-0">
            <div class="truncate text-xs font-semibold text-cover">{{ displayTrack?.title }}</div>
            <div v-if="artistText" class="truncate text-[11px] text-cover/60">{{ artistText }}</div>
          </div>
        </div>
        <SPopover
          v-model:open="stylePopoverOpen"
          trigger="click"
          side="bottom"
          align="start"
          :side-offset="8"
          cover
        >
          <template #trigger>
            <SButton
              type="cover"
              variant="ghost"
              round
              size="small"
              class="glass-cover px-2.5 gap-1.5"
            >
              <template #icon><IconLucideSparkles class="size-3.5" /></template>
              <span class="text-xs">{{ t(`settings.foliaStyle.${currentStyle}`) }}</span>
            </SButton>
          </template>
          <div class="flex flex-col gap-1.5 min-w-72">
            <div class="px-2 py-1 text-xs font-semibold text-cover/70">
              {{ t("settings.foliaStyle.label") }}
            </div>
            <div class="grid grid-cols-4 gap-1.5">
              <button
                v-for="item in FOLIA_STYLES"
                :key="item.value"
                type="button"
                class="rounded-lg border border-solid px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer"
                :class="
                  currentStyle === item.value
                    ? 'border-cover/60 bg-cover/18 text-cover font-semibold'
                    : 'border-cover/12 bg-cover/5 text-cover/75 hover:bg-cover/12'
                "
                @click="selectFoliaStyle(item.value)"
              >
                {{ t(item.labelKey) }}
              </button>
            </div>
          </div>
        </SPopover>
        <SButton
          type="cover"
          variant="ghost"
          round
          size="small"
          class="glass-cover px-2.5 gap-1.5"
          :class="foliaTuningPanelOpen ? 'ring-1 ring-cover/50 bg-cover/20' : ''"
          @click="foliaTuningPanelOpen = !foliaTuningPanelOpen"
        >
          <template #icon><IconLucideSlidersHorizontal class="size-3.5" /></template>
          <span class="text-xs">微调</span>
        </SButton>
      </div>
    </template>
  </PlayerTopBar>

  <!-- 底部中央控制坞（仅鼠标移动时显示） -->
  <div
    data-player-layout="bottom-bar"
    class="absolute bottom-5 inset-x-0 z-20 flex justify-center px-4 transition-opacity duration-400"
    :class="immersive && !stylePopoverOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'"
    @mouseenter="onBarEnter"
    @mouseleave="onBarLeave"
  >
    <div
      class="glass-cover flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-cover/15 px-4 py-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.3)]"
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
            :size="34"
            :class="
              !status.fmMode && !status.heartMode && status.shuffleMode === 'off'
                ? 'opacity-65'
                : 'opacity-100'
            "
            :title="
              status.fmMode
                ? t('player.dislike')
                : status.heartMode
                  ? t('player.heartMode')
                  : t(
                      status.shuffleMode === 'on'
                        ? 'player.shuffleMode.on'
                        : 'player.shuffleMode.off',
                    )
            "
            @click="
              status.fmMode
                ? player.dislikeFmTrack()
                : status.heartMode
                  ? player.exitHeartMode()
                  : player.toggleShuffleMode()
            "
          >
            <template #icon>
              <IconLucideHeartOff v-if="status.fmMode" class="size-4" />
              <IconSpHeartMode v-else-if="status.heartMode" class="size-4" />
              <IconLucideShuffle v-else-if="status.shuffleMode === 'on'" class="size-4" />
              <IconSpPlayOrder v-else class="size-4" />
            </template>
          </SButton>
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
          <SButton
            type="cover"
            variant="ghost"
            circle
            :size="34"
            :disabled="status.fmMode"
            :class="status.fmMode || status.repeatMode === 'list' ? 'opacity-65' : 'opacity-100'"
            :title="
              status.fmMode
                ? t('player.fmMode')
                : status.repeatMode === 'one'
                  ? t('player.repeatMode.one')
                  : t('player.repeatMode.list')
            "
            @click="player.cycleRepeatMode()"
          >
            <template #icon>
              <IconLucideInfinity v-if="status.fmMode" class="size-4" />
              <IconLucideRepeat1 v-else-if="status.repeatMode === 'one'" class="size-4" />
              <IconLucideRepeat v-else class="size-4" />
            </template>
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

<style scoped>
.folia-bg-aura {
  position: absolute;
  inset: -15%;
  pointer-events: none;
}

.folia-bg-aura--cadenza {
  background: radial-gradient(circle at 50% 45%, rgb(var(--s-cover) / 0.22), transparent 58%);
  animation: folia-breathe 7s ease-in-out infinite;
}

.folia-bg-aura--monet {
  background:
    radial-gradient(circle at 25% 30%, rgb(var(--s-primary) / 0.24), transparent 45%),
    radial-gradient(circle at 75% 68%, rgb(var(--s-cover) / 0.2), transparent 48%);
  animation: folia-drift 12s ease-in-out infinite alternate;
}

.folia-bg-aura--partita {
  background: linear-gradient(
    125deg,
    rgb(var(--s-cover) / 0.08) 0%,
    transparent 45%,
    rgb(var(--s-primary) / 0.12) 100%
  );
}

.folia-bg-aura--tempera {
  background:
    radial-gradient(circle at 20% 80%, rgb(var(--s-primary) / 0.28), transparent 45%),
    radial-gradient(circle at 80% 20%, rgb(var(--s-cover) / 0.24), transparent 45%);
  animation: folia-drift 9s ease-in-out infinite alternate;
}

.folia-bg-aura--lumiere {
  background: conic-gradient(
    from 155deg at 50% -10%,
    transparent 0deg,
    rgb(var(--s-cover) / 0.22) 22deg,
    transparent 48deg
  );
  animation: folia-breathe 6s ease-in-out infinite;
}

.folia-bg-aura--fume {
  background: radial-gradient(ellipse at 50% 60%, rgb(var(--s-cover) / 0.16), transparent 65%);
  filter: blur(24px);
  animation: folia-drift 14s ease-in-out infinite alternate;
}

.folia-bg-claddagh {
  position: absolute;
  inset: 0;
  background: repeating-radial-gradient(
    circle at 50% 50%,
    rgb(var(--s-cover) / 0.07) 0 2px,
    transparent 2px 64px
  );
}

.folia-bg-pendolo {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 50% 50%,
    transparent 0 38%,
    rgb(var(--s-cover) / 0.08) 38.5%,
    transparent 39.5%
  );
}

.folia-bg-nebbia {
  position: absolute;
  inset: 0;
  backdrop-filter: blur(18px);
  background: radial-gradient(circle at 30% 25%, rgb(255 255 255 / 0.08), transparent 50%);
}

.folia-bg-hanabi {
  position: absolute;
  inset: 0;
}

.folia-spark {
  position: absolute;
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: rgb(var(--s-cover) / 0.75);
  box-shadow: 0 0 18px 4px rgb(var(--s-primary) / 0.55);
  left: calc((var(--i) * 8.1%) + 2%);
  top: calc(((var(--i) * 17) % 72) + 12%);
  animation: folia-sparkle calc(2.4s + (var(--i) * 0.25s)) ease-in-out infinite;
}

@keyframes folia-breathe {
  0%,
  100% {
    transform: scale(0.95);
    opacity: 0.7;
  }
  50% {
    transform: scale(1.06);
    opacity: 1;
  }
}

@keyframes folia-drift {
  0% {
    transform: translate(-3%, -2%) scale(1);
  }
  100% {
    transform: translate(3%, 2%) scale(1.06);
  }
}

@keyframes folia-sparkle {
  0%,
  100% {
    transform: scale(0.5);
    opacity: 0.2;
  }
  50% {
    transform: scale(1.3);
    opacity: 0.95;
  }
}
</style>
