<template>
  <main>
    <Transition name="fade" mode="out-in">
      <GameTransition
        v-if="showIntro"
        first="GAME"
        second="OVER"
        @done="handleIntroDone"
      />
    </Transition>
    <div class="party-wrapper">
      <div class="results-card party-results-card">
        <h1 class="logo">PARTY <span>OVER</span></h1>
        <TopPlayerDisplay
          :avatar-index="ownPlayer.avatarIndex"
          :avatar-sprite-sheet="ownPlayer.avatarSpriteSheet"
          :avatar-effect="ownPlayer.avatarEffect"
          :name="ownPlayer.username"
          :name-effect="ownPlayer.nameEffect"
          :score="ownPlayer.points"
          is-own-player
          class="top-player"
        />
        <div class="party-actions">
          <ButtonPrimary
            class="btn-primary pulse-btn"
            data-sfx="click"
            @mouseenter="soundStore.handleHoverSound"
            @clicked="playAgain"
          >
            <Icon icon="pixel:refresh-solid" /> Play again</ButtonPrimary
          >
          <ButtonSecondary
            class="btn-secondary"
            data-sfx="back"
            @mouseenter="soundStore.handleHoverSound"
            @clicked="goBack"
          >
            <Icon icon="pixel:arrow-left" /> Go back
          </ButtonSecondary>
        </div>
        <EmojiButtons
          class="party-over-reactions"
          :emoji-cooldown="emojiCooldown"
          :connection-stale="partyStore.connectionStale"
          :emoji-options="gameOverEmojiOptions"
          reduced
          @clicked="sendEmoji"
        />
      </div>
    </div>
    <WinnerAnimation
      v-if="winnerPlayer"
      :show="showWinnerAnimation"
      :winner-name="winnerPlayer.username"
      :avatar-index="winnerPlayer.avatarIndex"
      :avatar-sprite-sheet="winnerPlayer.avatarSpriteSheet"
      :name-effect="winnerPlayer.nameEffect"
      :avatar-effect="winnerPlayer.avatarEffect"
      :is-winner="isWinner"
      @done="showWinnerAnimation = false"
    />
  </main>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Icon } from "@iconify/vue";
import TopPlayerDisplay from "@/components/game-ui/TopPlayerDisplay.vue";
import GameTransition from "@/components/game-ui/GameTransition.vue";
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue";
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue";
import { workerClearTimeout } from "@/services/workerTimers";
import { useChannelStore } from "@/stores/channel";
import { useGameStore } from "@/stores/game";
import { usePartyStore } from "@/stores/party";
import { usePlayerStore } from "@/stores/player";
import { useSoundStore } from "@/stores/sound";
import { useAchievementsStore } from "@/stores/achievements";
import { recordAnswerStats, recordCompletedGame, recordWin } from "@/utils/playerStats";
import WinnerAnimation from "@/components/game-ui/WinnerAnimation.vue";
import EmojiButtons from "@/components/game-ui/EmojiButtons.vue";

const channelStore = useChannelStore();
const partyStore = usePartyStore();
const playerStore = usePlayerStore();
const gameStore = useGameStore();
const soundStore = useSoundStore();
const achievementsStore = useAchievementsStore();
const router = useRouter();

const showIntro = ref(true);
const showWinnerAnimation = ref(false);

let partySoundTimer = null;

const partyPlayersSorted = computed(() =>
  [...partyStore.players].sort((a, b) => b.points - a.points),
);

const winnerPlayer = computed(() => partyPlayersSorted.value[0] ?? null);

const isWinner = computed(
  () => winnerPlayer.value?.playerId === channelStore.playerId,
);

onMounted(() => {
  void achievementsStore.unlock("play-party");
  recordCompletedGame("party");
  recordAnswerStats(
    ownPlayer.value.correctAnswers,
    ownPlayer.value.correctAnswers + ownPlayer.value.wrongAnswers,
  );
});

