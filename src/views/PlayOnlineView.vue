<template>
  <div>
    <LoadingOverlay :show="channelStore.isLoading" />

    <div class="online-wrapper">
      <div class="back-btn-wrapper">
        <button class="back-btn" @click="$router.push('/')" data-sfx="back">
          <Icon icon="pixel:angle-left-solid" />
        </button>
      </div>

      <main class="page">
        <div class="setup-card card" :class="{ 'card-join': selectedRole === 'join' }">
          <MinimalSettings :hide-keyboard="true" />
          <p class="eyebrow">{{ selectedRole === "host" ? "CREATE A GAME" : "JOIN A GAME" }}</p>
          <h1 class="headline">Online Multiplayer</h1>

          <div class="card-grid">
            <section
              class="panel panel-left"
              aria-label="Online game setup"
            >
              <div
                v-if="selectedRole === 'host'"
                class="host-settings"
              >
                <GameSettingsPanel
                  :online-game-mode="onlineStore.gameMode"
                  @online-game-mode-change="setGameMode"
                />
              </div>

              <div
                v-if="selectedRole === 'join'"
                class="setup-section"
              >
                <h3>YOUR PLAYER</h3>
                <div class="player-info-wrapper">
                  <div
                    class="player-avatar"
                    :class="playerStore.playerAvatarEffect"
                    :style="avatarStyle"
                    @click="showAvatarModal = true"
                  >
                    <Icon
                      icon="pixel:pencil"
                      class="edit-badge"
                    />
                  </div>

                  <div
                    class="player-name"
                    @click="showAvatarModal = true"
                  >
                    <span :class="nameEffectClass">
                      {{ playerStore.playerName || "SET PLAYER NAME" }}
                    </span>
                    <span class="info-text">CLICK TO EDIT YOUR AVATAR</span>
                  </div>
                </div>
              </div>

              <ButtonPrimary 
                v-if="selectedRole === 'host'"
                class="primary-btn"
                data-sfx="click"
                @click="hostGame"
              >
                CREATE ROOM
              </ButtonPrimary>

              <div
                v-else
                class="join-container"
              >
                <h3>ROOM ID</h3>

                <div>
                  <RoomIdInput
                    ref="roomIdRef"
                    v-model="joinRoomId"
                    :length="ROOM_ID_LENGTH"
                    :error="joinError"
                    :disabled="channelStore.isLoading"
                    @submit="submitJoin"
                  />
                   <ButtonPrimary
                    class="terminal-btn primary-btn"
                    size="lg"
                    :disabled="
                      !joinRoomId ||
                      joinRoomId.length !== ROOM_ID_LENGTH
                    "
                    data-sfx="click"
                    @clicked="joinGame"
                  >
                    JOIN ROOM
                  </ButtonPrimary>
                </div>
              </div>

              <p v-if="selectedRole === 'host'" class="switch-link">
                Already got a code?
                <RouterLink to="/play-online/join" data-sfx="click">Join here</RouterLink>
              </p>
              <p v-else class="switch-link">
                Want to create a room instead?
                <RouterLink to="/play-online" data-sfx="click">Create one here</RouterLink>
              </p>
            </section>

            <section v-if="selectedRole === 'host'">
              <OnlineModeInfo class="online-info" />
            </section>
          </div>
        </div>
      </main>
    </div>

    <!-- Teleportiert, damit position: fixed auf den Viewport bezogen bleibt. -->
    <Teleport to="body">
      <PlayerEditModal
        v-if="showAvatarModal"
        @btn-click="showAvatarModal = false"
        @close="showAvatarModal = false"
      />
    </Teleport>
  </div>
</template>

