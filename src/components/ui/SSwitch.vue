<script setup lang="ts">
export interface SSwitchProps {
  modelValue?: boolean;
  disabled?: boolean;
  /** 是否为圆形（默认圆形，false 为圆角矩形） */
  round?: boolean;
}

withDefaults(defineProps<SSwitchProps>(), {
  modelValue: false,
  disabled: false,
  round: true,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();
</script>

<template>
  <SwitchRoot
    :model-value="modelValue"
    :disabled="disabled"
    class="group relative inline-flex items-center w-10.5 h-6 shrink-0 border border-solid p-0 cursor-pointer outline-none backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
    :class="[
      modelValue
        ? 'bg-primary/85 border-white/30 shadow-[inset_0_1px_1px_rgb(255_255_255/0.35),0_2px_8px_rgb(var(--s-primary)/0.3)] hover:bg-primary/95'
        : 'bg-on-surface/14 border-on-surface/12 shadow-[inset_0_1px_2px_rgb(0_0_0/0.12)] hover:bg-on-surface/22',
      round ? 'rounded-full' : 'rounded-lg',
    ]"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <SwitchThumb
      class="block h-4.5 w-4.5 bg-white pointer-events-none shadow-[0_2px_6px_rgb(0_0_0/0.22),inset_0_1px_0.5px_rgb(255_255_255/0.9)] transition-[transform,width] duration-320 ease-[var(--lg-spring)] group-active:w-5.5"
      :class="[
        modelValue ? 'translate-x-5 group-active:translate-x-4' : 'translate-x-0.5',
        round ? 'rounded-full' : 'rounded-md',
      ]"
    />
  </SwitchRoot>
</template>
