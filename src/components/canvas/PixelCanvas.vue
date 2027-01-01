<template>
  <div class="canvas-wrapper" ref="wrapper">
    <canvas
      ref="canvasRef"
      :width="internalSize"
      :height="internalSize"
      @mousemove="$emit('mousemove', $event)"
      @touchstart.prevent="$emit('touchstart', $event)"
      @touchmove.prevent="$emit('touchmove', $event)"
    ></canvas>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, watch, onUnmounted } from "vue"
import colorPalette from "../../data/colorPalette"
import { usePlayerStore } from "@/stores/player"
import { useSoundStore } from "@/stores/sound"
import { useConfigStore } from "@/stores/config"
import { useCanvasBase } from "@/composables/useCanvasBase"
import { createPixelReveal } from "@/utils/pixelReveal"
import { createCellSplitReveal, createKaleidoReveal } from "@/utils/cellSplitReveal"

const props = defineProps({
  pixelArray: Array,
  resolution: Number,
  isRevealing: Boolean,
  isStatusIcon: Boolean,
  timerDuration: Number,
  revealSeed: [String, Number],
  pauseReveal: Boolean,
  mousePos: Object,
  isMagnifierMode: Boolean,
  // Bonusrunde im Inspect-Modus: Scanline statt Lupe
  isScanline: Boolean,
  muteSound: Boolean,
  // "pixels" (Standard), "cellSplit" oder "kaleido" (Bonusrunde im Cell Split)
  revealMode: { type: String, default: "pixels" }
})

const getDisplayedPixelArray = () => {
  const rowCount = props.pixelArray?.length || props.resolution || 16
  const columnCount = props.pixelArray?.[0]?.length || rowCount
  const pixels = Array.from({ length: rowCount }, () =>
    Array(columnCount).fill(0),
  )

  // Zellen aus dem Cell-Split-Modus decken mehrere Pixel ab (w/h)
  displayedPixels.value.forEach(({ x, y, val, w = 1, h = 1 }) => {
    for (let row = y; row < y + h; row++) {
      for (let col = x; col < x + w; col++) {
        if (pixels[row]?.[col] !== undefined) pixels[row][col] = val
      }
    }
  })

  return pixels
}

defineEmits(["mousemove", "touchstart", "touchmove"])

const internalSize = 600
const {
  canvasRef,
  getContext,
  calculateGrid,
  setAnimationFrameId,
  getAnimationFrameId,
  stopAnimation
} = useCanvasBase(internalSize)

const soundStore = useSoundStore()
const playerStore = usePlayerStore()

let autoAngle = 0
const offset = 90
let pixelReveal = null
let cellReveal = null

const isPageHidden = ref(document.hidden)
const handleVisibilityChange = () => {
  isPageHidden.value = document.hidden
}

const flatPixelList = ref([])
const displayedPixels = ref([])

const SHINE_DURATION = 500
const shineState = ref(null)

const SHAKE_DURATION = 400
const SHAKE_MAGNITUDE = 6
const shakeState = ref(null)

const POP_DURATION = 350
const popState = ref(null)

const POP_IN_MS = 220
const POP_IN_START_SCALE = 0.6
// Große Blöcke nur leicht und ohne Einblenden, sonst flackert die Teilung
const SPLIT_START_SCALE = 0.85

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)

const animatedPixels = ref([])

// --- Delta-time tracking (fixes ProMotion/120Hz displays running the
// physics drop effect ~2x too fast, since requestAnimationFrame fires
// once per refresh rather than at a fixed 60Hz) ---
let lastFrameTime = null
const REFERENCE_FRAME_MS = 1000 / 60 // physics constants below (gravity, vx/vy/vRot) were tuned assuming 60fps
const MAX_DT = 3 // clamp so a tab switch / stall doesn't cause a huge jump