<script setup>
import {
  computed,
  onMounted,
  ref,
  watch,
} from "vue";
import { Icon } from "@iconify/vue";
import { usePlayerStore } from "@/stores/player";
import { useSoundStore } from "@/stores/sound";
import { useGameStore } from "@/stores/game";
import { useConfigStore } from "@/stores/config";
import { useChannelStore } from "@/stores/channel";
import { useOnlineStore } from "@/stores/online";
import LoadingOverlay from "@/components/page-layout/LoadingOverlay.vue";
import { getAvatarStyle } from "@/utils/avatar";
import PlayerEditModal from "@/components/modals/PlayerEditModal.vue";
import { ROOM_ID_LENGTH } from "@/utils/crypto";
import { useRoute } from "vue-router";
import OnlineModeInfo from "@/components/page-ui/OnlineModeInfo.vue";
import RoomIdInput from "@/components/page-ui/RoomIdInput.vue";
import GameSettingsPanel from "@/components/page-ui/GameSettingsPanel.vue";
import MinimalSettings from "@/components/page-ui/MinimalSettings.vue";
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue";

const showAvatarModal = ref(false);

const playerStore = usePlayerStore();
const configStore = useConfigStore();
const soundStore = useSoundStore();
const channelStore = useChannelStore();
const onlineStore = useOnlineStore();
const { prepareGame } = useGameStore();
const route = useRoute();

const joinRoomId = ref("");
// Die Rolle kommt aus der Route (/play-online = Create, /play-online/join = Join).
const selectedRole = computed(() => (route.meta.role === "join" ? "join" : "host"));
const setGameMode = (mode) => {
  onlineStore.gameMode = mode;
};

watch(
  selectedRole,
  (role) => {
    channelStore.isHost = role === "host";
  },
  { immediate: true },
);

onMounted(() => {
  channelStore.setMode("regular");
});

watch(
  () => route.query.id,
  (value) => {
    if (typeof value === "string") {
      joinRoomId.value = value;
    }
  },
  { immediate: true },
);

const avatarStyle = computed(() => {
  return getAvatarStyle(playerStore.avatarIndex, playerStore.avatarSpriteSheet);
});
const nameEffectClass = computed(() =>
  playerStore.playerNameEffect === "none"
    ? undefined
    : `name-effect-${playerStore.playerNameEffect}`,
);

const hostGame = async () => {
  if (!(await configStore.ensureUgcReady())) return;
  channelStore.setMode("regular");
  soundStore.playSound("click");

  const playerId = playerStore.controllerId;

  channelStore.playerId = playerId;
  channelStore.isLoading = true;

  channelStore.loadingText = "CREATING ONLINE GAME...";

  prepareGame(configStore.revealTime);

  channelStore.hostSession({
    playerId,
    username: playerStore.playerName,
    avatarIndex: playerStore.avatarIndex,
    avatarSpriteSheet: playerStore.avatarSpriteSheet,
    nameEffect: playerStore.playerNameEffect,
    avatarEffect: playerStore.playerAvatarEffect,
    isHost: true,
    rounds: configStore.maxRounds,
    revealTime: configStore.revealTime,
  });
};

const joinError = ref("");

const submitJoin = () => {
  if (joinRoomId.value.length === ROOM_ID_LENGTH) joinGame();
};

const joinGame = () => {
  if (!joinRoomId.value) return;

  channelStore.setMode("regular");
  soundStore.playSound("click");

  const playerId = playerStore.controllerId;

  channelStore.playerId = playerId;
  channelStore.isLoading = true;
  channelStore.loadingText = "JOINING...";

  channelStore.joinSession(
    {
      playerId,
      username: playerStore.playerName,
      avatarIndex: playerStore.avatarIndex,
      avatarSpriteSheet: playerStore.avatarSpriteSheet,
      nameEffect: playerStore.playerNameEffect,
      avatarEffect: playerStore.playerAvatarEffect,
      isHost: false,
    },
    joinRoomId.value.toUpperCase().trim(),
  );
};
</script>

