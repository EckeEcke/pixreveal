<template>
  <header
    ref="headerRef"
    class="game-header"
    :class="{
      'header-grid': !playerStore.isCreatorMode,
      'is-flying': stars.length > 0,
    }"
  >
    <div
      v-if="!playerStore.isCreatorMode && (isSurvival || maxRounds)"
      class="header-section left"
    >
      <div class="inset-pill blue-accent">
        <div class="pill-value">
          <transition name="slide-up" mode="out-in">
            <span :key="isSurvival ? highscore : currentRound">
              <Icon
                v-if="isSurvival"
                icon="pixel:crown-solid"
                class="pill-icon blue"
              />
              {{ isSurvival ? highscore : currentRound }}
            </span>
          </transition>
          <span v-if="!isSurvival" class="pill-total">/{{ maxRounds }}</span>
        </div>
      </div>
    </div>

    <div ref="sourceRef" class="header-section center">
      <GameTimerDisplay
        :count="count"
        :max="max"
        :is-correct="isCorrect"
        :is-incorrect="isIncorrect"
        :is-survival="isSurvival"
        :is-sudden-death="isSuddenDeath"
        :is-creator-mode="playerStore.isCreatorMode"
        :hide-star="hideStar"
        :is-bonus="isBonus"
      />
    </div>

    <div
      v-if="!playerStore.isCreatorMode && totalScore !== undefined"
      class="header-section right"
    >
      <div ref="pillRef" class="inset-pill gold-accent">
        <div class="pill-value">
          <div class="score">
            <span ref="targetRef" class="gold-text">
              <Icon icon="pixel:star-solid" class="pill-icon" />
            </span>
            <span class="score-number" aria-hidden="true">{{ shownScore }}</span>
            <span class="sr-only" aria-live="polite">{{ totalScore }}</span>
          </div>
        </div>
      </div>
    </div>

    <span
      v-for="star in stars"
      :key="star.id"
      :data-star="star.id"
      class="flying-star"
      aria-hidden="true"
    >
      <Icon icon="pixel:star-solid" />
    </span>

    <span
      v-if="!playerStore.isCreatorMode && props.isBonus"
      class="bonus-info"
      aria-label="Bonus round active"
    >
      2x
    </span>
  </header>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from "vue"
import { Icon } from "@iconify/vue"
import { usePlayerStore } from "@/stores/player"
import GameTimerDisplay from "./GameTimerDisplay.vue"

const props = defineProps<{
  count: number
  max?: number
  isCorrect?: boolean
  isIncorrect?: boolean
  totalScore?: number
  highscore?: number
  currentRound?: number
  maxRounds?: number
  isSurvival: boolean
  isBonus?: boolean
  isSuddenDeath?: boolean
  hideStar?: boolean
}>()

const emit = defineEmits<{
  (e: "star-land", index: number): void
}>()

const playerStore = usePlayerStore()

const MAX_STARS = 10
const STAR_SIZE = 24
const STAGGER_MS = 55
const FLIGHT_MS = 600

interface FlyingStar {
  id: number
  value: number
}

const headerRef = ref<HTMLElement | null>(null)
const sourceRef = ref<HTMLElement | null>(null)
const targetRef = ref<HTMLElement | null>(null)
const pillRef = ref<HTMLElement | null>(null)

const shownScore = ref(props.totalScore ?? 0)
const stars = ref<FlyingStar[]>([])

let animations: Animation[] = []
let flightId = 0
let starId = 0

function stopFlight() {
  flightId++
  animations.forEach((animation) => animation.cancel())
  animations = []
  stars.value = []
}

function bumpPill() {
  pillRef.value?.animate(
    [
      { transform: "scale(1.15)", borderColor: "#fbbf24" },
      { transform: "scale(1)", borderColor: "rgba(255, 255, 255, 0.1)" },
    ],
    { duration: 180, easing: "ease-out" }
  )
}

// Mittelpunkt eines Elements relativ zum Header, auch wenn ein Parent skaliert ist
function getPosition(element: HTMLElement, header: HTMLElement) {
  const headerRect = header.getBoundingClientRect()
  const rect = element.getBoundingClientRect()
  const scale = headerRect.width / header.offsetWidth || 1

  return {
    x: (rect.left + rect.width / 2 - headerRect.left) / scale - STAR_SIZE / 2,
    y: (rect.top + rect.height / 2 - headerRect.top) / scale - STAR_SIZE / 2,
  }
}

