<template>
  <main>
    <Transition name="fade" mode="out-in">
      <GameTransition
        v-if="showIntro && !dailyStore.hasSubmitted"
        first="GAME"
        second="OVER"
        @done="
          () => {
            showIntro = false;
            soundStore.playSound('complete');
          }
        "
      />
    </Transition>
    <div class="scale-wrapper" ref="wrapperRef" :style="{ transform: `scale(${scale})` }">
      <div class="ranking-wrapper" ref="contentRef">
        <div class="ranking-card">
          <h1 class="logo">GAME <span>OVER</span></h1>
          <GameOverStar :points="playerStore.points" />

          <div v-if="!dailyStore.hasSubmitted">
            <p>
              Thank you for playing today's daily challenge! Post your score to the leaderboard to find out where you rank. No login required.
            </p>
            <ButtonPrimary
              v-if="!isPosting"
              data-sfx="click"
              class="btn-primary"
              @click="handlePostClick"
            >
              <Icon icon="pixel:arrow-circle-up-solid" /> POST SCORE TO LEADERBOARD
            </ButtonPrimary>

            <LoadingAnimation v-else :text="'POSTING...'" />

            <ButtonSecondary
              data-sfx="click"
              class="btn-secondary"
              @clicked="$router.push('/')"
            >
            <Icon icon="pixel:arrow-circle-left-solid" /> BACK TO HOME
          </ButtonSecondary>
          </div>
          <div>
            <h2>Share today's challenge!</h2>
            <ShareIcons :msg="shareMessage" />
          </div>
          <DailyCountdown />
        </div>
      </div>
    </div>
    <PlayerEditModal
      v-if="showAvatarModal"
      title="SUBMIT SCORE TO LEADERBOARD"
      btn-text="SUBMIT"
      @btn-click="post"
      @close="showAvatarModal = false"
    />
  </main>
</template>

<script setup>
import { usePlayerStore } from "@/stores/player"
import { useSoundStore } from "@/stores/sound"
import { useDailyStore } from "@/stores/daily"
import { computed, ref, onMounted, onUnmounted, nextTick } from "vue"
import { Icon } from "@iconify/vue"
import PlayerEditModal from "@/components/modals/PlayerEditModal.vue"
import GameOverStar from "@/components/game-ui/GameOverStar.vue"
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue"
import GameTransition from "@/components/game-ui/GameTransition.vue"
import ShareIcons from "@/components/page-ui/ShareIcons.vue"
import { toast } from "vue3-toastify"
import { useRouter } from "vue-router"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue"
import DailyCountdown from "@/components/page-ui/DailyCountdown.vue"
import { useAchievementsStore } from "@/stores/achievements"
import { recordAnswerStats, recordCompletedGame } from "@/utils/playerStats"

const router = useRouter()

const playerStore = usePlayerStore()
const soundStore = useSoundStore()
const dailyStore = useDailyStore()
const achievementsStore = useAchievementsStore()

const isPosting = ref(false)
const showIntro = ref(true)
const wrapperRef = ref(null)
const contentRef = ref(null)
const scale = ref(1)

const VIEWPORT_MARGIN = 24
const MIN_SCALE = 0.5
const MAX_SCALE = 1.8
const SCALE_BREAKPOINT = 1000

let resizeObserver = null
let rafId = null

const handlePostClick = () => {
  if (!achievementsStore.isUnlocked("edit-player")) {
    showAvatarModal.value = true
    return
  }
  post()
}

const showAvatarModal = ref(false)

const getViewportSize = () => {
  const vv = window.visualViewport
  return {
    width: vv ? vv.width : window.innerWidth,
    height: vv ? vv.height : window.innerHeight,
  }
}

