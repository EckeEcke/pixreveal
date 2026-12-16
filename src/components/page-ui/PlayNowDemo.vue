<template>
  <div class="play-demo" aria-hidden="true">
    <PixelCanvas
      v-if="mounted"
      :pixel-array="current?.data"
      :resolution="16"
      :is-revealing="!reducedMotion"
      :reveal-seed="`demo-${round}`"
      :pause-reveal="isHidden"
      :mute-sound="true"
    />
    <div v-else class="demo-placeholder"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import PixelCanvas from "@/components/canvas/PixelCanvas.vue";
import { demoDrawings } from "@/data/demoDrawings";

// PixelCanvas reveals over (timerDuration * 1000 - 2000) ms
const REVEAL_MS = 15000;
const HOLD_MS = 2500;
const TIMER_DURATION_S = REVEAL_MS / 1000 + 2;
const ROUND_MS = REVEAL_MS + HOLD_MS;
const TICK_MS = 250;

const mounted = ref(false);
const reducedMotion = ref(false);
const isHidden = ref(false);
const round = ref(0);

const current = computed(() => demoDrawings[round.value % demoDrawings.length]);

let elapsed = 0;
let intervalId: number | undefined;

const onVisibility = () => {
  isHidden.value = document.hidden;
};

onMounted(() => {
  // Client only: random start would cause a hydration mismatch if this ever gets prerendered
  round.value = Math.floor(Math.random() * demoDrawings.length);
  reducedMotion.value = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  isHidden.value = document.hidden;
  document.addEventListener("visibilitychange", onVisibility);
  mounted.value = true;

  if (reducedMotion.value) return;
  // Count only while the tab is visible, so the round does not skip ahead in the background
  intervalId = window.setInterval(() => {
    if (isHidden.value) return;
    elapsed += TICK_MS;
    if (elapsed >= ROUND_MS) {
      elapsed = 0;
      round.value += 1;
    }
  }, TICK_MS);
});

onUnmounted(() => {
  document.removeEventListener("visibilitychange", onVisibility);
  if (intervalId) window.clearInterval(intervalId);
});
</script>

<style scoped>
.play-demo {
  --demo-size: 56px;
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  width: var(--demo-size);
  display: flex;
  flex-direction: column;
  gap: 6px;
  pointer-events: none;
  border: 1px solid var(--primary);
  border-radius: 8px;
  overflow: hidden;
}

.demo-placeholder {
  width: 100%;
  aspect-ratio: 1;
  background: #120f1f;
  border: 2px solid transparent;
  box-sizing: border-box;
}

.play-demo :deep(.canvas-wrapper) {
  width: 100%;
  box-sizing: border-box;
}

.play-demo :deep(canvas) {
  display: block;
  width: 100%;
  height: auto;
}

@media (min-width: 1024px) {
  .play-demo {
    --demo-size: 78px;
  }
}
</style>