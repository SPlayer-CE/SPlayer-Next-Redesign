<script setup lang="ts">
import type { LyricLine, LyricWord } from "lyric-kit";
import type { FoliaLyricStyle } from "@/types/settings";

const props = withDefaults(
  defineProps<{
    /** 歌词行数据数组 */
    lyricLines: LyricLine[];
    /** 初始播放时间（毫秒） */
    initialTime?: number;
    /** 是否正在播放 */
    playing?: boolean;
    /** Folia 歌词动画风格 */
    foliaStyle?: FoliaLyricStyle;
    /** 激活行对齐位置（0~1） */
    alignPosition?: number;
    /** 是否显示翻译 */
    showTranslation?: boolean;
    /** 是否显示音译 */
    showRomanization?: boolean;
    /** 非激活行透明度 */
    inactiveAlpha?: number;
    /** 是否隐藏已播放行 */
    hidePassedLines?: boolean;
    /** 逐行模糊效果 */
    enableBlur?: boolean;
  }>(),
  {
    initialTime: 0,
    playing: false,
    foliaStyle: "classic",
    alignPosition: 0.35,
    showTranslation: true,
    showRomanization: false,
    inactiveAlpha: 0.28,
    hidePassedLines: false,
    enableBlur: false,
  },
);

const emit = defineEmits<{
  (e: "seek", timeMs: number): void;
  (e: "ready"): void;
}>();

const containerRef = ref<HTMLElement | null>(null);
const lineEls = ref<HTMLElement[]>([]);
const currentTimeMs = ref(props.initialTime);
const userScrolling = ref(false);
let scrollResetTimer: ReturnType<typeof setTimeout> | undefined;
let frozen = false;

/** 当前激活行索引 */
const activeIndex = computed(() => {
  const t = currentTimeMs.value;
  const lines = props.lyricLines;
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startTime <= t) active = i;
    else break;
  }
  return active;
});

const activeLine = computed(() =>
  activeIndex.value >= 0 ? props.lyricLines[activeIndex.value] : (props.lyricLines[0] ?? null),
);
const prevLine = computed(() =>
  activeIndex.value > 0 ? props.lyricLines[activeIndex.value - 1] : null,
);
const nextLine = computed(() => {
  const idx = activeIndex.value < 0 ? 0 : activeIndex.value + 1;
  return props.lyricLines[idx] ?? null;
});

/** 窗口内邻近行（用于气泡群唱、镜台 3D、时计、回环等） */
const windowLines = computed(() => {
  const idx = Math.max(0, activeIndex.value);
  const start = Math.max(0, idx - 3);
  const end = Math.min(props.lyricLines.length, idx + 4);
  return props.lyricLines.slice(start, end).map((line, offset) => ({
    line,
    index: start + offset,
    rel: start + offset - idx,
  }));
});

/** 列表滚动模式（仅 classic / tilt / monet / still 使用纵向滚动舞台） */
const isScrollListMode = computed(() =>
  ["classic", "tilt", "monet", "still"].includes(props.foliaStyle),
);

/** 滚动到当前激活行 */
const scrollToActive = (instant = false): void => {
  if (!isScrollListMode.value) return;
  const container = containerRef.value;
  const idx = activeIndex.value;
  if (!container || idx < 0 || userScrolling.value) return;
  const targetEl = lineEls.value[idx];
  if (!targetEl) return;
  const targetTop =
    targetEl.offsetTop - container.clientHeight * props.alignPosition + targetEl.clientHeight / 2;
  container.scrollTo({
    top: Math.max(0, targetTop),
    behavior: instant ? "auto" : "smooth",
  });
};

watch(activeIndex, () => {
  if (!frozen) scrollToActive(false);
});

watch(
  () => [props.lyricLines, props.foliaStyle],
  () => {
    nextTick(() => scrollToActive(true));
  },
);

