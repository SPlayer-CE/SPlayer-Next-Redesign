<script setup lang="ts">
import { useTogetherPresence } from "@/composables/useTogetherPresence";
defineProps<{ visible: boolean; compact?: boolean }>();
const { joined, participants, caption } = useTogetherPresence();
</script>
<template>
  <div
    class="together-audience"
    :class="{ 'together-audience--compact': compact }"
    :aria-hidden="!visible"
  >
    <TogetherAvatars
      :participants="participants"
      :joined="joined"
      layout="full"
      :visible="visible"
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