watch(
  isWinner,
  (won) => {
    if (won) {
      void achievementsStore.unlock("win-party");
      recordWin("party");
    }
  },
  { immediate: true },
);

const gameOverEmojiOptions = computed(() =>
  isWinner.value
    ? ["🙇", "🏆", "😎", "😁"]
    : ["👏", "😭", "😆", "💩"],
);

const handleIntroDone = () => {
  showIntro.value = false;
  soundStore.playSound("complete");
  if (winnerPlayer.value) showWinnerAnimation.value = true;
};

onUnmounted(() => {
  if (partySoundTimer) {
    workerClearTimeout(partySoundTimer);
    partySoundTimer = null;
  }
  soundStore.stopSound("party");
});

const playAgain = () => {
  partyStore?.reset?.({ keepEvents: true });
  gameStore.reset?.();
  router.push("/party-lobby");
};

const goBack = () => {
  partyStore?.reset?.();
  channelStore.reset?.();
  router.push("/");
};

const ownPlayer = computed(() => {
  return (
    partyStore.players.find((p) => p.playerId === channelStore.playerId) || {
      username: "Unknown",
      avatarIndex: 0,
      points: 0,
    }
  );
});

const emojiCooldown = ref(false);
const EMOJI_COOLDOWN_MS = 1000;

const sendEmoji = (emoji) => {
  if (emojiCooldown.value) return;
  if (partyStore.isFrozen) return;
  partyStore.sendEmoji(emoji);
  emojiCooldown.value = true;
  setTimeout(() => (emojiCooldown.value = false), EMOJI_COOLDOWN_MS);
};
</script>

<style scoped>
main {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
max-width: 600px;
  overflow: hidden;
  box-sizing: border-box;
}

.party-wrapper {
  width: 100%;
  box-sizing: border-box;
  margin: 0 auto;
}

.btn-primary {
  animation: arcadeBlink 1.4s infinite;
}

.btn-primary,
.btn-secondary {
  width: 100%;
  @media (min-width: 500px) {
    width: calc(50% - 8px);
  }
  box-sizing: border-box;
  min-width: 0;
}

.results-card {
  position: relative;
  width: 100%;
  box-sizing: border-box;
  padding: 16px 0 8px;
  text-align: center;
  .rank-prophet {
    margin: 0 auto 16px;
  }
}

/* Ab 576px: Karte mit Hintergrund, Rand und Glanz-Effekt (mobil nur der Inhalt) */
@media (min-width: 576px) {
  .results-card {
    overflow: hidden;
    border-radius: 8px;
    background: radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.12), transparent 50%), linear-gradient(135deg, rgba(32, 16, 46, 0.95), rgba(18, 9, 28, 0.98));
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.15),
      0 8px 32px rgba(0, 0, 0, 0.4);
    padding: clamp(16px, 5vw, 32px);
  }

  .results-card::after {
    content: "";
    position: absolute;
    top: -50%;
    left: -60%;
    width: 30%;
    height: 300%;
    background: rgba(255, 255, 255, 0.2);
    transform: rotate(30deg);
    animation: shine 4s 1 forwards;
  }
}

.party-results-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 8px 0 16px;
}

.party-subtitle {
  font-size: 20px;
  font-weight: 700;
  margin-top: 0;
  text-transform: uppercase;
  letter-spacing: 3px;
  color: var(--neon-pink);
}

.party-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
  width: 100%;
  min-width: 0;
  margin-block: 8px;
}

.party-results-card .party-over-reactions {
  width: 100%;
  min-width: 0;
  margin: 0;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 12px;
}

.rank-prophet {
  color: #ffcc00;
  text-shadow: 0 0 10px rgba(255, 204, 0, 0.8);
  animation: floating 2s ease-in-out infinite;
  font-weight: bold;
  font-size: 24px;
}

.logo {
  margin-bottom: 16px;
}

.top-player {
  margin: 0px auto;
}
</style>