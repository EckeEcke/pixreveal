<template>
  <main :class="{ 'is-wide': wideLayout }">
    <Transition name="fade" mode="out-in">
      <GameTransition v-if="showIntro" first="GAME" second="OVER" @done="handleIntroDone" />
    </Transition>

    <div class="results-card">
      <header class="gameover-header">
        <div class="gameover-titles">
          <p class="eyebrow">{{ waitingForFinalResults ? "ALMOST DONE" : "FINAL RESULTS" }}</p>
          <h1 class="headline">Game <span>Over</span></h1>
        </div>
        <div class="gameover-actions" :class="{ 'is-hidden': !showOverview }" :inert="!showOverview ? true : undefined">
            <ButtonSecondary data-sfx="back" @mouseenter="soundStore.handleHoverSound" @clicked="goBackOnline">
              <Icon icon="pixel:arrow-left" /> Leave room
            </ButtonSecondary>
            <ButtonPrimary class="pulse-btn" data-sfx="click" @mouseenter="soundStore.handleHoverSound" @clicked="playAgainOnline">
              <Icon icon="pixel:refresh-solid" /> Play Again
            </ButtonPrimary>
        </div>
      </header>

      <div ref="stageHost" class="stage-host">
      <Transition name="stage" mode="out-in" @before-leave="onStageBeforeLeave" @after-leave="handleStageLeft" @enter="onStageEnter">
        <!-- Stage 0: waiting for the other players -->
        <div v-if="waitingForFinalResults" key="waiting" class="stage waiting-results">
          <div class="waiting-summary" role="status">
            <h2><span>{{ finishedPlayersCount }}</span> of {{ activePlayers.length }} players finished</h2>
            <p>Results will appear when everyone has finished. Keep this window open.</p>
          </div>
          <LoadingAnimation />
          <section class="waiting-players" aria-labelledby="waiting-heading">
            <h2 id="waiting-heading" class="section-title">STILL PLAYING</h2>
            <PlayerDisplay
              v-for="player in pendingPlayers"
              :key="player.playerId"
              size="small"
              :name="player.username"
              :avatar-index="player.avatarIndex"
              :avatar-sprite-sheet="player.avatarSpriteSheet"
              :name-effect="player.nameEffect"
              :avatar-effect="player.avatarEffect"
            />
          </section>
        </div>

        <!-- Stage 1: everyone at once, scores count up -->
        <div v-else-if="!resultsReady" key="count" class="stage count-stage">
          <h2 class="section-title">FINAL RANKING</h2>
          <div class="players-list">
            <PlayerDisplay
              v-for="(player, index) in playersSortedByPoints"
              :key="player.playerId"
              :size="rankingSize"
              :position="countingDone ? index + 1 : undefined"
              :shiny="countingDone && index === 0"
              :name="player.username"
              :avatar-index="player.avatarIndex"
              :avatar-sprite-sheet="player.avatarSpriteSheet"
              :name-effect="player.nameEffect"
              :avatar-effect="player.avatarEffect"
              :points="animatedPoints[player.playerId] ?? 0"
              static-points-display
              :points-trend="countingUpIds.has(player.playerId) ? 'up' : null"
              :correct-answers="player.correctAnswers"
              :show-you-indicator="isMe(player.playerId)"
              :is-own-player="isMe(player.playerId)"
              :answer-history="player.answerHistory"
            />
          </div>
        </div>

        <!-- Stage 2: final overview, everything at once -->
        <div
          v-else
          key="overview"
          class="stage overview-layout"
          :class="{ 'has-highlight-data': highlights.length > 0 }"
        >
          <section class="ranking-section" aria-labelledby="ranking-heading">
            <h2 id="ranking-heading" class="section-title">FINAL RANKING</h2>
            <div class="players-list">
              <PlayerDisplay
                v-for="(player, index) in playersSortedByPoints"
                :key="player.playerId"
                :size="rankingSize"
                :position="index + 1"
                :name="player.username"
                :avatar-index="player.avatarIndex"
                :avatar-sprite-sheet="player.avatarSpriteSheet"
                :name-effect="player.nameEffect"
                :avatar-effect="player.avatarEffect"
                :points="player.points"
                static-points-display
                :correct-answers="player.correctAnswers"
                :show-you-indicator="isMe(player.playerId)"
                :is-own-player="isMe(player.playerId)"
                :answer-history="player.answerHistory"
              />
            </div>
          </section>

          <div v-if="highlights.length > 0" class="highlights-section">
            <OnlineHighlights :highlights="highlights" />
          </div>

          <div v-if="guessCount > 0" class="all-guesses">
            <button type="button" class="text-link" data-sfx="click" aria-haspopup="dialog" @mouseenter="soundStore.handleHoverSound" @click="galleryOpen = true">
              Check what everybody guessed
            </button>
          </div>

        </div>
      </Transition>
      </div>

      <ChatBar v-if="!showIntro" class="gameover-chat-bar" />
    </div>

    <OnlineGuessesModal
      v-if="galleryOpen"
      :players="playersOnline"
      :rounds="onlineStore.replayRounds"
      :game-mode="onlineStore.gameMode"
      @close="galleryOpen = false"
    />

    <WinnerAnimation
      v-if="!waitingForFinalResults && winnerPlayer"
      :show="showWinnerAnimation"
      :winner-name="winnerPlayer.username"
      :avatar-index="winnerPlayer.avatarIndex"
      :avatar-sprite-sheet="winnerPlayer.avatarSpriteSheet"
      :name-effect="winnerPlayer.nameEffect"
      :avatar-effect="winnerPlayer.avatarEffect"
      :is-winner="isMe(winnerPlayer.playerId)"
      @done="handleWinnerDone"
    />
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Icon } from "@iconify/vue";
import PlayerDisplay from "@/components/game-ui/PlayerDisplay.vue";
import OnlineHighlights from "@/components/game-ui/OnlineHighlights.vue";
import OnlineGuessesModal from "@/components/modals/OnlineGuessesModal.vue";
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue";
import WinnerAnimation from "@/components/game-ui/WinnerAnimation.vue";
import GameTransition from "@/components/game-ui/GameTransition.vue";
import ChatBar from "@/components/game-ui/ChatBar.vue";
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue";
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue";
import { workerSetTimeout, workerClearTimeout, workerSetInterval, workerClearInterval } from "@/services/workerTimers";
import { buildOnlineHighlights, getOnlineGuessSummaries } from "@/utils/onlineHighlights";
import { useChannelStore } from "@/stores/channel";
import { useOnlineStore } from "@/stores/online";
import { useGameStore } from "@/stores/game";
import { useSoundStore } from "@/stores/sound";
import { useAchievementsStore } from "@/stores/achievements";

