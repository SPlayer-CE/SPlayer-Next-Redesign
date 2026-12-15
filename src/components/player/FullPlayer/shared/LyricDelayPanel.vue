<script setup lang="ts">
import { useMediaStore } from "@/stores/media";
import { useStatusStore } from "@/stores/status";

withDefaults(
  defineProps<{
    /** 是否使用封面主题 */
    cover?: boolean;
  }>(),
  { cover: true },
);

const { t } = useI18n();
const media = useMediaStore();
const status = useStatusStore();

/** 当前曲目歌词偏移（ms） */
const offset = computed<number | null>({
  get: () => status.lyricOffsetMs,
  set: (value) => {
    const id = media.track?.id;
    if (id) void window.api.nowPlaying.setLyricOffset(id, value ?? 0);
  },
});
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <div class="flex items-center justify-between gap-2">
      <span
        class="text-xs font-medium"
        :class="cover ? 'text-cover/80' : 'text-on-surface-variant'"
      >
        {{ t("player.lyricOffset.title") }}
      </span>
      <SButton
        :type="cover ? 'cover' : 'default'"
        variant="ghost"
        size="tiny"
        :disabled="!offset || !media.track"
        @click="offset = 0"
      >
        {{ t("common.reset") }}
      </SButton>
    </div>
    <p v-if="cover" class="m-0 text-xs text-cover/50">{{ t("player.lyricOffset.hint") }}</p>
    <SNumberInput
      v-model="offset"
      :disabled="!media.track"
      :min="-60000"
      :max="60000"
      :step="100"
      :shift-step="10"
      :ctrl-step="1"
      size="small"
      unit="ms"
      placeholder="0"
      update-on="blur"
      :cover="cover"
      class="w-full"
    />
  </div>
</template>