const recomputeScale = () => {
  if (rafId) cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(() => {
    if (!contentRef.value) return

    const { width: viewportWidth, height: viewportHeight } = getViewportSize()

    if (viewportWidth < SCALE_BREAKPOINT) {
      scale.value = 1
      return
    }

    const naturalWidth = contentRef.value.offsetWidth
    const naturalHeight = contentRef.value.offsetHeight
    if (!naturalWidth || !naturalHeight) return

    const availableWidth = viewportWidth - VIEWPORT_MARGIN * 2
    const availableHeight = viewportHeight - VIEWPORT_MARGIN * 2

    const nextScale = Math.min(
      availableWidth / naturalWidth,
      availableHeight / naturalHeight,
    )

    scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale))
  })
}

onMounted(async () => {
  recordCompletedGame("daily")
  recordAnswerStats(
    playerStore.answerHistory.filter(Boolean).length,
    playerStore.answerHistory.length,
  )
  await nextTick()
  recomputeScale()
  resizeObserver = new ResizeObserver(recomputeScale)
  if (contentRef.value) resizeObserver.observe(contentRef.value)

  window.addEventListener("resize", recomputeScale)
  window.visualViewport?.addEventListener("resize", recomputeScale)
})

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId)
  resizeObserver?.disconnect()
  window.removeEventListener("resize", recomputeScale)
  window.visualViewport?.removeEventListener("resize", recomputeScale)
})

const shareMessage = computed(
  () =>
    `I reached ${playerStore.points}⭐ in PixReveal Daily Challenge! Can you beat my score?`,
)

const post = () => {
  showAvatarModal.value = false
  if (!playerStore.playerName) {
    showAvatarModal.value = true
    return
  }
  
  const userId = `${playerStore.playerName}-${playerStore.playerId}`
  
  dailyStore.dailyRankings.push({
    name: playerStore.playerName,
    userId,
    score: playerStore.points,
    avatarIndex: playerStore.avatarIndex,
    avatarSpriteSheet: playerStore.avatarSpriteSheet,
    nameEffect: playerStore.playerNameEffect,
    avatarEffect: playerStore.playerAvatarEffect,
  })

  dailyStore.postRanking(
    playerStore.playerName,
    playerStore.points,
    playerStore.avatarIndex,
    dailyStore.date,
    userId,
    playerStore.avatarSpriteSheet,
    playerStore.playerNameEffect,
    playerStore.playerAvatarEffect,
  )

  toast.success(
    "Score submitted. Check your position on the daily leaderboard!",
  )
  soundStore.playSound("confirm")
  router.push("/rankings-daily")
}
</script>

<style scoped>
main {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  @media (min-width: 1000px) {
    width: calc(100dvw - 16px);
    height: calc(100dvh - 32px);
  }
  overflow: hidden;
  box-sizing: border-box;
}

.scale-wrapper {
  transform-origin: center center;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  width: 100%;
}

.ranking-wrapper {
  @media (min-width: 800px) {
    width: 800px;
  }
  max-width: 100%;
  margin: 0 auto;
}

h2 {
  font-size: 18px;
  text-align: center;
}

h1 {
  margin: 0;
}

p {
  text-align: center;
  line-height: 1.5;
  max-width: 500px;
  margin-bottom: 32px;
}

.ranking-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  padding: 16px 0 24px;
  width: 100%;
  box-sizing: border-box;
}

/* Ab 576px: Karte mit Hintergrund, Rand und Glanz-Effekt (mobil nur der Inhalt) */
@media (min-width: 576px) {
  .ranking-card {
    overflow: hidden;
    background: rgba(15, 12, 29, 0.75);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.15),
      0 8px 32px rgba(0, 0, 0, 0.4);
    padding: 2rem;
    border-radius: 8px;
  }

  .ranking-card::after {
    content: "";
    position: absolute;
    top: -50%;
    left: -60%;
    width: 30%;
    height: 300%;
    background: rgba(255, 255, 255, 0.2);
    transform: rotate(30deg);
    animation: shine 4s infinite;
  }
}

.btn-primary {
  animation: pulse 2s infinite;
  margin: 0 auto;
  width: 100%;
  padding: 18px;
  font-size: 18px;
}

.btn-secondary {
  margin-top: 16px;
  width: 100%;
}
</style>