const channelStore = useChannelStore();
const onlineStore = useOnlineStore();
const gameStore = useGameStore();
const soundStore = useSoundStore();
const achievementsStore = useAchievementsStore();
const router = useRouter();

const showIntro = ref(true);
const showWinnerAnimation = ref(false);
const winnerAnimationShown = ref(false);
const resultsReady = ref(false);
const wideLayout = ref(false);
const galleryOpen = ref(false);
const winnerSoundPlayed = ref(false);
const partySoundPlayed = ref(false);
let partySoundTimer: number | null = null;
const animatedPoints = ref<Record<string, number>>({});
const countingUpIds = ref<Set<string>>(new Set());
let countUpTimer: number | null = null;
let countUpDelayTimer: number | null = null;

const countingDone = ref(false);
const stageHost = ref<HTMLElement | null>(null);
let heightLocked = false;
let heightTimer: number | null = null;
let heightReleaseTimer: number | null = null;
let winnerTimer: number | null = null;

const SCORE_STEP_MS = 50;
// All scores count up in parallel and finish together. The duration follows the
// highest score (low scores count slowly, high scores are capped).
const COUNT_UP_MS_PER_POINT = 120;
const COUNT_UP_MIN_MS = 1500;
const COUNT_UP_MAX_MS = 3500;
let countUpTick = 0;
let countUpDurationMs = COUNT_UP_MIN_MS;
// Wait this long after the "GAME OVER" transition before the scores start counting
const COUNT_UP_DELAY_MS = 1000;
// Pause between the finished count-up (rows turn shiny) and the winner animation
const WINNER_DELAY_MS = 1400;

