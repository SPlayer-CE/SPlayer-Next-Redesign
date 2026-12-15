<script setup lang="ts">
import type { SSelectOption } from "./SSelect.vue";
import { usePopupZIndex } from "@/composables/useZIndex";

export interface SPopselectProps {
  modelValue?: string | number | boolean;
  options?: SSelectOption[];
  disabled?: boolean;
  /** 弹出位置 */
  side?: "top" | "right" | "bottom" | "left";
  /** 对齐方式 */
  align?: "start" | "center" | "end";
  /** 与触发元素的距离（px） */
  sideOffset?: number;
  /** 封面主题模式 */
  cover?: boolean;
  /** 面板最小宽度（px），默认 120 */
  minWidth?: number;
}

const props = withDefaults(defineProps<SPopselectProps>(), {
  options: () => [],
  disabled: false,
  side: "bottom",
  align: "center",
  sideOffset: 6,
  cover: false,
  minWidth: 120,
});

const emit = defineEmits<{
  "update:modelValue": [value: string | number | boolean];
  "update:open": [value: boolean];
}>();

const { zIndex, onOpenChange } = usePopupZIndex();

const handleOpenChange = (open: boolean): void => {
  onOpenChange(open);
  emit("update:open", open);
};

const selectedOption = computed(() => props.options.find((o) => o.value === props.modelValue));

const handleChange = (val: string): void => {
  const opt = props.options.find((o) => String(o.value) === val);
  emit("update:modelValue", opt?.value ?? val);
};
</script>

<template>
  <SelectRoot
    :model-value="String(modelValue)"
    :disabled="disabled"
    @update:model-value="handleChange"
    @update:open="handleOpenChange"
  >
    <SelectTrigger as-child :disabled="disabled">
      <slot name="trigger" :selected="selectedOption">
        <span class="inline-flex items-center text-sm text-on-surface-variant cursor-pointer">
          {{ selectedOption?.label ?? "" }}
        </span>
      </slot>
    </SelectTrigger>

    <SelectPortal>
      <SelectContent
        position="popper"
        :side="side"
        :align="align"
        :side-offset="sideOffset"
        :collision-padding="12"
        :style="{ minWidth: `${minWidth}px`, zIndex }"
        :class="[
          'rounded-3xl p-1.5 text-sm data-[state=open]:animate-popover-in data-[state=closed]:animate-popover-out',
          cover ? 'glass-cover' : 'glass-elevated',
        ]"
      >
        <slot name="header" />
        <SelectViewport class="max-h-64 rounded-[18px]">
          <SelectItem
            v-for="opt in options"
            :key="String(opt.value)"
            :value="String(opt.value)"
            :title="opt.label"
            :class="[
              'relative flex items-center h-9 px-3.5 pr-8 rounded-2xl font-medium cursor-pointer outline-none select-none focus-visible:outline-none transition-[background-color,box-shadow,color,transform] duration-150 active:scale-[0.98]',
              cover
                ? 'data-[highlighted]:bg-white/12 data-[highlighted]:shadow-[inset_0_0.5px_0_0_rgb(255_255_255/0.22)]'
                : 'data-[highlighted]:bg-on-surface/10 data-[highlighted]:shadow-[inset_0_0.5px_0_0_var(--lg-specular-top)]',
              opt.value === modelValue
                ? cover
                  ? 'text-cover font-semibold'
                  : 'text-primary font-semibold'
                : cover
                  ? 'text-cover/85'
                  : 'text-on-surface',
            ]"
          >
            <SelectItemText class="flex-1 truncate">{{ opt.label }}</SelectItemText>
            <SelectItemIndicator class="absolute right-2.5">
              <IconLucideCheck class="size-3.5" :class="cover ? 'text-cover' : 'text-primary'" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
