<script setup lang="ts">
import { useWindowControls } from "@/composables/useWindowControls";
import { isMac } from "@/utils/config";

defineProps<{
  collapsed: boolean;
}>();

const router = useRouter();
const { isBorderless } = useWindowControls();
const reserveTrafficLights = computed(() => isMac && isBorderless.value);

const goHome = (): void => {
  router.push("/");
};
</script>

<template>
  <div
    class="flex items-center justify-center shrink-0 px-4 app-drag-region"
    :class="reserveTrafficLights ? 'h-22 pt-7' : 'h-16'"
  >
    <div
      role="link"
      tabindex="0"
      class="app-no-drag inline-flex items-center cursor-pointer transform-gpu transition-transform duration-300 hover:scale-105 active:scale-100"
      @click="goHome"
    >
      <SLogo :size="30" class="shrink-0" />
      <span
        class="text-[22px] text-primary mt-0.5 leading-10 overflow-hidden whitespace-nowrap font-logo transition-[width,opacity,margin] duration-300"
        :class="collapsed ? 'w-0 opacity-0 ml-0' : 'w-[90px] ml-2'"
      >
        SPlayer
      </span>
    </div>
  </div>
</template>
