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
import { computed, onMounted, onUnmounted, ref, shallowRef } from "vue"
import PixelCanvas from "@/components/canvas/PixelCanvas.vue"
import { demoDrawings } from "@/data/demoDrawings"
import { christmasDrawings } from "@/data/christmasDrawings"

const REVEAL_MS = 15000
const HOLD_MS = 2500
const ROUND_MS = REVEAL_MS + HOLD_MS
const TICK_MS = 250
const DECEMBER = 11 // getMonth() zählt ab 0

const mounted = ref(false)
const reducedMotion = ref(false)
const isHidden = ref(false)
const round = ref(0)
const drawings = shallowRef(demoDrawings)

const current = computed(() => drawings.value[round.value % drawings.value.length])

let elapsed = 0
let intervalId: number | undefined

const onVisibility = () => {
  isHidden.value = document.hidden
}

onMounted(() => {
  // Erst im Browser prüfen, sonst zählt beim Prerendering das Build-Datum
  if (new Date().getMonth() === DECEMBER) {
    drawings.value = christmasDrawings
  }

  round.value = Math.floor(Math.random() * drawings.value.length)
  reducedMotion.value = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  isHidden.value = document.hidden
  document.addEventListener("visibilitychange", onVisibility)
  mounted.value = true

  if (reducedMotion.value) return
  intervalId = window.setInterval(() => {
    if (isHidden.value) return
    elapsed += TICK_MS
    if (elapsed >= ROUND_MS) {
      elapsed = 0
      round.value += 1
    }
  }, TICK_MS)
})

onUnmounted(() => {
  document.removeEventListener("visibilitychange", onVisibility)
  if (intervalId) window.clearInterval(intervalId)
})
</script>

<style scoped>
.play-demo {
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  width: var(--demo-size, 96px);
  display: flex;
  flex-direction: column;
  gap: 6px;
  pointer-events: none;
  overflow: hidden;
  box-sizing: border-box;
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
  background: none;
}

.play-demo :deep(canvas) {
  display: block;
  width: 100%;
  height: auto;
}
</style>