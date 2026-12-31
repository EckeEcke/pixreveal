<template>
  <div class="home-content-wrapper">
    <HeaderApp :twitch-live="isTwitchLive" />
    <LoadingOverlay :show="channelStore.isLoading" />
    <GameManual
      v-show="configStore.showManual"
      @close="configStore.closeManual"
    />
    <main v-show="!configStore.showManual" class="home-container">
      <section class="setup-card">
        <div class="content-wrapper">
          <div class="mode-section">
            <!-- Hero: Play now + Code-Eingabe -->
            <HomeHero class="o1" @play="startClassic" />

            <!-- Reihe 1: Online | Party -->
            <div class="mp">
              <router-link
                to="/play-online"
                data-sfx="click"
                class="tile-link o3"
              >
                <SelectionTile
                  size="lg"
                  icon-name="pixel:globe-solid"
                  btn-text="ONLINE MULTIPLAYER"
                  sub-title="Play online together from anywhere"
                  btn-color="var(--neon-cyan)"
                  :feature-badges="['Private rooms', 'Join via link']"
                  :max-players="10"
                />
              </router-link>

              <router-link
                to="/play-party"
                data-sfx="click"
                class="tile-link o4"
              >
                <SelectionTile
                  size="lg"
                  icon-name="pixel:users-solid"
                  btn-text="PARTY MULTIPLAYER"
                  sub-title="Local party game for your group"
                  btn-color="var(--neon-yellow)"
                  :max-players="10"
                  :feature-badges="['No app', 'Phone as controller']"
                />
              </router-link>
            </div>

            <!-- Reihe 2: Trailer | Daily + Singleplayer -->
            <div class="row2">
              <YoutubeEmbed
                class="o7"
                video-id="YQl5jOqm2n0"
                thumbnail-url="/assets/images/trailer-preview.webp"
                badge="Trailer"
              />

              <div class="stack">
                <SelectionTile
                  class="o5"
                  data-sfx="click"
                  :icon-name="
                    dailyStore.hasPlayedToday
                      ? 'pixel:numbered-list-solid'
                      : 'pixel:star-solid'
                  "
                  :max-players="1"
                  :btn-function="startDaily"
                  btn-text="DAILY CHALLENGE"
                  :sub-title="
                    dailyStore.hasPlayedToday
                      ? 'Check today\'s leaderboard'
                      : 'New set and leaderboard daily'
                  "
                  btn-color="var(--neon-orange)"
                  :loading="isDailyPending"
                  :corner-text="timeLeft"
                />

                <router-link
                  to="/singleplayer"
                  data-sfx="click"
                  class="tile-link o6"
                >
                  <SelectionTile
                    icon-name="pixel:user-solid"
                    btn-text="SINGLEPLAYER MODES"
                    sub-title="More ways to play solo"
                    btn-color="var(--neon-mint)"
                    :feature-badges="['4 game modes', 'Instant start']"
                    :max-players="1"
                  />
                </router-link>
              </div>
            </div>

            <!-- Reihe 3: Top player + Quick links | Editor + Streamer mode -->
            <div class="row3">
              <div class="bento-card o10">
                <TopPlayer />
                <QuickLinks />
              </div>

              <div class="stack">
                <router-link
                  to="/editor"
                  data-sfx="click"
                  class="tile-link o8"
                >
                  <SelectionTile
                    icon-name="pixel:pencil-solid"
                    btn-text="PIXEL ART EDITOR"
                    sub-title="Draw your own pixel art and get it into the game"
                    btn-color="var(--neon-pink)"
                    :feature-badges="['16×16 canvas', 'No login required']"
                  />
                </router-link>

                <router-link
                  to="/stream"
                  data-sfx="click"
                  class="tile-link o9"
                >
                  <SelectionTile
                    icon-name="fa6-brands:twitch"
                    btn-text="STREAMER MODE"
                    sub-title="Let your chat play along on Twitch or YouTube"
                    btn-color="#a970ff"
                    :feature-badges="['Twitch & YouTube', 'Chat plays along']"
                  />
                </router-link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
    <FooterApp :twitch-live="isTwitchLive" />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from "vue";
import { usePlayerStore } from "@/stores/player";
import { getRandomUserName } from "@/utils/random";
import LoadingOverlay from "@/components/page-layout/LoadingOverlay.vue";
import GameManual from "@/components/modals/GameManual.vue";
import { useChannelStore } from "@/stores/channel";
import { useConfigStore } from "@/stores/config";
import { useGameStore } from "@/stores/game";
import FooterApp from "@/components/page-layout/FooterApp.vue";
import HeaderApp from "@/components/page-layout/HeaderApp.vue";
import SelectionTile from "@/components/page-ui/SelectionTile.vue";
import TopPlayer from "@/components/game-ui/TopPlayer.vue";
import YoutubeEmbed from "@/components/page-ui/YoutubeEmbed.vue";
import StepsComponent from "@/components/page-ui/StepsComponent.vue";
import QuickLinks from "@/components/page-ui/QuickLinks.vue";
import { useDailyStore } from "@/stores/daily";
import { useRouter } from "vue-router";
import { useDailyCountDown } from "@/composables/useDailyCountDown";
import HomeHero from "@/components/page-ui/HomeHero.vue";

