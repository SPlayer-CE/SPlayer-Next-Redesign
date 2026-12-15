<script setup lang="ts">
defineOptions({ name: "Home" });

import type { Track } from "@shared/types/player";
import type { CoverItem } from "@/types/artist";
import { useHomeHeader } from "@/composables/home/useHomeHeader";
import { useDailyRecommend } from "@/composables/home/useDailyRecommend";
import { useQuickActions } from "@/composables/home/useQuickActions";
import { useHomeDiscover } from "@/composables/home/useHomeDiscover";
import { useFloatingPlayerBar } from "@/composables/useFloatingPlayerBar";
import { fetchNcmToplists, type NeteaseToplistItem } from "@/apis/recommend/netease";
import { navigateToPlaylist, navigateToArtist, navigateToAlbum } from "@/utils/navigate";
import { useTogetherStore } from "@/stores/together";
import { useSettingsStore } from "@/stores/settings";
import { loadCollection } from "@/services/collection";
import type { Collection } from "@/types/collection";
import { toast } from "@/composables/useToast";

const { t } = useI18n();
const settings = useSettingsStore();
const isClassicStyle = computed(() => settings.appearance.uiStyle === "classic");
const together = useTogetherStore();
const roomActionLabel = computed(() =>
  together.snapshot.mode === "native" && together.snapshot.playbackOwned
    ? t("social.together.addToRoom")
    : undefined,
);
const roomCardLoading = ref(false);
let roomCardAbort: AbortController | null = null;
onUnmounted(() => {
  roomCardAbort?.abort();
  roomCardAbort = null;
});
watch(
  () => together.snapshot.roomId,
  () => roomCardAbort?.abort(),
);
/** 首页歌单/专辑只在用户点击后加载；复用原加载器，退出/换房后不发送 ADD。 */
const addCardToRoom = async (
  item: CoverItem,
  kind: "playlist" | "album" | "artist",
): Promise<void> => {
  if (!roomActionLabel.value || roomCardLoading.value || together.busy) return;
  if (kind === "artist") {
    toast.info(t("social.together.unsupportedCard"));
    return;
  }
  const controller = new AbortController();
  roomCardAbort = controller;
  const roomId = together.snapshot.roomId;
  const notice = toast.loading(t("social.together.loadingPlaylist"), { duration: 0 });
  const timeout = setTimeout(() => controller.abort("request-timeout"), 30000);
  const cancel = (): void => {
    clearTimeout(timeout);
    notice.close();
  };
  controller.signal.addEventListener("abort", cancel, { once: true });
  roomCardLoading.value = true;
  let data: Collection | null = null;
  try {
    await loadCollection("netease", kind, item.id, {
      signal: controller.signal,
      onUpdate: (value) => {
        data = value;
        if (value && (value.trackCount ?? value.tracks.length) > 500)
          controller.abort("queue-full");
      },
    });
    if (controller.signal.aborted || roomId !== together.snapshot.roomId) return;
    // 回调写入发生在异步加载过程中，只有最终成功结果可以提交。
    const tracks = (data as Collection | null)?.tracks;
    if (!tracks?.length) {
      toast.info(t("social.together.unsupportedCard"));
      return;
    }
    await together.addPlaylist(tracks);
  } catch {
    if (!controller.signal.aborted && roomId === together.snapshot.roomId)
      toast.error(t("social.errors.offline"));
  } finally {
    clearTimeout(timeout);
    controller.signal.removeEventListener("abort", cancel);
    notice.close();
    if (controller.signal.reason === "queue-full") toast.warning(t("social.errors.queue-full"));
    else if (controller.signal.reason === "request-timeout")
      toast.error(t("social.errors.offline"));
    if (roomCardAbort === controller) {
      roomCardAbort = null;
      roomCardLoading.value = false;
    }
  }
};
const { isFloatingBar } = useFloatingPlayerBar();

