<template>
  <div>
    <div class="card">
      <h2 class="heading" :class="{ 'no-toggle': !hasYesterdayRankings }">
        DAILY <span>RANKINGS</span>
      </h2>

      <div
        v-if="hasYesterdayRankings"
        class="role-toggle"
        :class="`role-${selectedDay}`"
      >
        <button
          :class="{ active: selectedDay === 'today' }"
          @click="selectedDay = 'today'"
          data-sfx="click"
        >
          TODAY
        </button>

        <button
          :class="{ active: selectedDay === 'yesterday' }"
          @click="selectedDay = 'yesterday'"
          data-sfx="click"
        >
          YESTERDAY
        </button>
      </div>

      <LoadingAnimation v-if="dailyStore.isLoading" />
      <template v-else>
        <div class="top-player-wrapper" v-if="sortedRankings.length > 0">
          <h3><div class="first">1</div>TOP PLAYER</h3>
          <TopPlayerDisplay
            :name="sortedRankings[0].name"
            :avatar-index="sortedRankings[0].avatarIndex"
            :avatar-sprite-sheet="sortedRankings[0].avatarSpriteSheet"
            :score="sortedRankings[0].score"
            :name-effect="sortedRankings[0].nameEffect"
            :avatar-effect="sortedRankings[0].avatarEffect"
          />
          <ButtonPrimary
            v-if="!isShowingYesterday && !dailyStore.hasPlayedToday"
            data-sfx="click"
            class="btn-primary"
            @clicked="startDaily"
          >
            Beat them
          </ButtonPrimary>
        </div>

        <p v-if="isShowingYesterday && sortedRankings.length > 1">
          RANKINGS FOR <strong>YESTERDAY</strong>
        </p>
        <p v-else-if="!isShowingYesterday && sortedRankings.length <= 0">
          NO RANKINGS YET FOR TODAY
        </p>
        <p v-else-if="!isShowingYesterday && sortedRankings.length > 1">
          Today's Rankings
        </p>

        <div
          v-for="(ranking, index) in sortedRankings.slice(1)"
          :key="index"
          class="player-wrapper"
        >
          <PlayerDisplay
            :name="ranking.name"
            :avatar-index="ranking.avatarIndex"
            :avatar-sprite-sheet="ranking.avatarSpriteSheet"
            :points="ranking.score"
            :position="index + 2"
            :name-effect="ranking.nameEffect"
            :avatar-effect="ranking.avatarEffect"
            size="small"
          />
        </div>
      </template>

      <p v-if="isShowingYesterday" class="challenge-over">Challenge over</p>
      <DailyCountdown v-else class="countdown" />

      <ButtonSecondary
        data-sfx="click"
        class="btn-secondary"
        @clicked="$router.push('/hall-of-fame')"
      >
        OPEN HALL OF FAME
      </ButtonSecondary>

      <ButtonSecondary
        data-sfx="back"
        class="btn-secondary"
        @clicked="$router.push('/')"
      >
        GO BACK
      </ButtonSecondary>
    </div>
  </div>
</template>

<script setup>
import { useDailyStore } from "@/stores/daily"
import { computed, ref, watch } from "vue"
import PlayerDisplay from "@/components/game-ui/PlayerDisplay.vue"
import DailyCountdown from "../page-ui/DailyCountdown.vue"
import LoadingAnimation from "../page-layout/LoadingAnimation.vue"
import ButtonPrimary from "../page-ui/ButtonPrimary.vue"
import ButtonSecondary from "../page-ui/ButtonSecondary.vue"
import TopPlayerDisplay from "../game-ui/TopPlayerDisplay.vue"
import { useGameStore } from "@/stores/game"
import { usePlayerStore } from "@/stores/player"
import { useRouter } from "vue-router"

const props = defineProps({
  isYesterday: Boolean,
})

const selectedDay = ref(props.isYesterday ? "yesterday" : "today")

watch(
  () => props.isYesterday,
  (val) => {
    selectedDay.value = val ? "yesterday" : "today"
  },
)

const hasYesterdayRankings = computed(
  () => dailyStore.yesterdayRankings.length > 0,
)

