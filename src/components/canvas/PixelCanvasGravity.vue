<template>
  <div class="canvas-wrapper">
    <canvas
      ref="canvasRef"
      :width="internalSize"
      :height="internalSize"
    ></canvas>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, watch, onUnmounted } from "vue";
import colorPalette from "../../data/colorPalette";
import { useSoundStore } from "@/stores/sound";
import { useConfigStore } from "@/stores/config";
import { useCanvasBase } from "@/composables/useCanvasBase";
import { createGravityRevealOrder } from "@/utils/pixelReveal";

const props = defineProps({
  pixelArray: Array,
  isStatusIcon: Boolean,
  isRevealing: Boolean,
  pauseReveal: Boolean,
  randomizeWithinRows: Boolean,
  revealSeed: [String, Number],
  // Bonusrunde: Deckpixel fallen von oben nach unten herunter
  isCoverMode: Boolean,
  previewCovers: Boolean,
});

const internalSize = 600;
const {
  canvasRef,
  getContext,
  calculateGrid,
  setAnimationFrameId,
  getAnimationFrameId,
  stopAnimation,
} = useCanvasBase(internalSize);

const configStore = useConfigStore();
const { playSound} = useSoundStore();

const gravity = 0.5;
const bounce = -0.2;
const activePixels = ref([]);
const animatedPhysicsPixels = ref([]);
const showRoundResult = ref(false);

const SHINE_DURATION = 500;
const shineState = ref(null);

const SHAKE_DURATION = 800;
const SHAKE_MAGNITUDE = 6;
const shakeState = ref(null);

const POP_DURATION = 350;
const popState = ref(null);

const COVER_COLOR = "#3b2a5c";
const COVER_FALLING_COLOR = "#6d4fa3";

// Ein Deckpixel pro Feld; coverGrid[y][x] für die schnelle Abfrage
let covers = [];
let coverGrid = [];

// delay > 0 heißt: Das Deckpixel liegt noch auf seinem Feld
const isCovered = (x, y) => coverGrid[y]?.[x]?.delay > 0;

const clearCovers = () => {
  covers = [];
  coverGrid = [];
};

const initCovers = (resolution, maxDelayFrames) => {
  // Alle Felder, auch leere, damit die Silhouette verborgen bleibt
  const fullGrid = Array.from({ length: resolution }, () =>
    Array(resolution).fill(1),
  );
  // Zufall innerhalb der Zeile; stabil nach Zeile sortiert = oben zuerst
  const order = createGravityRevealOrder(fullGrid, props.revealSeed).sort(
    (a, b) => a.y - b.y,
  );
  const delayPerCell = maxDelayFrames / (order.length - 1);

  coverGrid = Array.from({ length: resolution }, () => Array(resolution));
  covers = order.map(({ x, y }, index) => {
    // 1 statt 0, damit auch das erste Feld im Startbild verdeckt ist
    const cover = { x, y, delay: 1 + index * delayPerCell, offsetY: 0, velocity: 0 };
    coverGrid[y][x] = cover;
    return cover;
  });
};

const updateAndDrawCovers = (ctx, cellSize, gap, baseSize, dt) => {
  let uncoveredPixel = false;

  // Erst die liegenden, dann die fallenden, damit diese vorne sind
  const falling = [];
  ctx.shadowBlur = 0;
  ctx.fillStyle = COVER_COLOR;

  covers = covers.filter((cover) => {
    if (cover.delay > 0) {
      cover.delay -= dt;
      if (cover.delay > 0) {
        ctx.fillRect(cover.x * cellSize + gap, cover.y * cellSize + gap, baseSize, baseSize);
        return true;
      }
      if (props.pixelArray[cover.y]?.[cover.x]) uncoveredPixel = true;
    }

    cover.velocity += gravity * dt;
    cover.offsetY += cover.velocity * dt;
    if (cover.y * cellSize + cover.offsetY > internalSize) return false;

    falling.push(cover);
    return true;
  });

  ctx.fillStyle = COVER_FALLING_COLOR;
  falling.forEach((cover) => {
    ctx.fillRect(
      cover.x * cellSize + gap,
      cover.y * cellSize + gap + cover.offsetY,
      baseSize,
      baseSize,
    );
  });

  if (uncoveredPixel) playSound("reveal");
};

