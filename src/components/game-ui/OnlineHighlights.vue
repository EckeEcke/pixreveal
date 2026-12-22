<template>
  <section v-if="currentHighlight" class="online-highlights" aria-label="Game highlights" @mouseenter="isHovered = true" @mouseleave="isHovered = false" @focusin="hasFocus = true" @focusout="handleFocusOut">
    <header class="highlights-head">
      <h2 class="section-title">HIGHLIGHTS</h2>
      <nav v-if="highlights.length > 1" class="highlight-navigation" aria-label="Highlight navigation">
        <button type="button" class="highlight-arrow" aria-label="Previous highlight" @click="select(activeIndex - 1)">
          <Icon icon="pixel:angle-left-solid" />
        </button>
        <span class="highlight-count">{{ activeIndex + 1 }} / {{ highlights.length }}</span>
        <button type="button" class="highlight-arrow" aria-label="Next highlight" @click="select(activeIndex + 1)">
          <Icon icon="pixel:angle-right-solid" />
        </button>
      </nav>
    </header>
    <article class="highlight-card">
      <Transition name="highlight-fade" mode="out-in">
        <div :key="currentHighlight.key" class="highlight-content">
          <div v-if="!isGroupHighlight" class="highlight-head">
            <div class="mini-avatar" :class="currentHighlight.avatarEffect" :style="getAvatarStyle(currentHighlight.avatarIndex, currentHighlight.avatarSpriteSheet)" aria-hidden="true" />
            <span class="player-name" :class="currentHighlight.nameEffect ? 'name-effect-' + currentHighlight.nameEffect : undefined">{{ currentHighlight.username }}</span>
          </div>
          <div class="highlight-image">
            <PixelCanvas
              :pixel-array="currentHighlight.highlight.pixels"
              :resolution="currentHighlight.highlight.pixels.length"
              :is-revealing="false"
              :is-status-icon="false"
              :mute-sound="true"
            />
          </div>
          <div class="highlight-copy">
            <h3>{{ currentHighlight.title }}</h3>
            <p class="answer-line" :class="currentHighlight.highlight.isCorrect ? 'answer-correct' : 'answer-wrong'">
              <Icon :icon="currentHighlight.highlight.isCorrect ? 'pixel:check' : 'pixel:window-close-solid'" aria-hidden="true" />
              <span>{{ currentHighlight.highlight.givenAnswer }}</span>
              <span class="sr-only">{{ currentHighlight.highlight.isCorrect ? 'Correct' : 'Incorrect' }}</span>
            </p>
          </div>
          <p class="message">{{ currentHighlight.message }}</p>
          <ul class="highlight-facts">
            <li>Round {{ currentHighlight.highlight.roundIndex + 1 }}</li>
            <li v-if="currentHighlight.roundResult && !isGroupHighlight">
              {{ currentHighlight.roundResult.correct }} / {{ currentHighlight.roundResult.total }} correct
            </li>
            <li>{{ formatTime(currentHighlight.highlight.elapsedMs) }} s</li>
            <li>{{ currentHighlight.highlight.visiblePixelCount }} pixels</li>
          </ul>
        </div>
      </Transition>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { Icon } from "@iconify/vue";
import PixelCanvas from "@/components/canvas/PixelCanvas.vue";
import type { OnlineHighlightSlide } from "@/utils/onlineHighlights";
import { workerClearInterval, workerSetInterval } from "@/services/workerTimers";
import { getAvatarStyle } from "@/utils/avatar";