// Without yesterday rankings there is no toggle, so always fall back to today.
// While loading we keep the selection to avoid flicker on /rankings-yesterday.
const isShowingYesterday = computed(
  () =>
    selectedDay.value === "yesterday" &&
    (dailyStore.isLoading || hasYesterdayRankings.value),
)

const playerStore = usePlayerStore()
const dailyStore = useDailyStore()

const sortedRankings = computed(() => {
  return isShowingYesterday.value
    ? [...dailyStore.yesterdayRankings].sort((a, b) => b.score - a.score)
    : [...dailyStore.dailyRankings].sort((a, b) => b.score - a.score)
})

const { prepareGame } = useGameStore()
const router = useRouter()

const startDaily = () => {
  prepareGame(10, dailyStore.dailyRounds)
  playerStore.gameMode = dailyStore.mode
  if (dailyStore.hasPlayedToday) {
    router.push("/rankings-daily")
  } else {
    router.push("/daily")
  }
}
</script>

<style scoped>
h2 {
  font-family: "8bit";
  font-size: 32px;
  text-align: center;
  margin-bottom: 16px;
}

h3 {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
}

p {
  text-align: center;
  letter-spacing: 1px;
}

.logo {
  margin-top: 0;
}

.countdown {
  margin-bottom: 32px;
}

.challenge-over {
  margin: 0 0 32px;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.65);
}

.btn-primary {
  width: 100%;
  margin: 8px auto 0;
}

.btn-secondary {
  width: 100%;
  margin: 16px auto 0;
}

.card {
  display: flex;
  flex-direction: column;
  place-items: center;
  width: 100%;
  max-width: 616px;
  box-sizing: border-box;
  margin-bottom: 32px;
}

.role-toggle {
  position: relative;
  display: flex;
  width: 100%;
  background: #111;
  border: 2px solid var(--border-color);
  border-radius: 4px;
  margin: 16px 0 24px;
  padding: 3px;
  gap: 3px;
  overflow: hidden;
  box-sizing: border-box;
}

.role-toggle::before {
  content: "";
  position: absolute;
  z-index: 0;
  top: 3px;
  bottom: 3px;
  left: 2px;
  width: calc(50% - 6px);
  background: #29282d;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 2px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 2px 6px rgba(0, 0, 0, 0.35);
  transition:
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    background 0.2s ease;
}

.role-toggle.role-yesterday::before {
  transform: translateX(calc(100% + 3px));
}

.role-toggle button {
  position: relative;
  z-index: 1;
  flex: 1;
  text-align: center;
  padding: 10px 0;
  background: transparent;
  border: none;
  border-radius: 2px;
  color: rgba(255, 255, 255, 0.38);
  font-size: 14px;
  font-family: inherit;
  font-weight: 900;
  letter-spacing: 2px;
  text-transform: uppercase;
  cursor: pointer;
  transition:
    color 0.2s ease,
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.role-toggle button:hover {
  color: rgba(255, 255, 255, 0.7);
}

.role-toggle button.active {
  color: #fff;
  transform: scale(1.03);
}

.role-toggle button:active {
  transform: scale(0.97);
}

.role-toggle button:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: -2px;
}

.player-wrapper {
  width: 100%;
}

.top-player-wrapper {
  width: 100%;
  margin-bottom: 32px;
}

.first {
  display: flex;
  justify-content: center;
  align-items: center;
  font-weight: 700;
  font-size: 20px;
  line-height: 0.1;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  color: black;
  border-color: var(--neon-yellow);
  background: var(--neon-yellow);
  box-shadow: 0 0 20px var(--yellow-glow), 2px 2px 4px #00000088;
  padding-left: 1px;
}

.heading {
  margin: 0;
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(30px, 4vw, 36px);
  font-weight: 900;
  line-height: 1.12;
  letter-spacing: -0.035em;
  text-transform: none;
  text-shadow: none;
}

.heading.no-toggle { margin-bottom: 24px; }

.heading > span { color: var(--primary); }

@media (min-width: 576px) {
  .card {
    border-radius: 8px;
    padding: 24px;
    background: radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.12), transparent 50%), linear-gradient(135deg, rgba(32, 16, 46, 0.95), rgba(18, 9, 28, 0.98));
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.15),
      0 8px 32px rgba(0, 0, 0, 0.4);
  }
}
</style>