<script setup lang="ts">
import type { PlayerLayout } from "@/types/settings";
import { useSettingsStore } from "@/stores/settings";
import { useStatusStore } from "@/stores/status";
import { useWindowControls } from "@/composables/useWindowControls";
import { isMac } from "@/utils/config";
import { useTogetherPresence } from "@/composables/useTogetherPresence";
import { useTogetherDialog } from "@/composables/useTogetherDialog";
import { useFullPlayer } from "../context";

/** 可快速切换的播放器布局 */
const LAYOUT_OPTIONS: { value: PlayerLayout; labelKey: string }[] = [
  { value: "classic", labelKey: "settings.playerLayout.classic" },
  { value: "fullCover", labelKey: "settings.playerLayout.fullCover" },
  { value: "fullLyric", labelKey: "settings.playerLayout.fullLyric" },
  { value: "apple", labelKey: "settings.playerLayout.apple" },
  { value: "spam", labelKey: "settings.playerLayout.spam" },
  { value: "foliaStage", labelKey: "settings.playerLayout.foliaStage" },
  { value: "foliaCinema", labelKey: "settings.playerLayout.foliaCinema" },
  { value: "foliaVinyl", labelKey: "settings.playerLayout.foliaVinyl" },
  { value: "foliaPartita", labelKey: "settings.playerLayout.foliaPartita" },
  { value: "foliaPendolo", labelKey: "settings.playerLayout.foliaPendolo" },
  { value: "foliaNebbia", labelKey: "settings.playerLayout.foliaNebbia" },
  { value: "foliaDiorama", labelKey: "settings.playerLayout.foliaDiorama" },
];

const { t } = useI18n();
const settings = useSettingsStore();
const status = useStatusStore();
const { immersive, onBarEnter, onBarLeave } = useFullPlayer();
const { isFullscreen, isBorderless, toggleFullscreen } = useWindowControls();
const reserveTrafficLights = computed(() => isMac && isBorderless.value && !isFullscreen.value);
const { active: togetherActive, participants } = useTogetherPresence();
const togetherDialog = useTogetherDialog();

/** 布局弹层是否打开；打开期间顶栏保持可见 */
const layoutPopoverOpen = ref(false);

const shouldShowTrafficLights = computed(
  () => !status.isPlayerExpanded || !immersive.value || layoutPopoverOpen.value,
);