/** 头部 */
const { greetingTitle, greetingSub, headerStats, load: loadHeader } = useHomeHeader();
/** 重点推荐 */
const {
  hero,
  loading: heroLoading,
  previewTracks: heroPreview,
  playAll: playHero,
  addToQueue: addHeroToQueue,
  load: loadHero,
} = useDailyRecommend();
/** 快捷入口 */
const { quickActions } = useQuickActions();
/** NCM 歌曲榜单 */
const toplists = shallowRef<NeteaseToplistItem[]>([]);
const toplistLoading = ref(false);

const loadToplists = async (): Promise<void> => {
  toplistLoading.value = true;
  try {
    toplists.value = await fetchNcmToplists(8);
  } catch (err) {
    console.warn("[Home] load NCM toplists failed:", err);
  } finally {
    toplistLoading.value = false;
  }
};

/** 推荐内容：推荐歌单 / 雷达 / 歌手 / 新碟 */
const {
  recommendPlaylists,
  recommendTitle,
  recommendSubtitle,
  radarPlaylists,
  artists,
  newAlbums,
  load: loadDiscover,
} = useHomeDiscover();

onMounted(() => {
  void loadHeader();
  void loadHero();
  void loadToplists();
  void loadDiscover();
});

/** 拼接歌手名 */
const artistName = (track: Track): string => track.artists.map((artist) => artist.name).join(" / ");

/** 序号补零为两位 */
const trackNo = (index: number): string => String(index + 1).padStart(2, "0");

/** 打开 NCM 榜单详情 */
const openToplist = (item: NeteaseToplistItem): void => {
  navigateToPlaylist(item.id, { source: "netease", name: item.name });
};

/** 打开歌单详情 */
const openPlaylist = (item: CoverItem): void => {
  navigateToPlaylist(item.id, { source: "netease", name: item.title });
};

/** 打开歌手页 */
const openArtist = (item: CoverItem): void => {
  navigateToArtist(item.title, { source: "netease", artistId: item.id });
};

/** 打开专辑页 */
const openAlbum = (item: CoverItem): void => {
  navigateToAlbum(item.title, { source: "netease", albumId: item.id });
};
</script>