const getDeltaTime = () => {
  const now = performance.now()
  if (lastFrameTime === null) {
    lastFrameTime = now
    return 1
  }
  const elapsed = now - lastFrameTime
  lastFrameTime = now
  const dt = elapsed / REFERENCE_FRAME_MS
  return Math.min(Math.max(dt, 0), MAX_DT)
}

const updateFlatPixelList = () => {
  const list = []
  if (!props.pixelArray) return
  props.pixelArray.forEach((row, y) => {
    if (Array.isArray(row)) {
      row.forEach((val, x) => {
        if (val !== 0) list.push({ x, y, val })
      })
    }
  })
  flatPixelList.value = list
}

const getAutoMousePos = () => {
  autoAngle += 0.035
  const centerX = internalSize / 2 + offset
  const centerY = internalSize / 2 + offset
  return {
    x: centerX + Math.sin(autoAngle) * 200,
    y: centerY + Math.cos(autoAngle * 0.5) * 200
  }
}

// Sichtbare Höhe der Scanline in Pixelreihen
const SCAN_ROWS = 2

// Vertikale Mitte der Scanline; der Streifen bleibt immer ganz im Canvas
const getScanlineY = (halfHeight) => {
  if (playerStore.isCreatorMode) {
    autoAngle += 0.025
    return internalSize / 2 + Math.sin(autoAngle) * (internalSize / 2 - halfHeight)
  }
  const y = props.mousePos?.y ?? internalSize / 2
  return Math.min(Math.max(y, halfHeight), internalSize - halfHeight)
}

const drawScanline = (ctx, pixels, baseSize, cellSize, gap, now) => {
  const height = cellSize * SCAN_ROWS
  // Auf ganze Reihen einrasten, damit nie zwei halbe Zeilen zu sehen sind
  const rawTop = getScanlineY(height / 2) - height / 2
  const top = Math.round(rawTop / cellSize) * cellSize

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, top, internalSize, height)
  ctx.clip()
  ctx.fillStyle = "rgba(236, 72, 153, 0.08)"
  ctx.fillRect(0, top, internalSize, height)
  drawPixels(ctx, pixels, baseSize, cellSize, gap, now)
  ctx.restore()

  // Ober- und Unterkante im Stil der Lupe
  ctx.save()
  ctx.strokeStyle = "#ec4899"
  ctx.lineWidth = 6
  ctx.shadowColor = "#ec4899"
  ctx.shadowBlur = 10
  ctx.beginPath()
  for (const edge of [top, top + height]) {
    // am Canvasrand nicht abschneiden
    const y = Math.min(Math.max(edge, 3), internalSize - 3)
    ctx.moveTo(0, y)
    ctx.lineTo(internalSize, y)
  }
  ctx.stroke()
  ctx.restore()
}

const updateCellSplit = () => {
  const { cells, changed } = cellReveal.advance(performance.now())
  const now = Date.now()

  displayedPixels.value = cells
    .filter((cell) => cell.val !== 0)
    .map(({ ageMs, ...cell }) => ({ ...cell, createdAt: now - ageMs }))

  return changed
}

const startReveal = () => {
  pixelReveal = null
  cellReveal = null
  animatedPixels.value = []
  updateFlatPixelList()
  displayedPixels.value = []
  lastFrameTime = null

  if (!props.pixelArray || !props.pixelArray[0]) {
    const ctx = getContext()
    ctx?.clearRect(0, 0, internalSize, internalSize)
    return
  }

  const allVisible = [...flatPixelList.value]
  if (!props.isRevealing) {
    displayedPixels.value = allVisible
    if (!getAnimationFrameId()) render()
    return
  }

  const totalDurationMs = props.isStatusIcon ? 500 : (props.timerDuration || 15) * 1000 - 2000
  const now = performance.now()
  if (["cellSplit", "kaleido"].includes(props.revealMode) && !props.isStatusIcon) {
    const createReveal =
      props.revealMode === "kaleido" ? createKaleidoReveal : createCellSplitReveal
    cellReveal = createReveal(props.pixelArray, totalDurationMs, now, props.revealSeed)
    cellReveal.setPaused(!!props.pauseReveal, now)
    updateCellSplit()
  } else {
    pixelReveal = createPixelReveal(allVisible, totalDurationMs, now, props.revealSeed)
    pixelReveal.setPaused(!!props.pauseReveal, now)
  }

  if (!getAnimationFrameId()) render()
}