const props = defineProps<{ highlights: OnlineHighlightSlide[] }>();
const activeIndex = ref(0);
const isHovered = ref(false);
const hasFocus = ref(false);
const isPaused = computed(() => isHovered.value || hasFocus.value);
let intervalId: number | null = null;
let manualMode = false;
const currentHighlight = computed(() => props.highlights[activeIndex.value] ?? null);
// "Everyone got it" / "Everyone missed" are about the whole group, so no single player is shown
const isGroupHighlight = computed(() => /\beveryone\b/i.test(currentHighlight.value?.title ?? ""));
const formatTime = (ms: number) => (ms / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 });
const restartRotation = () => {
  workerClearInterval(intervalId);
  if (manualMode) {
    intervalId = null;
    return;
  }
  intervalId = props.highlights.length > 1 ? workerSetInterval(() => {
    if (!isPaused.value && props.highlights.length > 1) activeIndex.value = (activeIndex.value + 1) % props.highlights.length;
  }, 12000) : null;
};
const select = (index: number) => {
  if (props.highlights.length === 0) return;
  activeIndex.value = (index + props.highlights.length) % props.highlights.length;
  // Once someone navigates by hand, stop auto-rotating so the text stays put
  manualMode = true;
  restartRotation();
};
const handleFocusOut = (event: FocusEvent) => {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) hasFocus.value = false;
};
watch(() => props.highlights.length, (length) => {
  if (activeIndex.value >= length) activeIndex.value = 0;
  restartRotation();
});
onMounted(restartRotation);
onBeforeUnmount(() => workerClearInterval(intervalId));
</script>

<style scoped>
.online-highlights { width: 100%; min-width: 0; }

.highlight-card {
  position: relative;
  container-type: inline-size;
  text-align: left;
}

/* Narrow: header, picture + story, facts underneath */
.highlight-content {
  display: grid;
  grid-template-columns: minmax(96px, 32%) minmax(0, 1fr);
  gap: 12px 16px;
}

.highlight-head {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.mini-avatar { width: 24px; height: 24px; flex-shrink: 0; border-radius: 3px; }
.player-name {
  min-width: 0;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.75);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.highlight-image { min-width: 0; align-self: start; aspect-ratio: 1; }
.highlight-image :deep(.canvas-wrapper), .highlight-image :deep(canvas) { display: block; width: 100%; height: 100%; }

.highlight-copy { min-width: 0; }
h3 { margin: 0 0 10px; color: #fff; font-size: 17px; line-height: 1.3; overflow-wrap: anywhere; text-shadow: none; }
.answer-line { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 14px; font-weight: 700; text-transform: uppercase; }
.answer-line svg { flex-shrink: 0; }
.answer-line span { overflow-wrap: anywhere; }
.answer-correct { color: var(--neon-success); }
.answer-wrong { color: var(--neon-error); }
.message { grid-column: 1 / -1; margin: 0; font-size: 13px; line-height: 1.5; color: rgba(255, 255, 255, 0.7); }

.highlight-facts {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.highlight-facts li {
  padding: 6px 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.75);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
}

/* Title on the left, navigation on the right, one row */
.highlights-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 36px; margin-bottom: 12px; }
.section-title {
  margin: 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 26px;
  font-weight: 800;
  letter-spacing: 0.08em;
  line-height: 1.4;
  text-align: left;
  text-shadow: none;
  text-transform: uppercase;
}
.highlight-navigation {
  display: flex;
  align-items: center;
  gap: 8px;
}
.highlight-arrow {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: 2px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: transparent;
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}
.highlight-arrow:hover { border-color: rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.08); }
.highlight-count { min-width: 44px; color: rgba(255, 255, 255, 0.6); font-size: 11px; font-variant-numeric: tabular-nums; text-align: center; }
button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

.highlight-fade-enter-active, .highlight-fade-leave-active { transition: opacity 150ms ease; }
.highlight-fade-enter-from, .highlight-fade-leave-to { opacity: 0; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* Wide card: picture left, story + facts right, facts directly under the comment */
@container (min-width: 400px) {
  .highlight-content {
    grid-template-columns: minmax(140px, 40%) minmax(0, 1fr);
    grid-template-rows: auto auto auto 1fr;
    gap: 0 24px;
  }
  .highlight-head { margin-bottom: 16px; }
  .highlight-image { grid-row: 2 / span 3; }
  .highlight-copy { grid-row: 2; }
  .message { grid-column: 2; grid-row: 3; margin-top: 8px; font-size: 14px; }
  .highlight-facts { grid-column: 2; grid-row: 4; align-self: start; margin-top: 16px; }
  h3 { font-size: 20px; }
  .answer-line { font-size: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .highlight-fade-enter-active, .highlight-fade-leave-active { transition: none; }
}
</style>