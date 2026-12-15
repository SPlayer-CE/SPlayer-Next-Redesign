<script setup lang="ts">
import { useTogetherPresence } from "@/composables/useTogetherPresence";
import { fullPlayerContextKey } from "@/components/player/FullPlayer/context";

const props = defineProps<{ visible: boolean; compact?: boolean; autoHide?: boolean }>();
const { joined, participants, caption } = useTogetherPresence();
const fullPlayerCtx = inject(fullPlayerContextKey, null);
const isHiddenByImmersive = computed(() =>
  Boolean(props.autoHide && fullPlayerCtx?.immersive.value),
);
</script>

<template>
  <div
    class="together-audience transition-opacity duration-400"
    :class="[
      { 'together-audience--compact': compact },
      isHiddenByImmersive ? 'opacity-0 pointer-events-none' : 'opacity-100',
    ]"
    :aria-hidden="!visible || isHiddenByImmersive"
    @mouseenter="fullPlayerCtx?.onBarEnter()"
    @mouseleave="fullPlayerCtx?.onBarLeave()"
  >
    <TogetherAvatars
      :participants="participants"
      :joined="joined"
      layout="full"
      :visible="visible && !isHiddenByImmersive"
    />
    <p :class="compact ? 'mt-1.5 text-xs' : 'mt-3 text-sm'" class="text-center text-cover/60">
      {{ caption }}
    </p>
  </div>
</template>

<style scoped>
.together-audience {
  --together-avatar-size: clamp(48px, 9vh, 80px);
}
.together-audience--compact {
  --together-avatar-size: clamp(36px, 6vh, 56px);
}
</style>