const preparePhysicsPixels = (type) => {
  const resolution = props.pixelArray?.length || 16
  const { cellSize, gap } = calculateGrid(resolution)

  animatedPixels.value = flatPixelList.value.map((p) => {
    const xPos = p.x * cellSize + gap
    const yPos = p.y * cellSize + gap

    return {
      xPos,
      yPos,
      color: colorPalette[p.val] || "#fff",
      vx: (Math.random() - 0.5) * 6,
      vy: -1 - Math.random() * 3,
      gravity: 0.65,
      rot: 0,
      vRot: (Math.random() - 0.5) * 0.2
    }
  })

  displayedPixels.value = []
}

const triggerCorrectAnswer = () => {
  pixelReveal = null
  cellReveal = null

  displayedPixels.value = [...flatPixelList.value]
  playPop()
  playShine()

  if (!getAnimationFrameId()) render()
}

const triggerIncorrectAnswer = () => {
  pixelReveal = null
  cellReveal = null

  displayedPixels.value = [...flatPixelList.value]

  playShake()

  setTimeout(() => {
    preparePhysicsPixels("drop")
  }, 1000)

  if (!getAnimationFrameId()) render()
}

const drawPixels = (ctx, pixels, baseSize, cellSize, gap, now) => {
  pixels.forEach((p) => {
    const color = colorPalette[p.val]
    // Ein Einzelpixel ist 1x1, eine Cell-Split-Zelle kann größer sein
    const isBlock = p.w > 1 || p.h > 1
    const width = baseSize + ((p.w || 1) - 1) * cellSize
    const height = baseSize + ((p.h || 1) - 1) * cellSize

    let scaleAmt = 1
    let alpha = 1
    if (props.isRevealing && p.createdAt) {
      const t = Math.min(1, (now - p.createdAt) / POP_IN_MS)
      const e = easeOutCubic(t)
      const startScale = isBlock ? SPLIT_START_SCALE : POP_IN_START_SCALE
      scaleAmt = startScale + (1 - startScale) * e
      alpha = isBlock ? 1 : e
    }
    const currentWidth = width * scaleAmt
    const currentHeight = height * scaleAmt
    const x = p.x * cellSize + gap + (width - currentWidth) / 2
    const y = p.y * cellSize + gap + (height - currentHeight) / 2

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.shadowColor = color
    ctx.shadowBlur = p.val === 1 ? 0 : 15
    ctx.fillStyle = color
    ctx.fillRect(x, y, currentWidth, currentHeight)

    if (p.val === 1) {
      ctx.strokeStyle = "rgba(175, 175, 175, 0.5)"
      ctx.lineWidth = 0.5
      ctx.strokeRect(x, y, currentWidth, currentHeight)
    }
    ctx.restore()
  })
}

const updateAndDrawPhysicsPixels = (ctx, baseSize, dt) => {
  for (let i = animatedPixels.value.length - 1; i >= 0; i--) {
    const p = animatedPixels.value[i]

    p.xPos += p.vx * dt
    p.yPos += p.vy * dt
    p.vy += p.gravity * dt
    p.rot += p.vRot * dt

    if (p.yPos > internalSize + 80 || p.yPos < -150) {
      animatedPixels.value.splice(i, 1)
      continue
    }

    ctx.save()
    ctx.translate(p.xPos + baseSize / 2, p.yPos + baseSize / 2)
    ctx.rotate(p.rot)

    ctx.fillStyle = p.color
    ctx.shadowColor = p.color
    ctx.shadowBlur = 8
    ctx.fillRect(-baseSize / 2, -baseSize / 2, baseSize, baseSize)

    ctx.restore()
  }
}