const isMe = (id: string) => id === channelStore.playerId;
const playersOnline = computed(() => channelStore.playersOnline);
const activePlayers = computed(() => playersOnline.value.filter(player => player.isOnline));
const pendingPlayers = computed(() => activePlayers.value.filter(player => !player.hasFinished));
const finishedPlayersCount = computed(() => activePlayers.value.filter(player => player.hasFinished).length);
const waitingForFinalResults = computed(() => pendingPlayers.value.length > 0);
const showOverview = computed(() => resultsReady.value && !waitingForFinalResults.value);
const highlights = computed(() => buildOnlineHighlights(playersOnline.value, onlineStore.replayRounds));
const guessCount = computed(() => getOnlineGuessSummaries(playersOnline.value).length);
const playersSortedByPoints = computed(() => [...playersOnline.value].sort((a, b) => b.points - a.points));
// Up to 10 players: switch to compact rows from 6 players on
const rankingSize = computed(() => (playersSortedByPoints.value.length > 5 ? "compact" : "small"));
const winnerPlayer = computed(() => playersSortedByPoints.value[0] ?? null);

const stopCounting = () => {
  workerClearInterval(countUpTimer);
  countUpTimer = null;
  soundStore.stopSound("counting");
};
const checkAndTriggerWinnerAnimation = () => {
  if (countingUpIds.value.size > 0 || winnerAnimationShown.value || !winnerPlayer.value || waitingForFinalResults.value) return;
  winnerAnimationShown.value = true;
  stopCounting();
  if (isMe(winnerPlayer.value.playerId)) void achievementsStore.unlock("win-online");
  showWinnerAnimation.value = true;
  winnerSoundPlayed.value = true;
  soundStore.playSound("winner");
};
const scheduleWinnerAnimation = () => {
  workerClearTimeout(winnerTimer);
  winnerTimer = workerSetTimeout(() => {
    winnerTimer = null;
    checkAndTriggerWinnerAnimation();
  }, WINNER_DELAY_MS);
};
const handleWinnerDone = () => {
  if (!showWinnerAnimation.value) return;
  showWinnerAnimation.value = false;
  resultsReady.value = !waitingForFinalResults.value;
};
// The card keeps its height while one stage fades out, then glides to the height of the next
// stage (after the width change has finished), so the container never collapses or snaps.
const onStageBeforeLeave = () => {
  const host = stageHost.value;
  if (!host) return;
  window.clearTimeout(heightTimer ?? undefined);
  window.clearTimeout(heightReleaseTimer ?? undefined);
  host.style.transition = "none";
  host.style.height = `${host.offsetHeight}px`;
  heightLocked = true;
};
const onStageEnter = (el: Element) => {
  const host = stageHost.value;
  if (!host || !heightLocked) return;
  heightLocked = false;
  const release = () => {
    host.style.transition = "";
    host.style.height = "";
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    release();
    return;
  }
  heightTimer = window.setTimeout(() => {
    const target = (el as HTMLElement).offsetHeight;
    host.style.transition = "height 350ms ease";
    host.style.height = `${target}px`;
    heightReleaseTimer = window.setTimeout(release, 400);
  }, 320);
};
// Widen the card only after the count-up stage has faded out, so nothing jumps
const handleStageLeft = () => {
  wideLayout.value = resultsReady.value && !waitingForFinalResults.value && highlights.value.length > 0;
};

