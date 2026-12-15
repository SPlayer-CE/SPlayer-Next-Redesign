<script setup lang="ts">
import type { Track } from "@shared/types/player";
import type { CoverItem } from "@/types/artist";
import type { HeaderStat } from "@/composables/home/useHomeHeader";
import { useHistoryStore } from "@/stores/history";
import { useFmMode } from "@/composables/useFmMode";
import { PLATFORM_SHORT_NAME } from "@shared/types/platform";
import * as player from "@/core/player";

const props = defineProps<{
  /** 右侧统计项 */
  headerStats: HeaderStat[];
  /** 每日推荐预览歌曲 */
  heroPreview: Track[];
  /** 推荐歌单列表 */
  recommendPlaylists: CoverItem[];
}>();

const emit = defineEmits<{
  /** 播放每日推荐 */
  playHero: [];
  /** 打开推荐歌单 */
  openPlaylist: [item: CoverItem];
}>();

const { t } = useI18n();
const router = useRouter();
const history = useHistoryStore();
const { enterFmMode } = useFmMode();

onMounted(() => {
  void history.load();
});

/** 顶部右侧聆听徽章文案 */
const listeningBadgeText = computed(() => {
  if (props.headerStats.length === 0) return t("home.classic.badgeFallback");
  return props.headerStats
    .slice(0, 2)
    .map((stat) => `${stat.label} ${stat.value}${stat.unit}`)
    .join(" · ");
});

/** 每日推荐歌手摘要 */
const discoverySubtitle = computed(() => {
  const names = [
    ...new Set(props.heroPreview.flatMap((track) => track.artists.map((artist) => artist.name))),
  ]
    .filter(Boolean)
    .slice(0, 4);
  return names.length > 0 ? `${names.join("、")} 等` : t("home.classic.cards.discoveryDesc");
});

/** 第 4 张卡片绑定的首张推荐歌单 */
const featuredPlaylist = computed(() => props.recommendPlaylists[0] ?? null);

/** 最近播放列表（最多 6 首） */
const recentEntries = computed(() => history.entries.slice(0, 6));

/**
 * 拼接歌手名
 * @param track - 曲目对象
 * @returns 歌手名文本
 */
const artistName = (track: Track): string =>
  track.artists.map((artist) => artist.name).join(" / ") || t("common.unknownArtist");

/**
 * 获取曲目来源短名称
 * @param track - 曲目对象
 * @returns 来源标签
 */
const sourceLabel = (track: Track): string => PLATFORM_SHORT_NAME[track.source] ?? track.source;

/** 随机播放本地曲库或前往本地曲库页 */
const playLocalShowcase = async (): Promise<void> => {
  try {
    const res = await window.api.library.getRandomTrack();
    if (res.success && res.data) {
      await player.playNow(res.data);
      return;
    }
  } catch {
    // 无本地歌曲时跳转本地曲库
  }
  void router.push("/library");
};

/** 播放或跳转第 4 张精选歌单卡片 */
const openFeaturedPlaylist = (): void => {
  if (featuredPlaylist.value) {
    emit("openPlaylist", featuredPlaylist.value);
  } else {
    void router.push("/favorites");
  }
};
</script>

