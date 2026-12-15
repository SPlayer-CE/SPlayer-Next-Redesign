<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 30 });
</script>

<template>
  <img
    src="/icons/logo.svg"
    alt="SPlayer Next Redesign"
    :style="{ width: `${size}px`, height: `${size}px` }"
    class="block shrink-0 select-none"
    draggable="false"
  />
</template>