const tickPoints = () => {
  countUpTick += 1;
  const progress = Math.min(1, (countUpTick * SCORE_STEP_MS) / countUpDurationMs);
  const stillCounting = new Set<string>();
  for (const player of playersSortedByPoints.value) {
    const next = progress >= 1 ? player.points : Math.round(player.points * progress);
    animatedPoints.value[player.playerId] = next;
    if (next < player.points) stillCounting.add(player.playerId);
  }
  countingUpIds.value = stillCounting;
  if (progress >= 1) {
    countingUpIds.value = new Set();
    stopCounting();
    countingDone.value = true;
    scheduleWinnerAnimation();
  }
};
const startCountUp = () => {
  resultsReady.value = false;
  countingDone.value = false;
  workerClearTimeout(winnerTimer);
  winnerTimer = null;
  stopCounting();
  const players = playersSortedByPoints.value;
  animatedPoints.value = Object.fromEntries(players.map(player => [player.playerId, 0]));
  countingUpIds.value = new Set(players.filter(player => player.points > 0).map(player => player.playerId));
  if (countingUpIds.value.size === 0) {
    countingDone.value = true;
    scheduleWinnerAnimation();
    return;
  }
  const maxPoints = Math.max(0, ...players.map(player => player.points));
  countUpDurationMs = Math.min(COUNT_UP_MAX_MS, Math.max(COUNT_UP_MIN_MS, maxPoints * COUNT_UP_MS_PER_POINT));
  countUpTick = 0;
  soundStore.playSound("counting");
  countUpTimer = workerSetInterval(tickPoints, SCORE_STEP_MS);
};
const handleIntroDone = () => {
  showIntro.value = false;
  soundStore.playSound("complete");
  partySoundTimer = workerSetTimeout(() => {
    partySoundTimer = null;
    if (partySoundPlayed.value || !channelStore.isHost) return;
    partySoundPlayed.value = true;
    soundStore.playSound("party");
  }, 2000);
};
watch([() => showIntro.value, () => waitingForFinalResults.value], ([intro, waiting]) => {
  if (intro) return;
  workerClearTimeout(countUpDelayTimer);
  countUpDelayTimer = null;
  if (waiting) {
    resultsReady.value = false;
    countingDone.value = false;
    workerClearTimeout(winnerTimer);
    winnerTimer = null;
    stopCounting();
    return;
  }
  countUpDelayTimer = workerSetTimeout(() => {
    countUpDelayTimer = null;
    startCountUp();
  }, COUNT_UP_DELAY_MS);
}, { immediate: true });

const playAgainOnline = () => {
  onlineStore.stopGame?.();
  gameStore.reset?.();
  router.push("/lobby");
};
const goBackOnline = () => {
  if (channelStore.isHost && channelStore.activeChannel && channelStore.playerId) {
    channelStore.activeChannel.trigger("client-host-inactive", { playerId: channelStore.playerId });
  }
  onlineStore.stopGame?.();
  channelStore.reset?.();
  router.push("/");
};
watch(() => activePlayers.value.length, (count) => {
  if (channelStore.isHost && channelStore.activeChannel && count <= 1) goBackOnline();
});

if (!onlineStore.replayRounds.length) onlineStore.replayRounds = [...gameStore.rounds];
gameStore.reset();
onMounted(() => {
  if (channelStore.mode === "party" && channelStore.onlineGameRunning) {
    router.replace("/gameover-party-player");
    return;
  }
  void achievementsStore.unlock("play-online");
});
onUnmounted(() => {
  workerClearTimeout(partySoundTimer);
  workerClearTimeout(countUpDelayTimer);
  workerClearTimeout(winnerTimer);
  window.clearTimeout(heightTimer ?? undefined);
  window.clearTimeout(heightReleaseTimer ?? undefined);
  stopCounting();
  if (winnerSoundPlayed.value) soundStore.stopSound("winner");
  if (partySoundPlayed.value) soundStore.stopSound("party");
});
</script>

<style scoped>
main { width: 600px; max-width: 100%; transition: width 300ms ease; }

.results-card {
  --pad-x: 32px;
  --pad-y: 32px;
  box-sizing: border-box;
  margin-bottom: 32px;
  padding: var(--pad-y) var(--pad-x);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  background: linear-gradient(135deg, rgba(32, 16, 46, 0.92), rgba(18, 9, 28, 0.96));
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);
  text-align: left;
}