const onUserScroll = (): void => {
  userScrolling.value = true;
  if (scrollResetTimer) clearTimeout(scrollResetTimer);
  scrollResetTimer = setTimeout(() => {
    userScrolling.value = false;
    scrollToActive(false);
  }, 4000);
};

/** 计算单个词元的高亮进度（0~1） */
const wordProgress = (word: LyricWord): number => {
  const t = currentTimeMs.value;
  if (t <= word.startTime) return 0;
  if (t >= word.endTime || word.endTime <= word.startTime) return 1;
  return (t - word.startTime) / (word.endTime - word.startTime);
};

/** 拼接整行纯文本 */
const lineText = (line: LyricLine | null): string =>
  line ? line.words.map((w) => w.word).join("") : "";

/** 凝彩拼贴配色与倾角 */
const temperaTagStyle = (wi: number) => {
  const hues = [345, 22, 162, 205, 268];
  const hue = hues[wi % hues.length];
  const rot = ((wi % 3) - 1) * 2.2;
  return {
    "--t-hue": hue,
    transform: `rotate(${rot}deg)`,
  };
};

/** 列表模式单行动态样式 */
const getListLineStyle = (index: number) => {
  const idx = activeIndex.value < 0 ? 0 : activeIndex.value;
  const dist = index - idx;
  const absDist = Math.abs(dist);
  const isActive = dist === 0;
  const blurPx = props.enableBlur && !isActive ? Math.min(4, absDist * 0.9) : 0;
  const opacity = isActive
    ? 1
    : props.hidePassedLines && dist < 0
      ? 0
      : Math.max(props.inactiveAlpha * (1 - absDist * 0.08), 0.12);

  return {
    opacity,
    filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
  };
};

const setCurrentTime = (time: number, isSeeking = false): void => {
  currentTimeMs.value = time;
  if (isSeeking) nextTick(() => scrollToActive(true));
};

const freeze = (): void => {
  frozen = true;
};

const resume = (): void => {
  frozen = false;
  scrollToActive(true);
};

onMounted(() => {
  nextTick(() => {
    scrollToActive(true);
    emit("ready");
  });
});

onBeforeUnmount(() => {
  if (scrollResetTimer) clearTimeout(scrollResetTimer);
});

defineExpose({
  setCurrentTime,
  freeze,
  resume,
});
</script>