<template>
  <div class="flex flex-col gap-7">
    <!-- 顶部主标题与聆听统计徽章 -->
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[32px] font-bold tracking-tight text-on-surface leading-tight">
          {{ t("nav.home") }}
        </h1>
        <p class="mt-1.5 text-sm text-on-surface-variant/75">
          {{ t("home.classic.subtitle") }}
        </p>
      </div>
      <div
        class="inline-flex items-center gap-2 rounded-full border border-on-surface/10 bg-surface-panel/70 px-3.5 py-1.5 text-xs font-medium text-on-surface-variant shadow-sm backdrop-blur-md"
      >
        <IconLucideSparkles class="size-3.5 text-primary shrink-0" />
        <span class="tabular-nums">{{ listeningBadgeText }}</span>
      </div>
    </header>

    <!-- 专属精选推荐 4 张艺术大卡片 -->
    <section class="flex flex-col gap-3.5">
      <h2 class="text-lg font-semibold text-on-surface">{{ t("home.classic.featuredTitle") }}</h2>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- 1. 每日推荐 -->
        <button
          type="button"
          class="showcase-card showcase-card--red group relative flex aspect-[4/4.4] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 p-4 text-left text-white cursor-pointer"
          @click="emit('playHero')"
        >
          <span class="showcase-circle showcase-circle--1" />
          <span class="showcase-circle showcase-circle--2" />
          <div class="relative z-10 flex items-center justify-between gap-2">
            <span
              class="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm"
            >
              {{ t("home.classic.cards.dailyTag") }}
            </span>
            <span class="text-[11px] text-white/80">{{ t("home.classic.cards.dailySource") }}</span>
          </div>
          <div class="relative z-10 flex flex-col gap-1">
            <div class="text-lg font-bold leading-snug tracking-tight">
              {{ t("home.classic.cards.discoveryTitle") }}
            </div>
            <p class="line-clamp-2 text-xs leading-relaxed text-white/75 m-0">
              {{ discoverySubtitle }}
            </p>
          </div>
        </button>

        <!-- 2. 本地精选 -->
        <button
          type="button"
          class="showcase-card showcase-card--green group relative flex aspect-[4/4.4] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 p-4 text-left text-white cursor-pointer"
          @click="playLocalShowcase"
        >
          <span class="showcase-circle showcase-circle--1" />
          <span class="showcase-circle showcase-circle--2" />
          <div class="relative z-10 flex items-center justify-between gap-2">
            <span
              class="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm"
            >
              {{ t("home.classic.cards.localTag") }}
            </span>
            <span class="text-[11px] text-white/80">{{ t("home.classic.cards.localSource") }}</span>
          </div>
          <div class="relative z-10 flex flex-col gap-1">
            <div class="text-lg font-bold leading-snug tracking-tight">
              {{ t("home.classic.cards.localTitle") }}
            </div>
            <p class="line-clamp-2 text-xs leading-relaxed text-white/75 m-0">
              {{ t("home.classic.cards.localDesc") }}
            </p>
          </div>
        </button>

        <!-- 3. 私人雷达 -->
        <button
          type="button"
          class="showcase-card showcase-card--purple group relative flex aspect-[4/4.4] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 p-4 text-left text-white cursor-pointer"
          @click="enterFmMode()"
        >
          <span class="showcase-vinyl" />
          <div class="relative z-10 flex items-center justify-between gap-2">
            <span
              class="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm"
            >
              {{ t("home.classic.cards.radarTag") }}
            </span>
            <span class="text-[11px] text-white/80">{{ t("home.classic.cards.radarSource") }}</span>
          </div>
          <div class="relative z-10 flex flex-col gap-1">
            <div class="text-lg font-bold leading-snug tracking-tight">
              {{ t("home.classic.cards.radarTitle") }}
            </div>
            <p class="line-clamp-2 text-xs leading-relaxed text-white/75 m-0">
              {{ t("home.classic.cards.radarDesc") }}
            </p>
          </div>
        </button>

        <!-- 4. 专属精选 -->
        <button
          type="button"
          class="showcase-card showcase-card--blue group relative flex aspect-[4/4.4] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 p-4 text-left text-white cursor-pointer"
          @click="openFeaturedPlaylist"
        >
          <span class="showcase-circle showcase-circle--1" />
          <span class="showcase-circle showcase-circle--2" />
          <div class="relative z-10 flex items-center justify-between gap-2">
            <span
              class="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm"
            >
              {{ t("home.classic.cards.playlistTag") }}
            </span>
            <span class="text-[11px] text-white/80">
              {{ t("home.classic.cards.playlistSource") }}
            </span>
          </div>
          <div class="relative z-10 flex flex-col gap-1">
            <div class="line-clamp-1 text-lg font-bold leading-snug tracking-tight">
              {{ featuredPlaylist?.title || t("home.classic.cards.playlistTitle") }}
            </div>
            <p class="line-clamp-2 text-xs leading-relaxed text-white/75 m-0">
              {{ t("home.classic.cards.playlistDesc") }}
            </p>
          </div>
        </button>
      </div>
    </section>

    <!-- 最近播放 -->
    <section class="flex flex-col gap-3.5">
      <button
        type="button"
        class="inline-flex w-fit items-center gap-1 border-0 bg-transparent p-0 text-lg font-semibold text-on-surface cursor-pointer hover:text-primary transition-colors"
        @click="router.push('/history')"
      >
        <span>{{ t("home.classic.recentTitle") }}</span>
        <IconLucideChevronRight class="size-4.5 opacity-70" />
      </button>
      <div
        v-if="recentEntries.length > 0"
        class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
      >
        <div
          v-for="entry in recentEntries"
          :key="`${entry.track.source}:${entry.track.id}`"
          class="group flex flex-col gap-2 cursor-pointer"
          @click="player.playNow(entry.track)"
        >
          <div
            class="relative aspect-square w-full overflow-hidden rounded-2xl border border-on-surface/8 bg-surface-panel/60 shadow-sm"
          >
            <SImg
              :src="entry.track.cover"
              :alt="entry.track.title"
              class="size-full transition-transform duration-300 group-hover:scale-105"
            />
            <div
              class="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            >
              <span
                class="flex size-10 items-center justify-center rounded-full bg-white/90 text-black shadow-md"
              >
                <IconLucidePlay class="size-4.5 translate-x-0.5" />
              </span>
            </div>
          </div>
          <div class="min-w-0">
            <div class="truncate text-sm font-medium text-on-surface">{{ entry.track.title }}</div>
            <div class="truncate text-xs text-on-surface-variant/65">
              {{ artistName(entry.track) }} · {{ sourceLabel(entry.track) }}
            </div>
          </div>
        </div>
      </div>
      <div
        v-else
        class="flex items-center justify-center rounded-2xl border border-dashed border-on-surface/12 bg-surface-panel/30 py-8 text-sm text-on-surface-variant/60"
      >
        {{ t("home.classic.recentEmpty") }}
      </div>
    </section>
  </div>