watch(
  [shouldShowTrafficLights, () => isBorderless.value],
  ([visible, borderless]) => {
    if (isMac && borderless) {
      window.api.window.setTrafficLightsVisible(visible);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (isMac && isBorderless.value) {
    window.api.window.setTrafficLightsVisible(true);
  }
});

/**
 * 切换播放器布局，先收起弹层避免其被布局过渡的快照分组盖住
 * @param layout - 目标布局
 */
const selectLayout = (layout: PlayerLayout): void => {
  layoutPopoverOpen.value = false;
  settings.player.layout = layout;
};
</script>

<template>
  <div
    data-player-layout="top-bar"
    class="absolute top-0 inset-x-0 h-14 z-10 app-drag-region transition-opacity duration-400 flex items-center justify-between px-3"
    :class="immersive && !layoutPopoverOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'"
    @mouseenter="onBarEnter"
    @mouseleave="onBarLeave"
  >
    <div
      class="app-no-drag flex items-center gap-2 transition-[padding] duration-300"
      :class="reserveTrafficLights ? 'pl-20' : ''"
    >
      <!-- 左侧内容 -->
      <slot name="left" />
    </div>
    <div class="app-no-drag flex items-center gap-3">
      <SButton
        v-if="togetherActive"
        type="cover"
        variant="ghost"
        round
        size="small"
        class="glass-cover px-2.5 gap-1.5"
        :title="t('social.tabs.room')"
        @click="togetherDialog.show()"
      >
        <template #icon><IconLucideHeadphones /></template>
        <span class="text-xs tabular-nums">{{ participants.length }}</span>
      </SButton>
      <SButton
        v-else
        type="cover"
        variant="ghost"
        circle
        :size="40"
        :title="t('social.tabs.room')"
        @click="togetherDialog.show()"
      >
        <template #icon><IconLucideHeadphones /></template>
      </SButton>
      <SPopover
        v-if="settings.lyric.engine !== 'folia'"
        v-model:open="layoutPopoverOpen"
        trigger="click"
        side="bottom"
        align="end"
        :side-offset="8"
        cover
      >
        <template #trigger>
          <SButton type="cover" variant="ghost" circle :size="40">
            <template #icon><IconLucideLayoutTemplate /></template>
          </SButton>
        </template>
        <div class="flex flex-col gap-2.5">
          <h4 class="m-0 text-sm font-medium leading-tight text-cover">
            {{ t("settings.playerLayout.label") }}
          </h4>
          <div
            role="radiogroup"
            :aria-label="t('settings.playerLayout.label')"
            class="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            <div
              v-for="option in LAYOUT_OPTIONS"
              :key="option.value"
              role="radio"
              tabindex="0"
              :aria-checked="settings.player.layout === option.value"
              class="flex flex-col items-center gap-1.5 p-1.5 rounded-xl cursor-pointer transition-colors outline-none focus-visible:bg-cover/12"
              :class="
                settings.player.layout === option.value
                  ? 'bg-cover/14 text-cover'
                  : 'text-cover/60 hover:bg-cover/8'
              "
              @click="selectLayout(option.value)"
              @keydown.enter.prevent="selectLayout(option.value)"
              @keydown.space.prevent="selectLayout(option.value)"
            >
              <!-- 布局示意 -->
              <div
                class="relative w-24 aspect-[16/10] rounded-lg overflow-hidden bg-cover/8 border border-solid"
                :class="
                  settings.player.layout === option.value ? 'border-cover/60' : 'border-cover/15'
                "
              >
                <span
                  v-if="option.value === 'classic'"
                  class="absolute left-[12%] top-1/2 -translate-y-1/2 w-[30%] aspect-square rounded-md bg-cover/45"
                />
                <span
                  v-else-if="option.value === 'fullCover'"
                  class="layout-preview-cover absolute inset-y-0 left-0 w-[60%] bg-cover/45"
                />
                <span
                  v-else-if="option.value === 'apple' || option.value === 'spam'"
                  class="absolute left-[14%] top-1/2 -translate-y-1/2 w-[24%] flex flex-col gap-1"
                >
                  <span class="w-full aspect-square rounded-sm bg-cover/45" />
                  <span class="h-0.5 w-full rounded-full bg-cover/30" />
                  <span class="h-0.5 w-[60%] self-center rounded-full bg-cover/30" />
                </span>
                <template v-else-if="option.value === 'foliaStage'">
                  <span class="absolute left-[8%] top-[14%] size-3 rounded-sm bg-cover/45" />
                  <span class="absolute inset-x-[20%] top-[28%] flex flex-col items-center gap-1">
                    <span class="h-1 w-[75%] rounded-full bg-cover/35" />
                    <span class="h-1 w-full rounded-full bg-cover/75" />
                    <span class="h-1 w-[65%] rounded-full bg-cover/35" />
                  </span>
                  <span
                    class="absolute bottom-[10%] left-1/2 -translate-x-1/2 h-1.5 w-[44%] rounded-full bg-cover/55"
                  />
                </template>
                <template v-else-if="option.value === 'foliaCinema'">
                  <span class="absolute inset-x-0 top-0 h-[16%] bg-black/45" />
                  <span
                    class="absolute inset-x-[10%] top-[22%] bottom-[22%] rounded-sm bg-cover/18 flex flex-col items-center justify-center gap-1"
                  >
                    <span class="h-1 w-[70%] rounded-full bg-cover/75" />
                    <span class="h-0.5 w-[48%] rounded-full bg-cover/40" />
                  </span>
                  <span class="absolute inset-x-0 bottom-0 h-[16%] bg-black/45" />
                </template>
                <span
                  v-else-if="option.value === 'foliaVinyl'"
                  class="absolute left-[12%] top-1/2 -translate-y-1/2 w-[32%] aspect-square rounded-full border-2 border-cover/45 bg-cover/20 flex items-center justify-center"
                >
                  <span class="size-2 rounded-full bg-cover/70" />
                </span>
                <span
                  v-else-if="option.value === 'foliaPartita'"
                  class="absolute left-[10%] top-[20%] w-[30%] aspect-square rounded-lg bg-cover/40 shadow-sm translate-y-0.5"
                />
                <span
                  v-else-if="option.value === 'foliaPendolo'"
                  class="absolute left-[12%] top-1/2 -translate-y-1/2 w-[32%] aspect-square rounded-full border-2 border-dashed border-cover/60 flex items-center justify-center"
                >
                  <span class="w-[65%] aspect-square rounded-full bg-cover/45" />
                </span>
                <span
                  v-else-if="option.value === 'foliaNebbia'"
                  class="absolute inset-y-[16%] left-[10%] w-[34%] rounded-lg bg-cover/20 border border-cover/30 backdrop-blur-xs"
                />
                <span
                  v-else-if="option.value === 'foliaDiorama'"
                  class="absolute left-[13%] top-1/2 -translate-y-1/2 w-[28%] aspect-square rounded-md bg-cover/50 -rotate-6 shadow-md"
                />
                <span
                  v-if="!['foliaStage', 'foliaCinema'].includes(option.value)"
                  class="absolute right-[10%] top-1/2 -translate-y-1/2 flex flex-col gap-1"
                  :class="option.value === 'fullLyric' ? 'left-[10%]' : 'w-[36%]'"
                >
                  <span class="h-1 w-[70%] rounded-full bg-cover/30" />
                  <span class="h-1 w-full rounded-full bg-cover/70" />
                  <span class="h-1 w-[85%] rounded-full bg-cover/30" />
                </span>
              </div>
              <span class="text-xs leading-none">{{ t(option.labelKey) }}</span>
            </div>
          </div>
        </div>
      </SPopover>
      <SButton type="cover" variant="ghost" circle :size="40" @click="toggleFullscreen">
        <template #icon>
          <IconLucideMinimize v-if="isFullscreen" />
          <IconLucideMaximize v-else />
        </template>
      </SButton>
      <WindowControls cover />
    </div>
  </div>
</template>

<style scoped>
.layout-preview-cover {
  mask-image: linear-gradient(to right, #000 40%, transparent);
}
</style>