<template>
  <!-- 1. 商籁（Sonnet）：诗行分镜舞台，居大字主句 + 上下诗意留白与预告 -->
  <div
    v-if="foliaStyle === 'sonnet'"
    class="relative flex h-full w-full flex-col items-center justify-center px-8 text-center select-none"
  >
    <div
      v-if="prevLine"
      class="mb-6 max-w-3xl cursor-pointer text-base font-medium text-cover/35 transition-all duration-500 hover:text-cover/60"
      @click="emit('seek', prevLine.startTime)"
    >
      {{ lineText(prevLine) }}
    </div>
    <div
      v-if="activeLine"
      :key="activeIndex"
      class="sonnet-hero max-w-4xl border-y border-cover/20 py-8 px-6"
    >
      <div class="text-[clamp(30px,5.2vh,56px)] font-bold leading-[1.3] tracking-wide text-cover">
        <span
          v-for="(word, wi) in activeLine.words"
          :key="wi"
          class="folia-word inline-block whitespace-pre-wrap"
          :style="{ '--wp': wordProgress(word) }"
        >
          {{ word.word }}
        </span>
      </div>
      <div
        v-if="showTranslation && activeLine.translatedLyric"
        class="mt-4 text-lg font-medium text-cover/75"
      >
        {{ activeLine.translatedLyric }}
      </div>
    </div>
    <div
      v-if="nextLine"
      class="mt-6 max-w-3xl cursor-pointer text-base font-medium text-cover/40 transition-all duration-500 hover:text-cover/70"
      @click="emit('seek', nextLine.startTime)"
    >
      {{ lineText(nextLine) }}
    </div>
  </div>

  <!-- 2. 凝彩（Tempera）：拼贴画报词卡排版 -->
  <div
    v-else-if="foliaStyle === 'tempera'"
    class="relative flex h-full w-full flex-col items-center justify-center px-6 select-none"
  >
    <div
      v-if="activeLine"
      :key="activeIndex"
      class="flex max-w-5xl flex-wrap justify-center gap-3.5"
    >
      <span
        v-for="(word, wi) in activeLine.words"
        :key="wi"
        class="tempera-chip rounded-xl px-4 py-2 text-[clamp(26px,4.4vh,46px)] font-extrabold leading-tight transition-all duration-300"
        :class="wordProgress(word) > 0.05 ? 'tempera-chip--lit' : ''"
        :style="temperaTagStyle(wi)"
      >
        {{ word.word }}
      </span>
    </div>
    <div
      v-if="showTranslation && activeLine?.translatedLyric"
      class="mt-8 rounded-full bg-black/35 px-5 py-1.5 text-base font-medium text-white/90 backdrop-blur-md"
    >
      {{ activeLine.translatedLyric }}
    </div>
  </div>

  <!-- 3. 绘光（Lumiere）：舞台体积光束聚焦单句 PV -->
  <div
    v-else-if="foliaStyle === 'lumiere'"
    class="relative flex h-full w-full flex-col items-start justify-center px-12 sm:px-24 select-none"
  >
    <div v-if="activeLine" :key="activeIndex" class="lumiere-beam-box max-w-4xl">
      <div class="text-[clamp(32px,5.6vh,62px)] font-black leading-[1.25] tracking-tight">
        <span
          v-for="(word, wi) in activeLine.words"
          :key="wi"
          class="inline-block whitespace-pre-wrap transition-all duration-300"
          :class="
            wordProgress(word) > 0.05
              ? 'text-white drop-shadow-[0_0_24px_rgba(255,255,255,0.8)] scale-[1.03]'
              : 'text-cover/25'
          "
        >
          {{ word.word }}
        </span>
      </div>
      <div
        v-if="showTranslation && activeLine.translatedLyric"
        class="mt-4 text-lg font-medium text-cover/70"
      >
        {{ activeLine.translatedLyric }}
      </div>
    </div>
    <div
      v-if="nextLine"
      class="mt-10 cursor-pointer text-base text-cover/28 hover:text-cover/55 transition-colors"
      @click="emit('seek', nextLine.startTime)"
    >
      → {{ lineText(nextLine) }}
    </div>
  </div>

  <!-- 4. 群唱（Cappella）：左右交替聊天气泡舞台 -->
  <div
    v-else-if="foliaStyle === 'cappella'"
    class="relative flex h-full w-full flex-col justify-center gap-4 px-8 sm:px-20 select-none overflow-hidden"
  >
    <div
      v-for="item in windowLines"
      :key="`${item.index}-${item.line.startTime}`"
      class="flex items-end gap-3 transition-all duration-500"
      :class="[
        item.index % 2 === 1 || item.line.isDuet ? 'self-end flex-row-reverse' : 'self-start',
        item.rel === 0 ? 'scale-100 opacity-100' : 'scale-90 opacity-45',
      ]"
      @click="emit('seek', item.line.startTime)"
    >
      <div
        class="flex size-9 shrink-0 items-center justify-center rounded-full border border-cover/25 bg-cover/15 text-xs font-bold text-cover"
      >
        {{ item.index % 2 === 1 || item.line.isDuet ? "B" : "A" }}
      </div>
      <div
        class="max-w-xl cursor-pointer rounded-2xl border px-4 py-2.5 backdrop-blur-md transition-all"
        :class="
          item.rel === 0
            ? 'border-cover/35 bg-cover/20 text-cover shadow-lg'
            : 'border-cover/10 bg-cover/8 text-cover/70'
        "
      >
        <div class="text-[clamp(17px,2.4vh,24px)] font-semibold leading-snug">
          {{ lineText(item.line) }}
        </div>
        <div v-if="showTranslation && item.line.translatedLyric" class="mt-1 text-xs text-cover/70">
          {{ item.line.translatedLyric }}
        </div>
      </div>
    </div>
  </div>

  <!-- 5. 回环（Claddagh）：中心同心圆环旋转排列 -->
  <div
    v-else-if="foliaStyle === 'claddagh'"
    class="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
  >
    <div class="relative flex h-[56vh] w-[min(86vw,900px)] items-center justify-center">
      <div
        v-for="item in windowLines"
        :key="`${item.index}-${item.line.startTime}`"
        class="absolute w-full max-w-2xl cursor-pointer text-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :style="{
          transform: `translate(${Math.sin(item.rel * 0.65) * 90}px, ${item.rel * 68}px) scale(${1 - Math.abs(item.rel) * 0.14})`,
          opacity: item.rel === 0 ? 1 : Math.max(0.15, 0.55 - Math.abs(item.rel) * 0.15),
        }"
        @click="emit('seek', item.line.startTime)"
      >
        <div
          class="font-bold tracking-tight text-cover"
          :class="
            item.rel === 0 ? 'text-[clamp(28px,4.6vh,48px)]' : 'text-[clamp(18px,2.5vh,26px)]'
          "
        >
          {{ lineText(item.line) }}
        </div>
        <div
          v-if="item.rel === 0 && showTranslation && item.line.translatedLyric"
          class="mt-2 text-base text-cover/75"
        >
          {{ item.line.translatedLyric }}
        </div>
      </div>
    </div>
  </div>

  <!-- 6. 时计（Pendolo）：精密钟表齿轮与放射刻度舞台 -->
  <div
    v-else-if="foliaStyle === 'pendolo'"
    class="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
  >
    <!-- 机械钟表盘背景 SVG -->
    <svg
      viewBox="0 0 400 400"
      class="pointer-events-none absolute size-[min(72vh,72vw)] opacity-25 transition-transform duration-700"
      :style="{ transform: `rotate(${(activeIndex * 18) % 360}deg)` }"
    >
      <circle
        cx="200"
        cy="200"
        r="180"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-dasharray="3 9"
      />
      <circle
        cx="200"
        cy="200"
        r="130"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-dasharray="14 8"
      />
      <line x1="200" y1="200" x2="200" y2="38" stroke="currentColor" stroke-width="2" />
    </svg>
    <div class="relative z-10 flex flex-col items-center gap-4 text-center max-w-3xl px-6">
      <div
        v-for="item in windowLines"
        :key="`${item.index}-${item.line.startTime}`"
        class="cursor-pointer transition-all duration-500"
        :style="{
          transform: `rotate(${item.rel * -3.5}deg) translateX(${item.rel * 22}px)`,
          opacity: item.rel === 0 ? 1 : Math.max(0.18, 0.5 - Math.abs(item.rel) * 0.12),
        }"
        @click="emit('seek', item.line.startTime)"
      >
        <div
          class="font-bold text-cover"
          :class="item.rel === 0 ? 'text-[clamp(28px,4.5vh,48px)]' : 'text-lg'"
        >
          {{ lineText(item.line) }}
        </div>
        <div
          v-if="item.rel === 0 && showTranslation && item.line.translatedLyric"
          class="mt-1.5 text-base text-cover/75"
        >
          {{ item.line.translatedLyric }}
        </div>
      </div>
    </div>
  </div>

  <!-- 7. 镜台（Diorama）：3D 透视景深分层卡片 -->
  <div
    v-else-if="foliaStyle === 'diorama'"
    class="diorama-perspective relative flex h-full w-full items-center justify-center overflow-hidden select-none"
  >
    <div
      class="diorama-world relative flex w-full max-w-4xl flex-col items-center justify-center gap-5 px-6"
    >
      <div
        v-for="item in windowLines"
        :key="`${item.index}-${item.line.startTime}`"
        class="cursor-pointer rounded-2xl border px-6 py-3 backdrop-blur-md transition-all duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :class="
          item.rel === 0
            ? 'border-cover/35 bg-cover/18 shadow-[0_24px_50px_rgba(0,0,0,0.35)]'
            : 'border-cover/10 bg-cover/5'
        "
        :style="{
          transform: `translateZ(${-Math.abs(item.rel) * 90}px) rotateY(${item.rel === 0 ? 0 : item.rel * 6}deg)`,
          opacity: item.rel === 0 ? 1 : Math.max(0.18, 0.55 - Math.abs(item.rel) * 0.14),
        }"
        @click="emit('seek', item.line.startTime)"
      >
        <div
          class="font-bold text-cover text-center"
          :class="item.rel === 0 ? 'text-[clamp(26px,4.2vh,44px)]' : 'text-lg'"
        >
          {{ lineText(item.line) }}
        </div>
        <div
          v-if="item.rel === 0 && showTranslation && item.line.translatedLyric"
          class="mt-1.5 text-center text-sm text-cover/75"
        >
          {{ item.line.translatedLyric }}
        </div>
      </div>
    </div>
  </div>

  <!-- 8. 心象 / 浮名 / 云阶 / 雾笺 / 花火：空间碎片与舞台聚焦演出 -->
  <div
    v-else-if="['cadenza', 'fume', 'partita', 'nebbia', 'hanabi'].includes(foliaStyle)"
    class="relative flex h-full w-full flex-col justify-center px-10 sm:px-24 select-none overflow-hidden"
  >
    <div
      v-if="prevLine"
      class="mb-8 max-w-2xl cursor-pointer transition-all duration-700"
      :class="foliaStyle === 'fume' ? 'opacity-20 blur-[1px] -translate-y-2' : 'opacity-30'"
      @click="emit('seek', prevLine.startTime)"
    >
      <div class="text-xl font-medium text-cover">{{ lineText(prevLine) }}</div>
    </div>

    <div
      v-if="activeLine"
      :key="activeIndex"
      class="relative max-w-4xl transition-all duration-500"
      :class="
        foliaStyle === 'partita'
          ? 'self-center rounded-3xl border border-cover/20 bg-cover/10 px-8 py-6 backdrop-blur-xl shadow-2xl'
          : foliaStyle === 'nebbia'
            ? 'self-center text-center'
            : 'self-start'
      "
    >
      <div class="text-[clamp(30px,5.2vh,56px)] font-extrabold leading-[1.3] text-cover">
        <span
          v-for="(word, wi) in activeLine.words"
          :key="wi"
          class="folia-word inline-block whitespace-pre-wrap transition-all duration-300"
          :style="{ '--wp': wordProgress(word) }"
          :class="[
            foliaStyle === 'hanabi' && wordProgress(word) > 0 && wordProgress(word) < 1
              ? 'scale-110 -translate-y-1.5 drop-shadow-[0_0_20px_rgba(255,255,255,0.9)]'
              : '',
            foliaStyle === 'nebbia' && wordProgress(word) > 0.05
              ? 'text-white drop-shadow-[0_0_16px_rgba(255,255,255,0.65)]'
              : '',
          ]"
        >
          {{ word.word }}
        </span>
      </div>
      <div
        v-if="showRomanization && activeLine.romanLyric"
        class="mt-2 text-base font-medium text-cover/60"
      >
        {{ activeLine.romanLyric }}
      </div>
      <div
        v-if="showTranslation && activeLine.translatedLyric"
        class="mt-3 text-lg font-medium text-cover/80"
      >
        {{ activeLine.translatedLyric }}
      </div>
    </div>

    <div
      v-if="nextLine"
      class="mt-8 max-w-2xl cursor-pointer self-end text-right text-lg text-cover/35 hover:text-cover/65 transition-colors"
      @click="emit('seek', nextLine.startTime)"
    >
      {{ lineText(nextLine) }}
    </div>
  </div>

  <!-- 9. 流光 / 倾诉 / 莫奈 / 静止：纵向滚动全屏舞台 -->
  <div
    v-else
    ref="containerRef"
    class="folia-lyrics relative h-full w-full overflow-y-auto px-4 py-[32vh] select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    :class="[`folia-style--${foliaStyle}`]"
    @wheel.passive="onUserScroll"
    @touchmove.passive="onUserScroll"
  >
    <div class="flex flex-col gap-6">
      <div
        v-for="(line, index) in lyricLines"
        :key="`${index}-${line.startTime}`"
        ref="lineEls"
        class="folia-line group cursor-pointer rounded-2xl px-4 py-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :class="[
          index === activeIndex ? 'folia-line--active' : 'folia-line--inactive',
          line.isBG ? 'text-[0.82em] opacity-75' : '',
          line.isDuet ? 'text-right' : '',
        ]"
        :style="getListLineStyle(index)"
        @click="emit('seek', line.startTime)"
      >
        <div
          class="folia-main-text text-[clamp(26px,4.2vh,46px)] font-bold leading-[1.32] tracking-tight text-cover"
        >
          <template v-if="line.words.length > 0">
            <span
              v-for="(word, wi) in line.words"
              :key="wi"
              class="folia-word inline-block whitespace-pre-wrap transition-transform duration-300"
              :style="{
                '--wp': index === activeIndex ? wordProgress(word) : index < activeIndex ? 1 : 0,
              }"
              :class="
                index === activeIndex && wordProgress(word) > 0 && wordProgress(word) < 1
                  ? 'folia-word--singing'
                  : ''
              "
            >
              {{ word.word }}
            </span>
          </template>
          <template v-else>{{ lineText(line) }}</template>
        </div>

        <div
          v-if="showRomanization && line.romanLyric"
          class="mt-1 text-[clamp(13px,1.7vh,18px)] font-medium text-cover/60"
        >
          {{ line.romanLyric }}
        </div>
        <div
          v-if="showTranslation && line.translatedLyric"
          class="mt-1.5 text-[clamp(14px,1.9vh,20px)] font-medium text-cover/75"
        >
          {{ line.translatedLyric }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.folia-lyrics {
  mask-image: linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%);
}