/* Header */
.gameover-header {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 20px;
  margin-bottom: 24px;
}
.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}
.headline {
  margin: 0;
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(30px, 4vw, 46px);
  font-weight: 900;
  line-height: 1.1;
  text-align: left;
  text-shadow: none;
  text-transform: none;
}
.headline span { color: var(--primary); }

/* Slim chat bar, sticks to the bottom of the window and ends flush with the card */
.gameover-chat-bar {
  position: sticky;
  bottom: 0;
  z-index: 2;
  width: calc(100% + 2 * var(--pad-x));
  margin: 24px calc(-1 * var(--pad-x)) calc(-1 * var(--pad-y));
  border-radius: 0 0 8px 8px;
  background: rgba(22, 11, 33, 0.8);
  backdrop-filter: blur(12px);
}

/* Stages */
.stage {
  padding-top: 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.stage-host { position: relative; }
.stage-leave-active { transition: opacity 0.25s ease; }
.stage-enter-active { transition: opacity 0.4s ease 0.3s; }
.stage-enter-from, .stage-leave-to { opacity: 0; }

.section-title {
  margin: 0 0 12px;
  color: rgba(255, 255, 255, 0.55);
  font-size: 26px;
  font-weight: 800;
  letter-spacing: 0.08em;
  line-height: 1.4;
  text-align: left;
  text-shadow: none;
  text-transform: uppercase;
}

.players-list { display: grid; gap: 6px; }
.results-card :deep(.player-hud) { min-width: 0; }

/* Overview */
.overview-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px 32px;
}
.ranking-section, .highlights-section { min-width: 0; }

.gameover-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; width: 100%; transition: opacity 0.4s ease 0.3s, visibility 0s linear 0.3s; }
.gameover-actions.is-hidden { position: absolute; opacity: 0; visibility: hidden; transition: opacity 0.25s ease, visibility 0s linear 0.25s; }
.gameover-actions :is(.btn-primary, .btn-secondary) { width: 100%; min-width: 0; min-height: 48px; padding: 10px 16px; box-sizing: border-box; font-size: 15px; }

.all-guesses { text-align: left; }
.text-link { padding: 0; border: 0; background: none; color: rgba(255, 255, 255, 0.75); font: inherit; font-size: 14px; font-weight: 600; text-decoration: underline; text-underline-offset: 4px; text-decoration-color: rgba(255, 255, 255, 0.35); cursor: pointer; transition: color 0.2s, text-decoration-color 0.2s; }
.text-link:hover { color: #fff; text-decoration-color: #fff; }
.text-link:focus-visible { outline: 2px solid #fff; outline-offset: 4px; border-radius: 2px; }

/* Waiting */
.waiting-results { display: flex; flex-direction: column; gap: 24px; }
.waiting-summary h2 { margin: 0 0 8px; font-size: 20px; line-height: 1.4; text-shadow: none; }
.waiting-summary h2 span { color: var(--primary); }
.waiting-summary p { margin: 0; line-height: 1.5; color: rgba(255, 255, 255, 0.7); font-size: 14px; }
.waiting-players { display: grid; gap: 6px; }
.waiting-players h2 { margin-bottom: 6px; }

@media (min-width: 640px) { .gameover-actions { width: auto; grid-template-columns: repeat(2, auto); } }
@media (min-width: 1024px) {
  main.is-wide { width: 1100px; }
  /* Ranking on the left (up to 10 rows), highlights on the right */
  .overview-layout.has-highlight-data { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .has-highlight-data .ranking-section { grid-column: 1; grid-row: 1; }
  .has-highlight-data .highlights-section { grid-column: 2; grid-row: 1; }
  .has-highlight-data .all-guesses { grid-column: 2; grid-row: 2; margin-top: -12px; }
}
@media (max-width: 768px) { .results-card { --pad-x: 20px; --pad-y: 24px; } }
@media (max-width: 400px) { .results-card { --pad-x: 16px; } }
@media (prefers-reduced-motion: reduce) {
  main, .stage-enter-active, .stage-leave-active, .gameover-actions { transition: none; }
}
</style>