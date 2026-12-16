<script setup lang="ts">
import type { ContentScope } from "@/types/collection";
import { useWindowControls } from "@/composables/useWindowControls";
import { isMac } from "@/utils/config";
import { useSettingsStore } from "@/stores/settings";
import { useStatusStore } from "@/stores/status";
import { usePlaylistStore } from "@/stores/playlist";
import { useUserStore } from "@/stores/user";
import { useResponsiveLayout } from "@/composables/useResponsiveLayout";
import IconHome from "~icons/lucide/home";
import IconMessagesSquare from "~icons/lucide/messages-square";
import IconLibrary from "~icons/lucide/library";
import IconRadio from "~icons/lucide/radio";
import IconHeart from "~icons/lucide/heart";
import IconClock from "~icons/lucide/clock";
import IconMic2 from "~icons/lucide/mic-2";
import IconDisc3 from "~icons/lucide/disc-3";
import IconFolder from "~icons/lucide/folder";
import IconCloud from "~icons/lucide/cloud";
import IconDownload from "~icons/lucide/download";
import IconBarChart2 from "~icons/lucide/bar-chart-2";
import IconStar from "~icons/lucide/star";
import IconPlus from "~icons/lucide/plus";
import IconListMusic from "~icons/lucide/list-music";
import IconPanelLeftClose from "~icons/lucide/panel-left-close";
import IconPanelLeftOpen from "~icons/lucide/panel-left-open";

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const settings = useSettingsStore();
const status = useStatusStore();
const playlistStore = usePlaylistStore();
const userStore = useUserStore();
const { sidebarCollapsed } = useResponsiveLayout();

const createDialogOpen = ref(false);
const createMode = ref<ContentScope>("local");

/** 顶部主导航 */
const primaryNav = computed(() => [
  { key: "/", label: t("nav.home"), icon: IconHome },
  { key: "/messages", label: t("social.title"), icon: IconMessagesSquare },
  { key: "/library", label: t("nav.library"), icon: IconLibrary },
  { key: "/streaming", label: t("nav.streaming"), icon: IconRadio },
]);

/** 资料库导航 */
const libraryNav = computed(() => [
  { key: "/liked", label: t("nav.liked"), icon: IconHeart },
  { key: "/favorites", label: t("nav.favorites"), icon: IconStar },
  { key: "/history", label: t("nav.history"), icon: IconClock },
  { key: "/artists/local", label: t("artist.label"), icon: IconMic2 },
  { key: "/albums/local", label: t("album.label"), icon: IconDisc3 },
  { key: "/folders", label: t("folder.label"), icon: IconFolder },
  { key: "/cloud", label: t("nav.cloud"), icon: IconCloud },
  { key: "/download", label: t("nav.download"), icon: IconDownload },
  { key: "/stats", label: t("stats.label"), icon: IconBarChart2 },
]);

/** 本地与在线歌单列表 */
const playlistItems = computed(() => {
  const local = playlistStore.playlists.map((pl) => ({
    key: `/collection/local/playlist/${pl.id}`,
    name: pl.title,
    cover: pl.cover,
  }));
  const online = userStore.isLoggedIn
    ? userStore.playlists
        .filter((pl) => !userStore.likedPlaylistId || pl.id !== userStore.likedPlaylistId)
        .map((pl) => ({
          key: `/collection/netease/playlist/${pl.id}`,
          name: pl.name,
          cover: pl.cover,
        }))
    : [];
  return [...local, ...online];
});

const isActive = (key: string): boolean => {
  if (key === "/") return route.path === "/";
  return route.path === key || route.path.startsWith(`${key}/`);
};

const handleCreate = (): void => {
  createMode.value = status.myPlaylistSource;
  createDialogOpen.value = true;
};

const handleCreated = (playlistId: string, scope: ContentScope): void => {
  status.myPlaylistSource = scope;
  void router.push(`/collection/${scope === "local" ? "local" : "netease"}/playlist/${playlistId}`);
};

const toggleCollapse = (): void => {
  settings.appearance.sidebarCollapsed = !settings.appearance.sidebarCollapsed;
};

const { isBorderless } = useWindowControls();
const reserveTrafficLights = computed(() => isMac && isBorderless.value);

onMounted(() => {
  if (!playlistStore.initialized) playlistStore.load();
});
</script>