.folia-word {
  color: rgb(var(--s-cover) / calc(0.42 + var(--wp, 0) * 0.58));
}

.tempera-chip {
  background-color: hsla(var(--t-hue), 72%, 44%, 0.28);
  color: rgb(var(--s-cover) / 0.55);
  border: 1px solid hsla(var(--t-hue), 72%, 68%, 0.25);
}

.tempera-chip--lit {
  background-color: hsla(var(--t-hue), 78%, 52%, 0.92);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.65);
  box-shadow: 0 10px 26px hsla(var(--t-hue), 78%, 45%, 0.45);
  transform: scale(1.06) !important;
}

.diorama-perspective {
  perspective: 1100px;
}

.diorama-world {
  transform-style: preserve-3d;
}

.folia-line:hover {
  background-color: rgb(var(--s-cover) / 0.08);
}

.folia-line--active .folia-word--singing {
  transform: translateY(-2px) scale(1.03);
}

.folia-style--classic .folia-line--active {
  transform: scale(1.04);
  transform-origin: left center;
}

.folia-style--monet .folia-line--active {
  text-shadow:
    0 0 18px rgb(var(--s-cover) / 0.45),
    0 0 36px rgb(var(--s-primary) / 0.35);
}

.folia-style--tilt .folia-line {
  transform: rotate(-1.5deg);
  transform-origin: left center;
}
.folia-style--tilt .folia-line--active {
  transform: rotate(0deg) scale(1.04);
}

.folia-style--still .folia-line,
.folia-style--still .folia-word {
  transition: none !important;
  transform: none !important;
}
</style>
