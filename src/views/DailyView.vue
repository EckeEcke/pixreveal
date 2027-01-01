<template>
<div ref="wrapperRef" class="scale-wrapper">
  <main class="game-layout">
    <transition name="fade" mode="out-in">
      <CountdownTransition
        v-if="showTransition"
        message="GET READY"
        @done="start"
      />
    </transition>

    <section class="canvas-section">
      <MinimalSettings />
      <GameHeader
        :max="timerDuration"
        :count="timer"
        :is-correct="hasAnsweredCorrectly"
        :is-incorrect="hasAnswered && !hasAnsweredCorrectly"
        :total-score="playerStore.points"
        :currentRound="gameStore.currentRoundIndex + 1"
        :max-rounds="maxRounds"
      />

      <PixelCanvasGravity
        v-if="mode === 'gravity'"
        ref="pixelCanvasRef"
        :pixel-array="pixelGrid"
        :is-revealing="true"
        :randomize-within-rows="true"
        :reveal-seed="dailyRevealSeed(dailyStore.date, currentRoundIndex)"
        :pauseReveal="showTransition"
      />
      <PixelCanvas
        v-else
        ref="pixelCanvasRef"
        :pixel-array="pixelGrid"
        :resolution="resolution"
        :is-revealing="isRevealing"
        :is-status-icon="hasAnswered && !hasAnsweredCorrectly"
        :timer-duration="timerDuration"
        :reveal-seed="dailyRevealSeed(dailyStore.date, currentRoundIndex)"
        :is-magnifier-mode="mode === 'inspect' && !hasAnswered"
        :mouse-pos="mousePos"
        @mousemove="updateMousePos"
        @touchstart="updateTouchPos"
        @touchmove="updateTouchPos"
      />
    </section>

    <section class="answer-section">
      <AnswerButtons
        :hasAnswered="hasAnswered && !playerStore.isCreatorMode"
        :answers="rounds[currentRoundIndex]?.options || []"
        :inputDisabled="showTransition"
        @answered="handleAnswer"
      />
    </section>
  </main>
</div>
</template>

<script setup lang="ts">
import { computed, ref, onUnmounted, onMounted } from "vue"
import PixelCanvas from "@/components/canvas/PixelCanvas.vue"
import PixelCanvasGravity from "@/components/canvas/PixelCanvasGravity.vue"
import { useGameStore } from "@/stores/game"
import { usePlayerStore } from "@/stores/player"
import { useDailyStore } from "@/stores/daily"
import { useSoundStore } from "@/stores/sound"
import CountdownTransition from "@/components/page-layout/CountdownTransition.vue"
import router from "@/router"
import AnswerButtons from "@/components/game-ui/AnswerButtons.vue"
import { useConfigStore } from "@/stores/config"
import GameHeader from "@/components/game-ui/GameHeader.vue"
import MinimalSettings from "@/components/page-ui/MinimalSettings.vue"
import { dailyRevealSeed } from "@/utils/pixelReveal"
import {
  workerClearInterval,
  workerClearTimeout,
  workerSetInterval,
  workerSetTimeout,
} from "@/services/workerTimers"

const wrapperRef = ref<HTMLElement | null>(null)

const resizeGame = () => {
  if (!wrapperRef.value) return
  const baseWidth = 1200
  const baseHeight = 800

  if (window.innerWidth < baseWidth || window.innerHeight < baseHeight) {
    wrapperRef.value.style.transform = "none"
    return
  }

  const scaleX = window.innerWidth / baseWidth
  const scaleY = window.innerHeight / baseHeight
  const scale = Math.min(scaleX, scaleY)

  wrapperRef.value.style.transform = `scale(${scale})`
}

const playerStore = usePlayerStore()
const configStore = useConfigStore()
const dailyStore = useDailyStore()
const gameStore = useGameStore()
const soundStore = useSoundStore()

const pixelCanvasRef = ref<{
  playShine?: () => void
  playShake: () => void
  triggerCorrectAnswer: () => void
  triggerIncorrectAnswer: () => void
  getDisplayedPixelArray?: () => number[][]
} | null>(null)

const resolution = ref(16)
const pixelData = ref<number[]>(Array(256).fill(0))
const hasAnswered = ref(false)
const isRevealing = ref(dailyStore.mode !== "inspect")
const showTransition = ref(true)
const timerDuration = configStore.revealTime
const timer = ref(timerDuration)

let timerId: number | null = null
let revealTimeoutId: number | null = null
let nextRoundTimeoutId: number | null = null

const hasAnsweredCorrectly = ref(false)
const mode = dailyStore.mode

const rounds = computed(() => gameStore.rounds)
const currentRoundIndex = computed(() => gameStore.currentRoundIndex)