let lastFrameTime = null;
const REFERENCE_FRAME_MS = 1000 / 60;
const MAX_DT = 3;

const getDeltaTime = () => {
  const now = performance.now();
  if (lastFrameTime === null) {
    lastFrameTime = now;
    return 1;
  }
  const elapsed = now - lastFrameTime;
  lastFrameTime = now;
  const dt = elapsed / REFERENCE_FRAME_MS;
  return Math.min(Math.max(dt, 0), MAX_DT);
};

const initGravityEffect = () => {
  if (!props.pixelArray || !props.pixelArray.length) {
    showRoundResult.value = false;
    activePixels.value = [];
    animatedPhysicsPixels.value = [];
    clearCovers();
    const ctx = getContext()
    ctx?.clearRect(0, 0, internalSize, internalSize)
    return;
  }

  showRoundResult.value = false;
  animatedPhysicsPixels.value = [];
  clearCovers();
  const newList = [];
  const duration = configStore.revealTime || 15;
  const resolution = props.pixelArray.length;
  const { cellSize } = calculateGrid(resolution);

  const isInstant = !props.isRevealing || props.isStatusIcon;
  // Im Cover-Modus liegt das Motiv fertig unter den Deckpixeln
  const useCovers =
    props.isCoverMode && !isInstant && Array.isArray(props.pixelArray[0]);
  const isStatic = isInstant || useCovers;

  let totalPixelCount = 0;
  props.pixelArray.forEach((row) => {
    if (Array.isArray(row)) {
      row.forEach((val) => {
        if (val !== 0) totalPixelCount++;
      });
    }
  });

  const maxDelayFrames = isInstant ? 0 : Math.max(0, (duration - 1) * 60);
  const delayPerPixel =
    totalPixelCount > 1 ? maxDelayFrames / (totalPixelCount - 1) : 0;

  const revealOrder = props.randomizeWithinRows
    ? createGravityRevealOrder(props.pixelArray, props.revealSeed)
    : [];
  if (!props.randomizeWithinRows) {
    for (let y = resolution - 1; y >= 0; y--) {
      const row = props.pixelArray[y];
      if (Array.isArray(row)) {
        row.forEach((value, x) => {
          if (value !== 0) revealOrder.push({ x, y, value });
        });
      }
    }
  }
  let sequenceIndex = 0;

  revealOrder.forEach(({ x, y, value }) => {
    newList.push({
      val: value,
      x: x * cellSize,
      targetY: y * cellSize,
      currentY: isStatic ? y * cellSize : -50,
      velocity: 0,
      landed: isStatic,
      delay: isStatic ? 0 : Math.floor(sequenceIndex * delayPerPixel),
      createdAt: Date.now(),
    });
    sequenceIndex++;
  });

  activePixels.value = newList;
  if (useCovers) initCovers(resolution, maxDelayFrames);
  lastFrameTime = null;
};

const preparePhysicsPixels = () => {
  const resolution = props.pixelArray?.length || 16;
  const { cellSize, gap } = calculateGrid(resolution);

  const drops = [];
  props.pixelArray.forEach((row, y) => {
    if (Array.isArray(row)) {
      row.forEach((val, x) => {
        if (val !== 0) {
          drops.push({
            xPos: x * cellSize + gap,
            yPos: y * cellSize + gap,
            color: colorPalette[val] || "#fff",
            vx: (Math.random() - 0.5) * 6,
            vy: -1 - Math.random() * 3,
            gravity: 0.65,
            rot: 0,
            vRot: (Math.random() - 0.5) * 0.2,
          });
        }
      });
    }
  });

  clearCovers();
  animatedPhysicsPixels.value = drops;
  activePixels.value = [];
};

const getDisplayedPixelArray = () => {
  const resolution = props.pixelArray?.length || 16;
  const pixels = Array.from({ length: resolution }, () => Array(resolution).fill(0));
  const { cellSize, gap, baseSize } = calculateGrid(resolution);

  activePixels.value.forEach((pixel) => {
    if (props.isRevealing && !props.isStatusIcon && pixel.delay > 0) return;

    const drawY = props.isStatusIcon || !props.isRevealing ? pixel.targetY : pixel.currentY;
    if (drawY + gap + baseSize <= 0 || drawY + gap >= internalSize) return;

    const x = Math.floor(pixel.x / cellSize);
    const y = Math.floor(pixel.targetY / cellSize);
    if (isCovered(Math.round(pixel.x / cellSize), Math.round(pixel.targetY / cellSize))) return;
    if (pixels[y]?.[x] !== undefined) pixels[y][x] = pixel.val;
  });

  return pixels;
};

