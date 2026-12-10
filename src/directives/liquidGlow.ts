import type { Directive } from "vue";

interface GlowState {
  onMove: (e: PointerEvent) => void;
  onLeave: () => void;
}

const glowStates = new WeakMap<HTMLElement, GlowState>();

/**
 * 液态玻璃交互光晕指令
 * 仅在指针移动时更新 CSS 变量 --lg-mx / --lg-my，不常驻动画帧
 */
export const vLiquidGlow: Directive<HTMLElement, boolean | undefined> = {
  mounted(el, binding) {
    if (binding.value === false) return;

    const onMove = (e: PointerEvent): void => {
      if (document.documentElement.hasAttribute("data-reduced-motion")) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty("--lg-mx", `${x.toFixed(1)}%`);
      el.style.setProperty("--lg-my", `${y.toFixed(1)}%`);
      el.style.setProperty("--lg-glow-opacity", "1");
    };

    const onLeave = (): void => {
      el.style.setProperty("--lg-glow-opacity", "0");
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    glowStates.set(el, { onMove, onLeave });
  },

  unmounted(el) {
    const state = glowStates.get(el);
    if (!state) return;
    el.removeEventListener("pointermove", state.onMove);
    el.removeEventListener("pointerleave", state.onLeave);
    glowStates.delete(el);
  },
};