const channelStore = useChannelStore();
const playerStore = usePlayerStore();
const configStore = useConfigStore();
const dailyStore = useDailyStore();
const isFullscreen = ref(!!document.documentElement.fullscreenElement);
channelStore.playerId = playerStore.controllerId;
const { prepareGame, createRounds, resetAndStartGame } = useGameStore();
const { timeLeft } = useDailyCountDown();
const isTwitchLive = ref(false);

const router = useRouter();

const isDailyPending = ref(false);
let stopDailyWatch = null;

const proceedToDaily = () => {
  prepareGame(10, dailyStore.dailyRounds);
  playerStore.gameMode = dailyStore.mode;
  router.push(dailyStore.hasPlayedToday ? "/rankings-daily" : "/daily");
};

const startDaily = () => {
  if (isDailyPending.value) return;

  // Daten schon da -> direkt weiter
  if (!dailyStore.isLoading) {
    proceedToDaily();
    return;
  }

  // Daten laden noch -> Loading-State, danach automatisch weiter
  isDailyPending.value = true;
  stopDailyWatch = watch(
    () => dailyStore.isLoading,
    (loading) => {
      if (loading) return;
      stopDailyWatch?.();
      stopDailyWatch = null;
      isDailyPending.value = false;
      proceedToDaily();
    },
  );
};

const startClassic = () => {
  resetAndStartGame(createRounds(10));
  playerStore.gameMode = "classic";
  router.push("/classic");
};

const setUser = () =>
  playerStore.setUser({
    username: playerStore.playerName || getRandomUserName(),
    avatar: playerStore.avatarIndex,
  });

setUser();

if (document.fullscreenElement) isFullscreen.value = true;

const updateFullscreenStatus = () => {
  isFullscreen.value = !!document.fullscreenElement;
};

// Twitch-Status erst nach dem ersten Paint abrufen (nicht kritisch fuer den Render)
let idleHandle = null;
let timeoutHandle = null;

const loadTwitchStatus = () =>
  fetch("/api/twitch-live")
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      isTwitchLive.value = data?.live === true;
    })
    .catch(() => {
      isTwitchLive.value = false;
    });

onMounted(() => {
  document.addEventListener("fullscreenchange", updateFullscreenStatus);

  if ("requestIdleCallback" in window) {
    idleHandle = requestIdleCallback(loadTwitchStatus, { timeout: 4000 });
  } else {
    timeoutHandle = setTimeout(loadTwitchStatus, 2000);
  }
});

onUnmounted(() => {
  stopDailyWatch?.();
  if (idleHandle !== null) cancelIdleCallback(idleHandle);
  if (timeoutHandle !== null) clearTimeout(timeoutHandle);
  document.removeEventListener("fullscreenchange", updateFullscreenStatus);
});
</script>

<style scoped>
h1 {
  margin-bottom: 0;
  font-size: 24px;

  @media (max-width: 360px) {
    font-size: 18px;
  }
}

h2 {
  font-family: "8bit";
  margin: 0;
  margin-bottom: 32px;
  text-align: center;
}

.home-content-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 95vh;
  width: 100%;
}

.home-container {
  display: flex;
  flex-direction: column;
  place-items: center;
  width: 100%;
  padding: 16px 16px 0;
}

.setup-card {
  position: relative;
  width: 100%;
  max-width: 700px;
  box-sizing: border-box;

  h2 {
    color: var(--white);
  }

  @media (min-width: 1024px) {
    max-width: 1000px;
  }
}

.tile-link {
  min-width: 0;
  text-decoration: none;
}

.tile-link button {
  width: 100%;
}

.content-wrapper {
  margin: 0;
  display: grid;
  grid-template-columns: 1fr;
}

@media (min-width: 1024px) {
  .content-wrapper {
    grid-template-columns: 1fr;
  }
}

.mode-section {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
  padding-top: 16px;

  @media (min-width: 576px) {
    gap: 16px;
  }
}

.bento-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
  background:
    radial-gradient(
      circle at 50% 50%,
      rgba(168, 85, 247, 0.12),
      transparent 50%
    ),
    linear-gradient(
      135deg,
      rgba(32, 16, 46, 0.95),
      rgba(18, 9, 28, 0.98)
    );
  backdrop-filter: blur(12px);
  padding: 24px;
  border-radius: 8px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.35),
    0 8px 24px rgba(0, 0, 0, 0.35);
}

/* Mobile: alle Inhalte einzeln untereinander */
@media (max-width: 575px) {
  .mp,
  .row2,
  .row3,
  .stack {
    display: contents;
  }

  .o1 { order: 1; }
  .o3 { order: 3; }
  .o4 { order: 4; }
  .o5 { order: 5; }
  .o6 { order: 6; }
  .o7 { order: 7; }
  .o8 { order: 8; }
  .o9 { order: 9; }
  .o10 { order: 10; }
}

/* Mittlere Breakpoints: äußere Reihen bleiben erhalten */
@media (min-width: 576px) and (max-width: 1023px) {
  .mp {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .row2,
  .row3 {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .stack {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}

/* Desktop: Bento-Layout */
@media (min-width: 1024px) {
  .mp {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }

  .row2,
  .row3 {
    display: grid;
    grid-template-columns: 600px 1fr;
    gap: 16px;
  }

  .stack {
    display: grid;
    grid-template-columns: 1fr;
    grid-template-rows: repeat(2, 1fr);
    gap: 16px;
  }
}
</style>