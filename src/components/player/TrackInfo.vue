<script setup lang="ts">
import type { Artist } from "@shared/types/player";
import { useStatusStore } from "@/stores/status";
import { useMediaStore } from "@/stores/media";
import { useSettingsStore } from "@/stores/settings";
import { navigateToArtist } from "@/utils/navigate";
import { getValidArtists } from "@shared/utils/track";
import { setPlayerExpanded } from "@/services/playerTransition";
import { useTogetherPresence } from "@/composables/useTogetherPresence";

withDefaults(
  defineProps<{
    /** 紧凑模式 */
    compact?: boolean;
  }>(),
  { compact: false },
);

const status = useStatusStore();
const media = useMediaStore();
const settings = useSettingsStore();
const { isPlayerExpanded } = storeToRefs(status);
const { active, joined, participants } = useTogetherPresence();
const showTogether = computed(() => active.value && settings.player.togetherAvatarsInBar);
/** 宽度和头像位移共享曲线，文字随同一容器移动；中途状态变化直接重定向。 */
const avatarWidth = computed(() => {
  const count = Math.min(participants.value.length, 3);
  return showTogether.value
    ? `calc(var(--together-avatar-size) * ${1 + (count - 1) * (joined.value ? 0.72 : 1)} + ${joined.value ? 0 : (count - 1) * 6}px)`
    : "var(--together-avatar-size)";
});

/** 当前歌曲中可展示的歌手 */
const artists = computed(() => getValidArtists(media.track?.artists));

/** 歌手是否可跳转：非本地需有真实 id */
const isArtistLinkable = (artist: Artist): boolean => {
  if (!artist.name) return false;
  const source = media.track?.source;
  if (source && source !== "local") return !!artist.id;
  return true;
};
</script>

<template>
  <div class="flex items-center min-w-0" :class="compact ? 'gap-2' : 'gap-3'">
    <!-- 封面 -->
    <button
      class="together-cover-button relative shrink-0 cursor-pointer group border-none bg-transparent p-0 focus-visible:outline-primary"
      :class="{ 'has-together': showTogether }"
      :style="{ '--together-avatar-size': compact ? '40px' : '56px', width: avatarWidth }"
      :aria-label="$t('social.openPlayer')"
      @click="setPlayerExpanded(true)"
    >
      <div class="bar-cover-image absolute inset-y-0 left-0 rounded-lg overflow-hidden">
        <SImg :src="media.track?.cover" class="size-full rounded-lg" data-player-cover="bar" />
        <div
          data-player-cover-overlay
          class="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-200"
        />
      </div>
      <TogetherAvatars
        class="bar-audience"
        :participants="participants"
        :joined="joined"
        :visible="showTogether && !isPlayerExpanded"
      />
      <div class="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
        <IconLucideChevronUp
          class="text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          :class="compact ? 'size-4.5' : 'size-6'"
        />
      </div>
    </button>
    <!-- 歌曲信息 -->
    <Transition name="slide-left" mode="out-in">
      <div v-if="media.track" :key="media.track.id" class="min-w-0 flex-1">
        <div class="flex items-center gap-1 min-w-0">
          <SMarquee
            fit
            class="min-w-0"
            :class="
              compact ? 'font-medium text-sm leading-tight' : 'font-bold text-base leading-snug'
            "
          >
            {{ media.track.title }}
          </SMarquee>
          <IconSpExplicit
            v-if="media.track.explicit && !settings.preset.hideExplicitTag"
            :aria-label="$t('songList.explicitTagLabel')"
            class="shrink-0 text-on-surface-variant/55"
            :class="compact ? 'size-3.5' : 'size-4'"
          />
          <slot name="title-trailing" />
        </div>
        <PlayerBarLyric :compact="compact">
          <div
            key="artist"
            class="text-on-surface-variant truncate"
            :class="compact ? 'text-xs leading-tight mt-0.5' : 'text-sm mt-1'"
          >
            <template v-if="artists.length">
              <template v-for="(artist, i) in artists" :key="`${artist.id ?? ''}-${i}`">
                <span
                  :class="
                    isArtistLinkable(artist)
                      ? 'cursor-pointer transition-opacity hover:opacity-70'
                      : ''
                  "
                  @click.stop="
                    isArtistLinkable(artist) &&
                    navigateToArtist(artist.name, {
                      source: media.track?.source,
                      artistId: artist.id,
                      serverId: media.track?.serverId,
                    })
                  "
                >
                  {{ artist.name }}
                </span>
                <span v-if="i < artists.length - 1" class="mx-0.5 opacity-50">/</span>
              </template>
            </template>
            <span v-else class="opacity-50">{{ $t("playlist.unknownArtist") }}</span>
          </div>
        </PlayerBarLyric>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.together-cover-button {
  height: var(--together-avatar-size);
  transition: width var(--together-duration) var(--together-easing);
}
.bar-cover-image {
  width: var(--together-avatar-size);
  transition:
    opacity var(--together-duration) var(--together-easing),
    transform var(--together-duration) var(--together-easing),
    filter var(--together-duration) var(--together-easing);
}
.bar-audience {
  opacity: 0;
  transform: scale(0.82);
  filter: blur(4px);
  transform-origin: left center;
  pointer-events: none;
  transition:
    opacity var(--together-duration) var(--together-easing),
    transform var(--together-duration) var(--together-easing),
    filter var(--together-duration) var(--together-easing);
}
.has-together .bar-cover-image {
  opacity: 0;
  transform: scale(0.82);
  filter: blur(4px);
}
.has-together .bar-audience {
  opacity: 1;
  transform: scale(1);
  filter: blur(0);
}
.together-cover-button:hover :deep(.together-avatar::after),
.together-cover-button:focus-visible :deep(.together-avatar::after) {
  background: rgb(0 0 0 / 0.4);
}
@media (prefers-reduced-motion: reduce) {
  .together-cover-button,
  .bar-cover-image,
  .bar-audience {
    transition: none;
  }
}
</style>