const getRevealProgress = () => {
  const totalPixels = activePixels.value.length;
  if (!totalPixels) return 0;

  const visiblePixels = getDisplayedPixelArray().reduce(
    (count, row) => count + row.filter((value) => value !== 0).length,
    0,
  );
  return visiblePixels / totalPixels;
};

const triggerCorrectAnswer = () => {
  showRoundResult.value = true;
  clearCovers();

  // Alle Pixel sofort an ihre Ziel-Position setzen
  activePixels.value.forEach((p) => {
    p.currentY = p.targetY;
    p.landed = true;
    p.delay = 0;
  });

  playPop();
  playShine();

  if (!getAnimationFrameId()) render();
};

const triggerIncorrectAnswer = () => {
  showRoundResult.value = true;
  clearCovers();

  // 1. Motiv sofort vollständig anzeigen
  activePixels.value.forEach((p) => {
    p.currentY = p.targetY;
    p.landed = true;
    p.delay = 0;
  });

  // 2. Shake-Effekt starten
  playShake();

  // 3. Drop erst nach 1 Sekunde ausführen
  setTimeout(() => {
    preparePhysicsPixels();
  }, 1000);

  if (!getAnimationFrameId()) render();
};

const drawShine = (ctx, size, progress) => {
  const bandWidth = size * 0.35;
  const diagLen = size * Math.SQRT2;
  const travel = diagLen + bandWidth * 2;
  const pos = -bandWidth + progress * travel;

  ctx.save();
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.globalCompositeOperation = "source-atop";
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-Math.PI / 4);
  ctx.translate(-diagLen / 2, -diagLen / 2);

  const gradient = ctx.createLinearGradient(pos, 0, pos + bandWidth, 0);
  gradient.addColorStop(0, "rgba(255,255,255,0)");
  gradient.addColorStop(0.5, "rgba(255,255,255,0.9)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(pos, -diagLen, bandWidth, diagLen * 3);
  ctx.restore();
};

