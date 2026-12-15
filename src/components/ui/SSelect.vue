<script setup lang="ts">
import type { StyleValue } from "vue";
import { vLiquidGlow } from "@/directives/liquidGlow";
import { usePopupZIndex } from "@/composables/useZIndex";

export interface SSelectOption {
  value: string | number | boolean;
  label: string;
  /** 下拉选项分组标题，未提供时保持原有平铺布局。 */
  group?: string;
  /** 单条选项的内联样式 */
  style?: StyleValue;
}

export interface SSelectProps {
  modelValue?: string | number | boolean;
  options?: SSelectOption[];
  disabled?: boolean;
  placeholder?: string;
  /** 全圆角胶囊形 */
  round?: boolean;
}

const props = withDefaults(defineProps<SSelectProps>(), {
  options: () => [],
  disabled: false,
  placeholder: "",
  round: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: string | number | boolean];
}>();

const { zIndex, onOpenChange } = usePopupZIndex();

const selectedLabel = computed(
  () => props.options.find((o) => o.value === props.modelValue)?.label ?? props.placeholder,
);

const groups = computed(() => {
  const result: { label: string; items: SSelectOption[] }[] = [];
  for (const option of props.options) {
    const label = option.group || "";
    const last = result.at(-1);
    if (last?.label === label) last.items.push(option);
    else result.push({ label, items: [option] });
  }
  return result;
});

const handleChange = (val: string) => {
  const opt = props.options.find((o) => String(o.value) === val);
  emit("update:modelValue", opt?.value ?? val);
};
</script>

<template>
  <SelectRoot
    :model-value="String(modelValue)"
    :disabled="disabled"
    @update:model-value="handleChange"
    @update:open="onOpenChange"
  >
    <SelectTrigger
      v-liquid-glow="!disabled"
      class="group lg-glow-surface lg-button-glass lg-spring-press flex w-full items-center justify-between gap-2 h-9 px-3.5 text-sm font-medium text-on-surface bg-white/40 dark:bg-white/8 cursor-pointer outline-none focus-visible:outline-none transition-[transform,background-color,box-shadow,opacity] duration-250 data-[state=open]:scale-[1.015] data-[state=open]:ring-2 data-[state=open]:ring-primary/25 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
      :class="round ? 'rounded-full' : 'rounded-2xl'"
    >
      <SelectValue class="min-w-0 truncate">
        <span class="truncate">{{ selectedLabel }}</span>
      </SelectValue>
      <SelectIcon as-child>
        <IconLucideChevronDown
          class="size-4 text-on-surface-variant/60 shrink-0 transition-transform duration-260 ease-[var(--lg-spring)] group-data-[state=open]:rotate-180"
        />
      </SelectIcon>
    </SelectTrigger>

    <SelectPortal>
      <SelectContent
        position="popper"
        :side-offset="8"
        :collision-padding="12"
        :style="{ zIndex }"
        class="max-h-68 w-[var(--reka-select-trigger-width)] overflow-hidden rounded-3xl glass-elevated p-1.5 origin-top data-[state=open]:animate-select-in data-[state=closed]:animate-select-out"
      >
        <SelectViewport class="rounded-[18px]">
          <SelectGroup v-for="(group, index) in groups" :key="index">
            <SelectLabel v-if="group.label" class="px-3.5 pt-2 pb-1 text-xs font-medium text-on-surface-variant/70">
              {{ group.label }}
            </SelectLabel>
            <SelectItem
              v-for="opt in group.items"
              :key="String(opt.value)"
              :value="String(opt.value)"
              :title="opt.label"
              :style="opt.style"
              class="relative flex items-center h-9 px-3.5 pr-9 text-sm rounded-2xl cursor-pointer outline-none select-none focus-visible:outline-none transition-[background-color,box-shadow,color,transform] duration-150 active:scale-[0.98] data-[highlighted]:bg-on-surface/10 data-[highlighted]:shadow-[inset_0_0.5px_0_0_var(--lg-specular-top)]"
              :class="opt.value === modelValue ? 'text-primary font-semibold' : 'text-on-surface font-medium'"
            >
              <SelectItemText class="truncate">{{ opt.label }}</SelectItemText>
              <SelectItemIndicator class="absolute right-3">
                <IconLucideCheck class="size-4 text-primary" />
              </SelectItemIndicator>
            </SelectItem>
          </SelectGroup>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