const drawShine = (ctx, size, progress) => {
  const bandWidth = size * 0.35
  const diagLen = size * Math.SQRT2
  const travel = diagLen + bandWidth * 2
  const pos = -bandWidth + progress * travel

  ctx.save()
  ctx.shadowBlur = 0
  ctx.shadowColor = "transparent"
  ctx.globalCompositeOperation = "source-atop"
  ctx.translate(size / 2, size / 2)
  ctx.rotate(-Math.PI / 4)
  ctx.translate(-diagLen / 2, -diagLen / 2)

  const gradient = ctx.createLinearGradient(pos, 0, pos + bandWidth, 0)
  gradient.addColorStop(0, "rgba(255,255,255,0)")
  gradient.addColorStop(0.5, "rgba(255,255,255,0.9)")
  gradient.addColorStop(1, "rgba(255,255,255,0)")
  ctx.fillStyle = gradient
  ctx.fillRect(pos, -diagLen, bandWidth, diagLen * 3)
  ctx.restore()
}

const render = () => {
  if (props.pauseReveal) {
    // Don't advance the timing baseline while paused, so the next
    // unpaused frame doesn't see a huge elapsed-time jump.
    lastFrameTime = null
    setAnimationFrameId(requestAnimationFrame(render))
    return
  }
  const ctx = getContext()
  if (!ctx) return

  const dt = getDeltaTime()

  const resolution = props.pixelArray?.length || 16
  const { cellSize, gap, baseSize } = calculateGrid(resolution)
  const now = Date.now()

  if (pixelReveal) {
    const next = pixelReveal.advance(performance.now())
    for (const { pixel, ageMs } of next) {
      displayedPixels.value.push({ ...pixel, createdAt: now - ageMs })
    }
    // One sound per frame avoids a burst of overlapping sounds after a stall.
    if (next.length > 0 && !props.muteSound) soundStore.playSound("reveal")
    if (pixelReveal.complete) pixelReveal = null
  }

  // Ein Sound pro Frame, in dem sich etwas geteilt hat
  if (cellReveal && updateCellSplit() && !props.muteSound) {
    soundStore.playSound("reveal")
  }

  ctx.clearRect(0, 0, internalSize, internalSize)

  let shakeX = 0
  let shakeY = 0
  if (shakeState.value) {
    const elapsed = now - shakeState.value.startTime
    const progress = elapsed / SHAKE_DURATION
    if (progress >= 1) {
      shakeState.value = null
    } else {
      const decay = 1 - progress
      const magnitude = SHAKE_MAGNITUDE * decay
      shakeX = Math.sin(progress * Math.PI * 10) * magnitude
      shakeY = Math.cos(progress * Math.PI * 7) * magnitude
    }
  }

  let scaleFactor = 1
  if (popState.value) {
    const elapsed = now - popState.value.startTime
    const progress = elapsed / POP_DURATION
    if (progress >= 1) {
      popState.value = null
    } else {
      scaleFactor = 1 + Math.sin(progress * Math.PI) * 0.07
    }
  }

  ctx.save()
  ctx.translate(internalSize / 2 + shakeX, internalSize / 2 + shakeY)
  ctx.scale(scaleFactor, scaleFactor)
  ctx.translate(-internalSize / 2, -internalSize / 2)

  const pixelsToDraw = displayedPixels.value

  if (props.isMagnifierMode && props.isScanline && !props.isStatusIcon) {
    drawScanline(ctx, pixelsToDraw, baseSize, cellSize, gap, now)
  } else if (props.isMagnifierMode && !props.isStatusIcon) {
    const activePos = playerStore.isCreatorMode ? getAutoMousePos() : props.mousePos
    const radius = 90
    const viewX = activePos.x - offset
    const viewY = activePos.y - offset

    ctx.save()
    ctx.beginPath()
    ctx.arc(viewX, viewY, radius, 0, Math.PI * 2)
    ctx.clip()
    drawPixels(ctx, pixelsToDraw, baseSize, cellSize, gap, now)
    ctx.restore()

    ctx.strokeStyle = "#ec4899"
    ctx.lineWidth = 20
    ctx.shadowColor = "#ec4899"
    ctx.shadowBlur = 10
    ctx.stroke()

    const angle = Math.atan2(activePos.y - viewY, activePos.x - viewX)
    ctx.beginPath()
    ctx.moveTo(viewX + Math.cos(angle) * radius, viewY + Math.sin(angle) * radius)
    ctx.lineTo(activePos.x, activePos.y)
    ctx.stroke()
  } else {
    drawPixels(ctx, pixelsToDraw, baseSize, cellSize, gap, now)
  }

  if (animatedPixels.value.length > 0) {
    updateAndDrawPhysicsPixels(ctx, baseSize, dt)
  }

  if (shineState.value) {
    const elapsed = now - shineState.value.startTime
    const progress = elapsed / SHINE_DURATION
    if (progress >= 1) {
      shineState.value = null
    } else {
      drawShine(ctx, internalSize, progress)
    }
  }

  ctx.restore()

  setAnimationFrameId(requestAnimationFrame(render))
}