const updateAndDrawPhysicsPixels = (ctx, baseSize, dt) => {
  for (let i = animatedPhysicsPixels.value.length - 1; i >= 0; i--) {
    const p = animatedPhysicsPixels.value[i];

    p.xPos += p.vx * dt;
    p.yPos += p.vy * dt;
    p.vy += p.gravity * dt;
    p.rot += p.vRot * dt;

    if (p.yPos > internalSize + 80 || p.yPos < -150) {
      animatedPhysicsPixels.value.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.translate(p.xPos + baseSize / 2, p.yPos + baseSize / 2);
    ctx.rotate(p.rot);

    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.fillRect(-baseSize / 2, -baseSize / 2, baseSize, baseSize);

    ctx.restore();
  }
};

const render = () => {
  const canvas = canvasRef.value;
  const isCoverPreview =
    props.previewCovers && props.isCoverMode && !showRoundResult.value;
  if (!canvas || (props.pauseReveal && !showRoundResult.value && !isCoverPreview)) {
    lastFrameTime = null;
    setAnimationFrameId(requestAnimationFrame(render));
    return;
  }

  const ctx = getContext();
  if (!ctx) return;

  const dt = isCoverPreview ? 0 : getDeltaTime();

  const resolution = props.pixelArray?.length || 16;
  const { cellSize, gap, baseSize } = calculateGrid(resolution);
  const now = Date.now();

  ctx.clearRect(0, 0, internalSize, internalSize);

  let shakeX = 0;
  let shakeY = 0;
  if (shakeState.value) {
    const elapsed = now - shakeState.value.startTime;
    const progress = elapsed / SHAKE_DURATION;
    if (progress >= 1) {
      shakeState.value = null;
    } else {
      const decay = 1 - progress;
      const magnitude = SHAKE_MAGNITUDE * decay;
      shakeX = Math.sin(progress * Math.PI * 10) * magnitude;
      shakeY = Math.cos(progress * Math.PI * 7) * magnitude;
    }
  }

  let scaleFactor = 1;
  if (popState.value) {
    const elapsed = now - popState.value.startTime;
    const progress = elapsed / POP_DURATION;
    if (progress >= 1) {
      popState.value = null;
    } else {
      scaleFactor = 1 + Math.sin(progress * Math.PI) * 0.07;
    }
  }

  ctx.save();
  ctx.translate(internalSize / 2 + shakeX, internalSize / 2 + shakeY);
  ctx.scale(scaleFactor, scaleFactor);
  ctx.translate(-internalSize / 2, -internalSize / 2);

  activePixels.value.forEach((p) => {
    if (props.isRevealing && !props.isStatusIcon && p.delay > 0) {
      p.delay -= dt;
      return;
    }
    // Verdeckte Pixel gar nicht zeichnen, sonst scheint ihr Leuchten durch
    if (isCovered(Math.round(p.x / cellSize), Math.round(p.targetY / cellSize))) return;

    let scale = 1;
    let drawY = p.currentY;

    if (props.isStatusIcon) {
      scale = Math.min(1, (now - p.createdAt) / 200);
      drawY = p.targetY;
    } else if (!props.isRevealing) {
      drawY = p.targetY;
      scale = 1;
    } else if (!p.landed) {
      p.velocity += gravity * dt;
      p.currentY += p.velocity * dt;

      if (p.currentY >= p.targetY) {
        p.currentY = p.targetY;
        if (Math.abs(p.velocity) > 2) {
          playSound("reveal");
        }
        p.velocity *= bounce;
        if (Math.abs(p.velocity) < 1) {
          p.velocity = 0;
          p.landed = true;
        }
      }
      drawY = p.currentY;
    }

    const color = colorPalette[p.val] || "#fff";
    const currentSize = baseSize * scale;
    const centerOffset = (baseSize - currentSize) / 2;

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = p.val === 1 ? 0 : props.isStatusIcon ? 15 * scale : 8;

    ctx.fillRect(
      p.x + gap + centerOffset,
      drawY + gap + centerOffset,
      currentSize,
      currentSize,
    );

    if (p.val === 1) {
      ctx.strokeStyle = "rgba(175, 175, 175, 0.5)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(
        p.x + gap + centerOffset,
        drawY + gap + centerOffset,
        currentSize,
        currentSize,
      );
    }
  });

  if (covers.length > 0) {
    updateAndDrawCovers(ctx, cellSize, gap, baseSize, dt);
  }

  if (animatedPhysicsPixels.value.length > 0) {
    updateAndDrawPhysicsPixels(ctx, baseSize, dt);
  }

  if (shineState.value) {
    const elapsed = now - shineState.value.startTime;
    const progress = elapsed / SHINE_DURATION;
    if (progress >= 1) {
      shineState.value = null;
    } else {
      drawShine(ctx, internalSize, progress);
    }
  }

  ctx.restore();

  setAnimationFrameId(requestAnimationFrame(render));
};

const playShine = () => {
  shineState.value = { startTime: Date.now() };
  if (!getAnimationFrameId()) render();
};

const playShake = () => {
  shakeState.value = { startTime: Date.now() };
  if (!getAnimationFrameId()) render();
};

const playPop = () => {
  popState.value = { startTime: Date.now() };
  if (!getAnimationFrameId()) render();
};

const resetCanvas = () => {
  showRoundResult.value = false;
  activePixels.value = [];
  animatedPhysicsPixels.value = [];
  clearCovers();
  const ctx = getContext();
  ctx?.clearRect(0, 0, internalSize, internalSize);
};

defineExpose({
  getDisplayedPixelArray,
  getRevealProgress,
  getImageUrl: () => canvasRef.value?.toDataURL("image/png") || null,
  playShine,
  playShake,
  playPop,
  triggerCorrectAnswer,
  triggerIncorrectAnswer,
  resetCanvas,
});

watch(
  [() => props.pixelArray, () => props.isRevealing, () => props.isCoverMode],
  () => initGravityEffect(),
  { deep: true },
);

onMounted(() => {
  initGravityEffect();
  render();
});

onUnmounted(() => {
  stopAnimation();
});
</script>

<style scoped>
.canvas-wrapper {
  overflow: hidden;
  line-height: 0;
  touch-action: none;
  padding: 16px 0;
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

canvas {
  max-width: 100%;
  height: auto;
  cursor: none;
}
</style>