<style scoped>
.online-wrapper {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.page {
  width: 100%;
  display: flex;
  justify-content: center;
  padding: 16px 0;
}

.card {
  width: 100%;
  max-width: 500px;
  position: relative;
  overflow: hidden;
  border-radius: 8px;
  background: radial-gradient(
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
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.15),
    0 8px 32px rgba(0, 0, 0, 0.4);
  padding: 32px;
  box-sizing: border-box;
}

/* =========================================================
   HEADLINE (Stil der SEO-Landingpages)
   ========================================================= */

.setup-card .headline {
  margin: 0 0 28px;
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(30px, 4vw, 46px);
  font-weight: 900;
  line-height: 1.12;
  letter-spacing: -0.035em;
  text-align: left;
  text-transform: none;
  text-shadow: none;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  line-height: 1.5;
  letter-spacing: 0.12em;
  text-align: left;
}

.headline > span {
  color: var(--primary);
}

.primary-btn {
  margin-top: 0px;
  height: 64px;
  width: 100%;
  font-size: 18px;
}

.card-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
}

.panel {
  min-width: 0;
}

.host-settings {
  margin: 20px 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.rounds-selection {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.selection-label {
  font-size: 0.85rem;
  color: var(--primary);
  text-transform: uppercase;
  text-align: left;
}

.radio-group {
  display: flex;
  gap: 10px;
}

.radio-item {
  flex: 1;
  cursor: pointer;
}

.radio-item input {
  display: none;
}

.radio-button {
  display: block;
  text-align: center;
  padding: 10px 0;
  border: 2px solid var(--border-color);
  color: #fff;
  font-size: 12px;
  transition: all 0.2s ease;
}

.radio-item:hover .radio-button {
  border-color: #666;
}

.radio-item input:checked + .radio-button {
  background: var(--primary);
  border-color: var(--primary);
  color: #000;
  font-size: 13px;
  font-weight: 700;
  transform: translateY(-2px);
}

.radio-item input:disabled + .radio-button {
  cursor: not-allowed;
  opacity: 0.2;
  filter: grayscale(1);
  border-style: dotted;
  transform: none;
  box-shadow: none;
}

.radio-item:has(input:disabled) {
  cursor: not-allowed;
}

.terminal-btn {
  margin-top: 16px;
  transition: all 0.2s;
  animation: pulse 3s infinite;
  width: 100%;
}

.terminal-btn:disabled {
  animation: none;
}

.setup-section {
  margin: 24px 0;
}

.setup-section h3,
.join-container h3 {
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 1.4;
}

.host-info {
  margin: 32px 0;
}

.player-info-wrapper {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16px;
  cursor: pointer;
}

.player-avatar {
  position: relative;
  width: 72px;
  height: 72px;
  background-color: #2d3748;
  border-radius: 8px;
  transition: transform 0.2s ease;
}

.player-info-wrapper:hover .player-avatar {
  transform: scale(1.05);
  border-color: var(--primary);
}

.edit-badge {
  position: absolute;
  right: -8px;
  bottom: -8px;
  background: var(--primary);
  border-radius: 50%;
  padding: 4px;
  font-size: 18px;
  color: white;
  animation: pulse 3s infinite;
}

.player-name {
  display: flex;
  flex-direction: column;
  gap: 4px;
  justify-content: center;
  align-items: flex-start;
  text-transform: uppercase;
  font-size: 18px;
  font-weight: 700;
  color: #fff;

  .info-text {
    font-size: 14px;
    font-weight: 400;
    text-transform: none;
    opacity: 0.7;
  }
}


/* =========================================================
   RESPONSIVE
   ========================================================= */

.back-btn-wrapper {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
}

@media (min-width: 1024px) {
  .card {
    max-width: 1000px;
  }

  .card-grid {
    grid-template-columns: 1fr 1fr;
    gap: 64px;
    align-items: start;
  }
}

/* =========================================================
   SWITCH LINK (Create <-> Join)
   ========================================================= */

.switch-link {
  margin: 16px 0 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 14px;
  line-height: 1.5;
  text-align: center;
}

.switch-link a {
  color: #fff;
  font-weight: 700;
  text-decoration: none;
}

.switch-link a:hover,
.switch-link a:focus-visible {
  text-decoration: underline;
}

/* Join-Seite: schmal und einspaltig */
.card.card-join {
  max-width: 500px;
}

.card-join .card-grid {
  grid-template-columns: 1fr;
}
</style>