async function launchStars(from: number, to: number) {
  const gained = to - from
  const amount = Math.min(gained, MAX_STARS)
  const currentFlight = flightId

  // Bei mehr als 10 Punkten (Bonusrunde) trägt ein Stern mehrere Punkte
  stars.value = Array.from({ length: amount }, (_, index) => ({
    id: ++starId,
    value: Math.floor(gained / amount) + (index < gained % amount ? 1 : 0),
  }))

  await nextTick()

  const header = headerRef.value
  const source = sourceRef.value
  const target = targetRef.value

  if (currentFlight !== flightId) return
  if (!header || !source || !target) {
    shownScore.value = to
    stars.value = []
    return
  }

  const start = getPosition(source, header)
  const end = getPosition(target, header)
  let landed = 0

  stars.value.forEach((star, index) => {
    const element = header.querySelector<HTMLElement>(
      `[data-star="${star.id}"]`
    )
    if (!element) return

    const spreadX = start.x + (index - (amount - 1) / 2) * 22
    const spreadY = start.y + 50 + (index % 2) * 18

    const animation = element.animate(
      [
        {
          transform: `translate(${start.x}px, ${start.y}px) scale(0.4)`,
          opacity: 1,
        },
        {
          transform: `translate(${spreadX}px, ${spreadY}px) scale(1.2)`,
          opacity: 1,
          offset: 0.4,
          easing: "cubic-bezier(0.6, 0, 0.9, 0.6)",
        },
        {
          transform: `translate(${end.x}px, ${end.y}px) scale(0.9)`,
          opacity: 1,
        },
      ],
      {
        duration: FLIGHT_MS,
        delay: index * STAGGER_MS,
        easing: "ease-out",
        fill: "both",
      }
    )

    animation.onfinish = () => {
      element.style.visibility = "hidden"
      shownScore.value += star.value
      bumpPill()
      emit("star-land", landed)
      landed++

      if (landed === amount) {
        animations = []
        stars.value = []
      }
    }

    animations.push(animation)
  })
}

watch(
  () => props.totalScore,
  (next, previous) => {
    stopFlight()

    const target = next ?? 0
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches

    if (
      previous === undefined ||
      target <= previous ||
      props.isSurvival ||
      playerStore.isCreatorMode ||
      reducedMotion
    ) {
      shownScore.value = target
      return
    }

    shownScore.value = previous
    launchStars(previous, target)
  }
)

onBeforeUnmount(stopFlight)
</script>

<style scoped>
.game-header {
  position: relative;
  z-index: 1;
  width: 100%;
  padding: 8px 14px;
  gap: 12px;
  background: linear-gradient(
    180deg,
    rgba(20, 10, 40, 0.9),
    rgba(10, 10, 20, 0.9)
  );
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  box-sizing: border-box;
  @media (min-width: 1024px) {
    background: none;
  }
}

/* Sterne fliegen im Bogen über das Canvas */
.game-header.is-flying {
  z-index: 20;
}

.header-grid {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
}

.header-section.center:only-child {
  grid-column: 1 / -1;
}

.header-section.center {
  display: flex;
  justify-content: center;
}
.header-section.right {
  display: flex;
  justify-content: flex-end;
  .score {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.score-number {
  min-width: 2ch;
  font-variant-numeric: tabular-nums;
}

.inset-pill {
  background: rgba(0, 0, 0, 0.05);
  backdrop-filter: blur(6px);
  border-radius: 8px;
  padding: 12px 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: inset 2px 2px 6px rgba(10, 10, 10, 0.4);
  position: relative;
  transition: 0.15s ease;
}

.pill-value {
  font-size: 24px;
  font-weight: 800;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 6px;
  text-shadow:
    0 0 4px rgba(255, 255, 255, 0.3),
    1px 1px 0 #000;
}

.pill-total {
  font-size: 16px;
  opacity: 0.5;
}

.pill-icon {
  font-size: 24px;
}

.pill-icon.blue {
  color: #3b82f6;
}

.gold-text {
  color: #fbbf24;
  margin-bottom: -4px;
  filter: drop-shadow(1px 1px 1px black);
}

.flying-star {
  position: absolute;
  top: 0;
  left: 0;
  width: 24px;
  height: 24px;
  font-size: 24px;
  line-height: 1;
  color: #fbbf24;
  filter: drop-shadow(1px 1px 1px black);
  pointer-events: none;
  opacity: 0;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.2s ease;
}

.slide-up-enter-from {
  transform: translateY(5px);
  opacity: 0;
}

.slide-up-leave-to {
  transform: translateY(-5px);
  opacity: 0;
}

.bonus-info {
  position: absolute;
  bottom: -48px;
  right: 16px;
  font-size: 32px;
  color: white;
  font-weight: 900;
  text-shadow: 1px 1px 1px var(--primary);
  animation: pulse 1s infinite;
  z-index: 99;
}

/* Mobile: schmalere Pills, damit der Timer mehr Platz bekommt */
@media (max-width: 480px) {
  .game-header {
    padding: 8px;
    gap: 8px;
  }

  .inset-pill {
    padding: 8px 10px;
  }

  .pill-value {
    font-size: 18px;
    gap: 4px;
  }

  .header-section.right .score {
    gap: 4px;
  }

  .pill-total {
    font-size: 13px;
  }

  .pill-icon {
    font-size: 18px;
  }
}
</style>