<template>
  <div class="h-full overflow-y-auto [scrollbar-gutter:stable]">
    <div
      class="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pt-6"
      :class="isFloatingBar ? 'pb-28' : 'pb-10'"
    >
      <!-- 经典磨砂风格主页顶部精选与最近播放 -->
      <HomeClassicShowcase
        v-if="isClassicStyle"
        :header-stats="headerStats"
        :hero-preview="heroPreview"
        :recommend-playlists="recommendPlaylists"
        @play-hero="playHero"
        @open-playlist="openPlaylist"
      />
      <template v-else>
        <!-- 问候 -->
        <header class="flex items-start justify-between gap-6">
          <div class="min-w-0">
            <h1 class="text-3xl font-bold text-on-surface text-balance">{{ greetingTitle }}</h1>
            <p class="mt-2 text-sm text-on-surface-variant/70">{{ greetingSub }}</p>
          </div>
          <div class="shrink-0 flex items-center gap-6">
            <div v-for="stat in headerStats" :key="stat.label" class="text-right">
              <div class="flex items-baseline justify-end gap-0.5">
                <span class="text-2xl font-bold text-on-surface tabular-nums">
                  {{ stat.value }}
                </span>
                <span class="text-sm text-on-surface-variant">{{ stat.unit }}</span>
              </div>
              <div class="mt-0.5 text-xs text-on-surface-variant/50">{{ stat.label }}</div>
            </div>
          </div>
        </header>
        <!-- Hero -->
        <SCard v-if="heroLoading || hero" radius="xl" flush class="min-h-40 -mb-3">
          <div class="flex items-stretch gap-4 p-4">
            <!-- 封面 -->
            <div class="size-32 shrink-0 self-center overflow-hidden rounded-lg">
              <SImg :src="hero?.cover" :alt="hero?.title" class="size-full" />
            </div>
            <!-- 信息 -->
            <div class="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
              <STag v-if="hero" type="default" round size="small" class="self-start">
                {{ hero.tag }}
              </STag>
              <h2 class="truncate text-xl font-bold text-on-surface">{{ hero?.title }}</h2>
              <p class="truncate text-sm text-on-surface-variant/70">{{ hero?.subtitle }}</p>
              <div class="mt-0.5 flex flex-wrap items-center gap-2">
                <SButton
                  type="primary"
                  round
                  size="small"
                  class="shrink-0 whitespace-nowrap"
                  :disabled="heroLoading"
                  @click="playHero"
                >
                  <template #icon><IconLucidePlay /></template>
                  {{ t("home.hero.play") }}
                </SButton>
                <SButton
                  variant="secondary"
                  round
                  size="small"
                  class="shrink-0 whitespace-nowrap"
                  :disabled="heroLoading"
                  @click="addHeroToQueue"
                >
                  <template #icon><IconLucidePlus /></template>
                  {{ t(roomActionLabel ? "social.together.addToRoom" : "home.hero.addQueue") }}
                </SButton>
              </div>
            </div>
            <!-- 队列预览 -->
            <ul
              v-if="heroPreview.length > 0"
              class="hidden w-80 shrink-0 flex-col border-l border-on-surface/8 pl-4 sidebar:flex"
            >
              <li
                v-for="(track, index) in heroPreview"
                :key="`${track.source}:${track.id}`"
                class="flex flex-1 items-center gap-2.5"
              >
                <span class="w-5 shrink-0 text-xs tabular-nums text-on-surface-variant/35">
                  {{ trackNo(index) }}
                </span>
                <span class="flex-1 truncate text-sm text-on-surface">{{ track.title }}</span>
                <span class="max-w-24 shrink-0 truncate text-xs text-on-surface-variant/45">
                  {{ artistName(track) }}
                </span>
                <SButton
                  v-if="roomActionLabel"
                  size="small"
                  variant="ghost"
                  circle
                  :aria-label="roomActionLabel"
                  :disabled="together.busy"
                  @click.stop="together.addPlaylist([track])"
                >
                  <template #icon><IconLucideListPlus /></template>
                </SButton>
              </li>
            </ul>
          </div>
        </SCard>
        <!-- 快捷入口 -->
        <section class="grid grid-cols-4 gap-3">
          <SCard
            v-for="action in quickActions"
            :key="action.title"
            radius="xl"
            hoverable
            class="flex items-center gap-3"
            @click="action.run()"
          >
            <div
              class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              <component :is="action.icon" class="size-5" />
            </div>
            <div class="min-w-0">
              <div class="truncate text-sm font-medium text-on-surface">{{ action.title }}</div>
              <div class="truncate text-xs text-on-surface-variant/50">{{ action.desc }}</div>
            </div>
          </SCard>
        </section>
      </template>
      <!-- NCM 歌曲榜单 -->
      <section class="flex flex-col gap-3">
        <div>
          <h3 class="text-lg font-semibold text-on-surface">{{ t("home.toplist.title") }}</h3>
          <p class="mt-0.5 text-xs text-on-surface-variant/50">{{ t("home.toplist.subtitle") }}</p>
        </div>
        <div
          v-if="toplistLoading && toplists.length === 0"
          class="grid grid-cols-2 xl:grid-cols-4 gap-3"
        >
          <div v-for="n in 4" :key="n" class="h-26 rounded-2xl bg-surface-panel/40 animate-pulse" />
        </div>
        <div v-else-if="toplists.length > 0" class="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <SCard
            v-for="item in toplists"
            :key="item.id"
            radius="xl"
            size="small"
            hoverable
            class="group flex items-center gap-3"
            @click="openToplist(item)"
          >
            <div class="relative size-18 shrink-0">
              <SImg :src="item.cover" :alt="item.name" class="size-18 rounded-xl" />
              <div
                class="absolute inset-0 flex items-center justify-center rounded-xl bg-black/35 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              >
                <IconLucidePlay class="size-5 text-white" />
              </div>
            </div>
            <div class="min-w-0 flex-1 flex flex-col gap-1">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="truncate text-sm font-medium text-on-surface">{{ item.name }}</span>
              </div>
              <div v-if="item.previewTracks.length > 0" class="flex flex-col gap-0.5">
                <div
                  v-for="(track, idx) in item.previewTracks.slice(0, 3)"
                  :key="idx"
                  class="truncate text-xs text-on-surface-variant/65 leading-tight"
                >
                  <span class="tabular-nums font-medium text-primary/80 mr-1">{{ idx + 1 }}.</span>
                  <span>{{ track.title }}</span>
                  <span v-if="track.artist" class="text-on-surface-variant/45">
                    - {{ track.artist }}
                  </span>
                </div>
              </div>
              <div
                v-else-if="item.updateFrequency"
                class="truncate text-xs text-on-surface-variant/50"
              >
                {{ item.updateFrequency }}
              </div>
            </div>
          </SCard>
        </div>
        <div
          v-else
          class="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-on-surface/12 py-10 text-on-surface-variant/40"
        >
          <IconLucideFlame class="size-7" />
          <span class="text-sm">{{ t("home.toplist.empty") }}</span>
        </div>
      </section>
      <!-- 推荐歌单 / 专属歌单 -->
      <section v-if="recommendPlaylists.length > 0" class="flex flex-col gap-3">
        <div>
          <h3 class="text-lg font-semibold text-on-surface">{{ recommendTitle }}</h3>
          <p class="mt-0.5 text-xs text-on-surface-variant/50">{{ recommendSubtitle }}</p>
        </div>
        <CoverList
          :items="recommendPlaylists"
          :virtual="false"
          :gap="16"
          :add-action-label="roomActionLabel"
          @add-to-together="addCardToRoom($event, 'playlist')"
          @click="openPlaylist"
        />
      </section>
      <!-- 雷达歌单 -->
      <section v-if="radarPlaylists.length > 0" class="flex flex-col gap-3">
        <div>
          <h3 class="text-lg font-semibold text-on-surface">{{ t("home.radar.title") }}</h3>
          <p class="mt-0.5 text-xs text-on-surface-variant/50">{{ t("home.radar.subtitle") }}</p>
        </div>
        <CoverList
          :items="radarPlaylists"
          :virtual="false"
          :gap="16"
          :add-action-label="roomActionLabel"
          @add-to-together="addCardToRoom($event, 'playlist')"
          @click="openPlaylist"
        />
      </section>
      <!-- 歌手推荐 -->
      <section v-if="artists.length > 0" class="flex flex-col gap-3">
        <div>
          <h3 class="text-lg font-semibold text-on-surface">{{ t("home.artists.title") }}</h3>
          <p class="mt-0.5 text-xs text-on-surface-variant/50">{{ t("home.artists.subtitle") }}</p>
        </div>
        <CoverList
          :items="artists"
          type="artist"
          :min-size="120"
          :virtual="false"
          :gap="16"
          :add-action-label="roomActionLabel"
          @add-to-together="addCardToRoom($event, 'artist')"
          @click="openArtist"
        />
      </section>
      <!-- 新碟上架 -->
      <section v-if="newAlbums.length > 0" class="flex flex-col gap-3">
        <div>
          <h3 class="text-lg font-semibold text-on-surface">{{ t("home.albums.title") }}</h3>
          <p class="mt-0.5 text-xs text-on-surface-variant/50">{{ t("home.albums.subtitle") }}</p>
        </div>
        <CoverList
          :items="newAlbums"
          :virtual="false"
          :gap="16"
          :add-action-label="roomActionLabel"
          @add-to-together="addCardToRoom($event, 'album')"
          @click="openAlbum"
        />
      </section>
    </div>
  </div>
</template>
