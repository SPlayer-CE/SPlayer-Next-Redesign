<script setup lang="ts">
import type { Component } from "vue";
import { usePopupZIndex } from "@/composables/useZIndex";

export interface DropdownMenuItem {
  /** 唯一标识 */
  key: string;
  /** 显示文本 */
  label: string;
  /** 图标组件 */
  icon?: Component;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否显示 */
  show?: boolean;
  /** 分割线：在此项上方显示分割线 */
  separator?: boolean;
  /** 子菜单 */
  children?: DropdownMenuItem[];
}

const props = withDefaults(
  defineProps<{
    /** 菜单项列表 */
    items: DropdownMenuItem[];
    /** 弹出位置 */
    side?: "top" | "right" | "bottom" | "left";
    /** 对齐方式 */
    align?: "start" | "center" | "end";
    /** 与触发元素的距离（px） */
    sideOffset?: number;
    /** 封面主题模式 */
    cover?: boolean;
  }>(),
  {
    side: "bottom",
    align: "center",
    sideOffset: 4,
    cover: false,
  },
);

const emit = defineEmits<{
  select: [key: string];
}>();

const { zIndex, onOpenChange } = usePopupZIndex();

/** 显示的项 */
const visibleItems = computed(() =>
  props.items
    .map((item) => {
      if (item.children) {
        return { ...item, children: item.children.filter((child) => child.show !== false) };
      }
      return item;
    })
    .filter((item) => item.show !== false && (item.children?.length ?? 1) > 0),
);

const handleSelect = (item: DropdownMenuItem): void => {
  if (item.disabled) return;
  emit("select", item.key);
};

/** 内容区域样式 */
const contentClass = computed(() =>
  [
    "min-w-44 rounded-3xl p-1.5 text-sm origin-[var(--reka-dropdown-menu-content-transform-origin)] lg-menu-grow",
    props.cover ? "glass-cover" : "lg-menu-surface",
  ].join(" "),
);

/** 菜单项样式 */
const menuItemClass = computed(() =>
  [
    "flex items-center gap-2.5 min-h-9 px-3.5 py-2 rounded-2xl font-medium outline-none select-none cursor-pointer transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] data-[disabled]:opacity-40 data-[disabled]:pointer-events-none",
    props.cover
      ? "text-cover data-[highlighted]:bg-cover/14 data-[highlighted]:shadow-[inset_0_0.5px_0_0_rgb(255_255_255/0.22)] data-[state=open]:bg-cover/14 data-[state=open]:shadow-[inset_0_0.5px_0_0_rgb(255_255_255/0.22)]"
      : "text-on-surface data-[highlighted]:bg-on-surface/10 data-[highlighted]:shadow-[inset_0_0.5px_0_0_var(--lg-specular-top)] data-[state=open]:bg-on-surface/10 data-[state=open]:shadow-[inset_0_0.5px_0_0_var(--lg-specular-top)]",
  ].join(" "),
);
</script>

<template>
  <DropdownMenuRoot @update:open="onOpenChange">
    <DropdownMenuTrigger as="div" class="inline-flex data-[state=open]:scale-105 transition-transform duration-240 ease-[var(--lg-spring)]">
      <slot name="trigger" />
    </DropdownMenuTrigger>

    <DropdownMenuPortal>
      <DropdownMenuContent
        :side="side"
        :align="align"
        :side-offset="sideOffset"
        :avoid-collisions="true"
        :collision-padding="12"
        :style="{ zIndex }"
        :class="contentClass"
      >
        <template v-for="(item, index) in visibleItems" :key="item.key">
          <SDivider v-if="item.separator && index > 0" class="mx-1.5 my-0.5" :cover="cover" />
          <!-- 子菜单 -->
          <DropdownMenuSub v-if="item.children">
            <DropdownMenuSubTrigger :disabled="item.disabled" :class="menuItemClass">
              <component :is="item.icon" v-if="item.icon" class="size-3.5 opacity-60 shrink-0" />
              <span class="flex-1">{{ item.label }}</span>
              <IconLucideChevronRight class="size-3 opacity-40 shrink-0" />
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent
                :side-offset="8"
                :avoid-collisions="true"
                :collision-padding="12"
                :style="{ zIndex }"
                :class="[contentClass, 'max-h-68 overflow-y-auto']"
              >
                <template v-for="(child, childIndex) in item.children" :key="child.key">
                  <SDivider
                    v-if="child.separator && childIndex > 0"
                    class="mx-1.5 my-0.5"
                    :cover="cover"
                  />
                  <DropdownMenuItem
                    v-else
                    :disabled="child.disabled"
                    :class="menuItemClass"
                    @select="handleSelect(child)"
                  >
                    <component
                      :is="child.icon"
                      v-if="child.icon"
                      class="size-3.5 opacity-60 shrink-0"
                    />
                    <span>{{ child.label }}</span>
                  </DropdownMenuItem>
                </template>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
          <!-- 普通菜单项 -->
          <DropdownMenuItem
            v-else
            :disabled="item.disabled"
            :class="menuItemClass"
            @select="handleSelect(item)"
          >
            <component :is="item.icon" v-if="item.icon" class="size-3.5 opacity-60 shrink-0" />
            <span>{{ item.label }}</span>
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