</template>

<style scoped>
.showcase-card {
  transition:
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 260ms ease;
  box-shadow: 0 12px 28px rgb(0 0 0 / 0.18);
}

.showcase-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 18px 36px rgb(0 0 0 / 0.28);
}

.showcase-card--red {
  background: linear-gradient(155deg, #c24141 0%, #6f1d28 65%, #3b1016 100%);
}

.showcase-card--green {
  background: linear-gradient(155deg, #1b7843 0%, #0d4a2b 65%, #072918 100%);
}

.showcase-card--purple {
  background: linear-gradient(155deg, #681847 0%, #3d122d 65%, #200918 100%);
}

.showcase-card--blue {
  background: linear-gradient(155deg, #146e87 0%, #0d4156 65%, #06212e 100%);
}

.showcase-circle {
  position: absolute;
  border-radius: 9999px;
  background: radial-gradient(circle at 30% 30%, rgb(255 255 255 / 0.24), rgb(255 255 255 / 0.04));
  pointer-events: none;
  transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
}

.showcase-circle--1 {
  width: 72%;
  aspect-ratio: 1;
  top: 12%;
  left: -14%;
}

.showcase-circle--2 {
  width: 58%;
  aspect-ratio: 1;
  top: -10%;
  right: -12%;
}

.showcase-card:hover .showcase-circle--1 {
  transform: scale(1.06) translate(4px, -4px);
}

.showcase-card:hover .showcase-circle--2 {
  transform: scale(1.08) translate(-4px, 4px);
}

.showcase-vinyl {
  position: absolute;
  width: 78%;
  aspect-ratio: 1;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -56%);
  border-radius: 9999px;
  border: 1px solid rgb(255 255 255 / 0.14);
  background:
    radial-gradient(circle, #c8641f 0 11%, #1b0a14 11.5% 24%, transparent 24.5%),
    repeating-radial-gradient(circle, rgb(255 255 255 / 0.06) 0 1px, transparent 1px 12px);
  pointer-events: none;
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
}

.showcase-card:hover .showcase-vinyl {
  transform: translate(-50%, -56%) rotate(18deg) scale(1.04);
}
</style>