const playShine = () => {
  shineState.value = { startTime: Date.now() }
  if (!getAnimationFrameId()) render()
}

const playShake = () => {
  shakeState.value = { startTime: Date.now() }
  if (!getAnimationFrameId()) render()
}

const playPop = () => {
  popState.value = { startTime: Date.now() }
  if (!getAnimationFrameId()) render()
}

defineExpose({
  getImageUrl: () => canvasRef.value?.toDataURL("image/png") || null,
  getDisplayedPixelArray,
  getRevealProgress: () => {
    // Im Cell-Split-Modus zählt die verstrichene Zeit, nicht die Anzahl Zellen
    if (cellReveal) return cellReveal.progress
    return flatPixelList.value.length
      ? displayedPixels.value.length / flatPixelList.value.length
      : 0
  },
  playShine,
  playShake,
  playPop,
  triggerCorrectAnswer,
  triggerIncorrectAnswer,
  getGridMetrics: () =>
    calculateGrid(props.pixelArray?.length || props.resolution || 16),
  internalSize,
})

watch(
  [() => props.pixelArray, () => props.isRevealing, () => props.revealSeed, () => props.revealMode],
  () => startReveal(),
  { deep: true },
)
watch(() => props.pauseReveal, (paused) => {
  pixelReveal?.setPaused(!!paused, performance.now())
  cellReveal?.setPaused(!!paused, performance.now())
})

onMounted(() => {
  document.addEventListener("visibilitychange", handleVisibilityChange)
  startReveal()
})
onUnmounted(() => {
  document.removeEventListener("visibilitychange", handleVisibilityChange)
  pixelReveal = null
  cellReveal = null
  stopAnimation()
})
</script>

<style scoped>
.canvas-wrapper {
  border: 2px solid transparent;
  overflow: hidden;
  line-height: 0;
  touch-action: none;
  box-shadow: rgba(0, 0, 0, 0.35) 0px 5px 15px;
}
canvas {
  max-width: 100%;
  height: auto;
  cursor: none;
}

.canvas-wrapper {
  position: relative;
  background-color: #120f1f;
  background-image: radial-gradient(rgba(128,0,128,0.2) 1px, transparent 1px);
  background-size: 8px 8px;
}

.canvas-wrapper::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    ellipse at center,
    transparent 40%,
    rgba(0, 0, 0, 0.05) 100%
  );
}
</style>