const toGrid = (data: number[] | number[][]): number[][] => {
  if (!Array.isArray(data) || data.length === 0) return []
  if (Array.isArray(data[0])) return data as number[][]

  const flat = data as number[]
  const size = Math.sqrt(flat.length)
  if (!Number.isInteger(size)) return []

  const grid: number[][] = []
  for (let y = 0; y < size; y++) {
    grid.push(flat.slice(y * size, (y + 1) * size))
  }
  return grid
}

const pixelGrid = computed(() => toGrid(pixelData.value))

const nextRound = gameStore.nextRound
const maxRounds = configStore.maxRounds

const clearAllLocalTimers = () => {
  workerClearInterval(timerId)
  workerClearTimeout(revealTimeoutId)
  workerClearTimeout(nextRoundTimeoutId)
  timerId = null
  revealTimeoutId = null
  nextRoundTimeoutId = null
}

const startTimer = () => {
  if (!pixelData.value || pixelData.value.length === 0) return
  if (timer.value < timerDuration) timer.value = timerDuration
  workerClearInterval(timerId)

  timerId = workerSetInterval(() => {
    timer.value--
    if (timer.value <= 3 && timer.value > 0) {
      soundStore.playSound("timer")
      pixelCanvasRef.value?.playShake()
    }
    if (timer.value <= 0) {
      workerClearInterval(timerId)
      timerId = null
      handleAnswer(null)
    }
  }, 1000)
}

const setDrawing = (data: number[] | number[][]) => {
  clearAllLocalTimers()
  hasAnswered.value = false
  isRevealing.value = mode !== "inspect"
  const flat = Array.isArray(data[0]) ? (data as number[][]).flat() : (data as number[])
  pixelData.value = flat
  resolution.value = Math.sqrt(flat.length) || 16
  hasAnsweredCorrectly.value = false
  timer.value = timerDuration
  startTimer()
}

const handleAnswer = (selectedAnswer: { isCorrect?: boolean } | null) => {
  if (hasAnswered.value) return
  hasAnswered.value = true
  clearAllLocalTimers()

  if (playerStore.isCreatorMode) {
  } else if (selectedAnswer?.isCorrect) {
    hasAnsweredCorrectly.value = true
    playerStore.addPoints(timer.value)
    soundStore.playSound("correct")
    pixelCanvasRef.value?.triggerCorrectAnswer()
  } else {
    hasAnsweredCorrectly.value = false
    soundStore.playSound("incorrect")
    pixelCanvasRef.value?.triggerIncorrectAnswer()
  }

  playerStore.pushToAnswerHistory(selectedAnswer?.isCorrect ?? false)

  revealTimeoutId = workerSetTimeout(() => {
    isRevealing.value = false

    nextRoundTimeoutId = workerSetTimeout(() => {
      nextRound()
      if (gameStore.isGameOver) {
        router.push("/gameover-daily")
      } else {
        if (rounds.value[currentRoundIndex.value]?.data) {
          setDrawing(rounds.value[currentRoundIndex.value]!.data)
        }
      }
    }, 600)
  }, 1000)
}

const mousePos = ref({ x: 300, y: 300 })

const updateMousePos = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  const rect = target.getBoundingClientRect()
  const scaleX = 600 / rect.width
  const scaleY = 600 / rect.height
  mousePos.value = {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  }
}

const updateTouchPos = (event: TouchEvent) => {
  if (event.cancelable) event.preventDefault()

  const touch = event.touches[0]
  const currentTarget = event.currentTarget as { $el?: HTMLElement } | HTMLElement | null
  const canvasElement =
    currentTarget && "$el" in currentTarget && currentTarget.$el
      ? currentTarget.$el.querySelector("canvas")
      : (event.target as HTMLElement)

  if (!canvasElement) return
  const rect = canvasElement.getBoundingClientRect()

  const scaleX = 600 / rect.width
  const scaleY = 600 / rect.height

  if (touch) {
    mousePos.value = {
      x: (touch.clientX - rect.left) * scaleX,
      y: (touch.clientY - rect.top) * scaleY,
    }
  }

  
}

const start = () => {
  showTransition.value = false
  if (rounds.value.length > 0) {
    setDrawing(rounds.value[currentRoundIndex.value]!.data)
  }
}

dailyStore.markAsPlayed()

onMounted(() => {
  window.addEventListener("resize", resizeGame)
  resizeGame()
})

onUnmounted(() => {
  clearAllLocalTimers()
  window.removeEventListener("resize", resizeGame)
})
</script>

<style scoped>
.scale-wrapper {
  transform-origin: center center;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  display: flex;
  justify-content: center;
}

.game-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0;
  max-width: 500px;
  width: 100%;
}

@media (min-width: 1024px) {
  .game-layout {
    position: relative;
    grid-template-columns: 1fr 400px;
    gap: 64px;
    max-width: calc(950px + 2rem);
    align-items: center;
  }
}

.answer-section {
  display: flex;
  flex-direction: column;
  justify-content: center;
  margin: 16px 0 32px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>