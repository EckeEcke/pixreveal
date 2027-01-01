<template>
  <ModalWrapper @close="emit('close')">
    <button
      class="close-btn"
      type="button"
      aria-label="Close stats"
      data-sfx="back"
      @click="emit('close')"
    >
      <Icon icon="pixel:window-close-solid" />
    </button>

    <header class="stats-header">
      <p class="eyebrow">YOUR JOURNEY</p>
      <h2>Player <span>Stats</span></h2>
    </header>

    <div class="stats-list">
      <div class="stat-row stat-row--stars">
        <Icon icon="pixel:star-solid" class="stat-icon" />
        <span>STARS COLLECTED</span>
        <strong>{{ cumulativeStars }}</strong>
      </div>
      <div class="stat-row stat-row--score">
        <Icon icon="pixel:crown-solid" class="stat-icon" />
        <span>BEST SINGLEPLAYER SCORE</span>
        <strong>{{ stats.bestSingleplayerScore }}</strong>
      </div>
      <div class="stat-row stat-row--games">
        <Icon icon="pixel:play-solid" class="stat-icon" />
        <span>GAMES PLAYED</span>
        <strong>{{ stats.gamesPlayed }}</strong>
      </div>
      <div class="stat-row stat-row--answers">
        <Icon icon="pixel:check" class="stat-icon" />
        <span>ANSWER RATE</span>
        <strong>{{ answerRate }}%</strong>
      </div>
      <div class="stat-row stat-row--party">
        <Icon icon="pixel:trophy-solid" class="stat-icon" />
        <span>PARTY WINS</span>
        <strong>{{ stats.partyWins }}</strong>
      </div>
      <div class="stat-row stat-row--online">
        <Icon icon="pixel:trophy-solid" class="stat-icon" />
        <span>ONLINE WINS</span>
        <strong>{{ stats.onlineWins }}</strong>
      </div>
    </div>
  </ModalWrapper>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Icon } from "@iconify/vue";
import ModalWrapper from "@/components/modals/ModalWrapper.vue";
import { getCumulativeStars } from "@/utils/cumulativeStars";
import { getPlayerStats } from "@/utils/playerStats";

const emit = defineEmits<{ close: [] }>();
const stats = ref(getPlayerStats());
const cumulativeStars = ref(getCumulativeStars());
const answerRate = computed(() =>
  stats.value.answeredQuestions > 0
    ? Math.round((stats.value.correctAnswers / stats.value.answeredQuestions) * 100)
    : 0,
);
</script>

<style scoped>
.stats-header {
  margin-bottom: 18px;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.stats-header h2 {
  margin: 0;
  color: #fff;
  font-size: clamp(24px, 6vw, 30px);
  line-height: 1.1;
}

.stats-header h2 span {
  color: var(--primary);
}

.stats-list {
  display: grid;
  gap: 8px;
}

.stat-row {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.04);
}

.stat-row > span {
  color: rgba(255, 255, 255, 0.55);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.stat-row > strong {
  color: #fff;
  font-size: 22px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.stat-icon {
  font-size: 20px;
}

.stat-row--stars .stat-icon,
.stat-row--score .stat-icon {
  color: var(--neon-yellow, #ffe34d);
}

.stat-row--games .stat-icon {
  color: var(--neon-cyan);
}

.stat-row--answers .stat-icon {
  color: var(--neon-mint);
}

.stat-row--party .stat-icon {
  color: var(--neon-yellow, #ffe34d);
}

.stat-row--online .stat-icon {
  color: var(--neon-yellow, #ffe34d);
}
</style>