<template>
  <div class="flex h-full flex-col select-none">
    <!-- 顶部品牌与折叠按钮 -->
    <div
      class="flex shrink-0 items-center app-drag-region"
      :class="[
        sidebarCollapsed ? 'justify-center px-0' : 'justify-between px-4',
        reserveTrafficLights ? 'h-20 pt-7' : 'h-14',
      ]"
    >
      <button
        type="button"
        class="app-no-drag flex items-center gap-2.5 border-0 bg-transparent p-0 text-left cursor-pointer"
        @click="router.push('/')"
      >
        <SLogo :size="26" class="shrink-0" />
        <span
          v-if="!sidebarCollapsed"
          class="text-lg font-bold tracking-tight text-on-surface font-logo"
        >
          SPlayer
        </span>
      </button>
      <SButton
        v-if="!sidebarCollapsed"
        variant="ghost"
        circle
        size="small"
        class="app-no-drag text-on-surface-variant/70 hover:text-on-surface"
        :aria-label="t('settings.sidebarCollapsed.label')"
        @click="toggleCollapse"
      >
        <template #icon><IconPanelLeftClose class="size-4" /></template>
      </SButton>
    </div>

    <!-- 折叠态展开按钮 -->
    <div v-if="sidebarCollapsed" class="flex justify-center pb-2">
      <SButton
        variant="ghost"
        circle
        size="small"
        class="text-on-surface-variant/70 hover:text-on-surface"
        :aria-label="t('settings.sidebarCollapsed.label')"
        @click="toggleCollapse"
      >
        <template #icon><IconPanelLeftOpen class="size-4" /></template>
      </SButton>
    </div>

    <!-- 滚动导航区 -->
    <div class="flex-1 min-h-0 overflow-y-auto px-3 pb-3 [scrollbar-gutter:stable]">
      <!-- 主导航 -->
      <nav class="flex flex-col gap-0.5">
        <button
          v-for="item in primaryNav"
          :key="item.key"
          type="button"
          class="mc-nav-item"
          :class="[
            isActive(item.key) ? 'mc-nav-item--active' : '',
            sidebarCollapsed ? 'justify-center px-0' : '',
          ]"
          :title="sidebarCollapsed ? item.label : undefined"
          @click="router.push(item.key)"
        >
          <component :is="item.icon" class="size-4.5 shrink-0" />
          <span v-if="!sidebarCollapsed" class="truncate">{{ item.label }}</span>
        </button>
      </nav>

      <!-- 资料库 -->
      <div class="mt-5">
        <div
          v-if="!sidebarCollapsed"
          class="mb-1.5 px-2.5 text-[11px] font-medium tracking-wider text-on-surface-variant/50"
        >
          {{ t("nav.library") }}
        </div>
        <nav class="flex flex-col gap-0.5">
          <button
            v-for="item in libraryNav"
            :key="item.key"
            type="button"
            class="mc-nav-item"
            :class="[
              isActive(item.key) ? 'mc-nav-item--active' : '',
              sidebarCollapsed ? 'justify-center px-0' : '',
            ]"
            :title="sidebarCollapsed ? item.label : undefined"
            @click="router.push(item.key)"
          >
            <component :is="item.icon" class="size-4 shrink-0" />
            <span v-if="!sidebarCollapsed" class="truncate">{{ item.label }}</span>
          </button>
        </nav>
      </div>

      <!-- 播放列表 -->
      <div class="mt-5">
        <div
          v-if="!sidebarCollapsed"
          class="mb-1.5 flex items-center justify-between px-2.5 text-[11px] font-medium tracking-wider text-on-surface-variant/50"
        >
          <span>{{ t("collection.my", { type: t("collection.playlist") }) }}</span>
          <button
            type="button"
            class="flex size-5 items-center justify-center rounded border-0 bg-transparent p-0 text-on-surface-variant/60 hover:bg-on-surface/8 hover:text-on-surface cursor-pointer"
            :title="t('playlist.create.title')"
            @click="handleCreate"
          >
            <IconPlus class="size-3.5" />
          </button>
        </div>
        <nav class="flex flex-col gap-0.5">
          <button
            v-for="pl in playlistItems"
            :key="pl.key"
            type="button"
            class="mc-nav-item"
            :class="[
              isActive(pl.key) ? 'mc-nav-item--active' : '',
              sidebarCollapsed ? 'justify-center px-0' : '',
            ]"
            :title="sidebarCollapsed ? pl.name : undefined"
            @click="router.push(pl.key)"
          >
            <SImg
              v-if="pl.cover"
              :src="pl.cover"
              :alt="pl.name"
              class="size-4.5 shrink-0 rounded"
            />
            <IconListMusic v-else class="size-4 shrink-0 opacity-75" />
            <span v-if="!sidebarCollapsed" class="truncate text-[13px]">{{ pl.name }}</span>
          </button>
        </nav>
      </div>
    </div>

    <!-- 底部用户卡片 -->
    <div class="shrink-0 border-t border-on-surface/8 p-2.5">
      <NavUser sidebar :collapsed="sidebarCollapsed" />
    </div>

    <!-- 新建歌单 -->
    <PlaylistCreateDialog
      v-model:open="createDialogOpen"
      :mode="createMode"
      @created="handleCreated"
    />
  </div>
</template>

<style scoped>
.mc-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: rgb(var(--s-on-surface) / 0.72);
  font-size: 13.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.mc-nav-item:hover {
  background-color: rgb(var(--s-on-surface) / 0.06);
  color: rgb(var(--s-on-surface));
}

.mc-nav-item--active {
  background-color: rgb(var(--s-primary) / 0.14);
  color: rgb(var(--s-primary));
  font-weight: 600;
}
</style>
