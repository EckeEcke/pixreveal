<template>
  <div>
    <LoadingOverlay :show="channelStore.isLoading" />

    <div ref="wrapperRef" class="scale-wrapper">
      <div class="back-btn-wrapper">
        <button class="back-btn" @click="$router.push('/')" data-sfx="back">
          <Icon icon="pixel:angle-left-solid" />
        </button>
      </div>

      <main class="page">
        <div class="setup-card card">
          <MinimalSettings :hide-keyboard="true" />
          <p class="eyebrow">CREATE OR JOIN A GAME</p>
          <h1 class="headline">Party Multiplayer</h1>

          <div class="card-grid">
            <section class="panel panel-left" aria-label="Party setup">

              <!-- HOST / JOIN TOGGLE -->
              <div
                class="role-toggle"
                :class="`role-${selectedRole}`"
              >
                <button
                  :class="{ active: selectedRole === 'host' }"
                  @click="setRole('host')"
                  data-sfx="click"
                >
                  HOST
                </button>

                <button
                  :class="{ active: selectedRole === 'join' }"
                  @click="setRole('join')"
                  data-sfx="click"
                >
                  JOIN
                </button>
              </div>

              <div v-if="selectedRole === 'host'" class="host-settings">
                <div v-if="isScreenTooSmallForHost" class="screen-warning">
                  <Icon icon="pixel:exclamation-triangle" />
                  <span>
                    For hosting Party Mode, a bigger screen is required — try a TV
                    or laptop instead. You can still join a party match or host an
                    online game with this device.
                  </span>
                </div>

                <GameSettingsPanel
                  v-if="!isScreenTooSmallForHost"
                  :party-layout="true"
                />

              </div>

              <div v-if="selectedRole !== 'host'" class="setup-section">
                <h3>YOUR PLAYER</h3>

                <div class="player-info-wrapper">
                  <div
                    class="player-avatar"
                    :class="playerStore.playerAvatarEffect"
                    :style="avatarStyle"
                    @click="showAvatarModal = true"
                  >
                    <Icon icon="pixel:pencil" class="edit-badge" />
                  </div>

                  <div
                    class="player-name"
                    @click="showAvatarModal = true"
                  >
                    <span :class="nameEffectClass">{{ playerStore.playerName || "SET YOUR NAME" }}</span>
                  </div>
                </div>
              </div>

              <ButtonPrimary
                v-if="selectedRole === 'host'"
                :disabled="isScreenTooSmallForHost"
                class="start-btn"
                data-sfx="click"
                @click="hostGame"
              >
                CREATE ROOM
              </ButtonPrimary>

              <div v-else class="join-container">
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

                  <button
                    class="terminal-btn"
                    :disabled="!joinRoomId || joinRoomId.length !== ROOM_ID_LENGTH"
                    data-sfx="click"
                    @click="joinGame"
                  >
                    JOIN ROOM
                  </button>
                </div>
              </div>
            </section>

            <section>
              <img
                class="party-image"
                src="/assets/images/image-partymode.webp"
                alt="group of people playing PixReveal"
              />

              <PartyModeInfo />
            </section>
          </div>
        </div>
      </main>
    </div>

    <!-- Außerhalb des transformierten .scale-wrapper, damit position: fixed
         wieder auf den Viewport bezogen ist und das Modal nicht mitskaliert wird -->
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
import { computed, onMounted, onUnmounted, ref, watch } from "vue"
import { Icon } from "@iconify/vue"
import { usePlayerStore } from "@/stores/player"
import { useSoundStore } from "@/stores/sound"
import { useGameStore } from "@/stores/game"
import { useConfigStore } from "@/stores/config"
import { useChannelStore } from "@/stores/channel"
import LoadingOverlay from "@/components/page-layout/LoadingOverlay.vue"
import { getAvatarStyle } from "@/utils/avatar"
import PlayerEditModal from "@/components/modals/PlayerEditModal.vue"
import { ROOM_ID_LENGTH } from "@/utils/crypto"
import { useRoute } from "vue-router"
import PartyModeInfo from "@/components/page-ui/PartyModeInfo.vue"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"
import RoomIdInput from "@/components/page-ui/RoomIdInput.vue"
import GameSettingsPanel from "@/components/page-ui/GameSettingsPanel.vue"
import MinimalSettings from "@/components/page-ui/MinimalSettings.vue";

const wrapperRef = ref(null)

const resizeGame = () => {
  if (!wrapperRef.value) return

  const baseWidth = 1032
  const baseHeight = 832
  if (window.innerWidth < baseWidth || window.innerHeight < baseHeight) {
    wrapperRef.value.style.transform = "none"
    return
  }

  const scaleX = window.innerWidth / baseWidth
  const scaleY = window.innerHeight / baseHeight
  const scale = Math.min(scaleX, scaleY)

  wrapperRef.value.style.transform = `scale(${scale})`
}

const HOST_MIN_WIDTH = 1400

const showAvatarModal = ref(false)

const playerStore = usePlayerStore()
const configStore = useConfigStore()
const soundStore = useSoundStore()
const channelStore = useChannelStore()
const { prepareGame } = useGameStore()
const route = useRoute()

const joinRoomId = ref("")
const selectedRole = ref("host")
const viewportWidth = ref(window.innerWidth)

const isScreenTooSmallForHost = computed(
  () =>
    selectedRole.value === "host" &&
    viewportWidth.value < HOST_MIN_WIDTH,
)

const updateViewportWidth = () => {
  viewportWidth.value = window.innerWidth
}

const setRole = (role) => {
  selectedRole.value = role
  channelStore.isHost = role === "host"
}

onMounted(() => {
  channelStore.setMode("party")

  window.addEventListener("resize", updateViewportWidth)
  window.addEventListener("resize", resizeGame)

  resizeGame()

  if (!route.query.role && viewportWidth.value < HOST_MIN_WIDTH) {
    setRole("join")
  }
})

onUnmounted(() => {
  window.removeEventListener("resize", updateViewportWidth)
  window.removeEventListener("resize", resizeGame)
})

watch(
  () => route.query.id,
  (value) => {
    if (typeof value === "string") {
      joinRoomId.value = value
    }
  },
  { immediate: true },
)

watch(
  () => route.query.role,
  (value) => {
    if (value === "host" || value === "join") {
      setRole(value)
    }
  },
  { immediate: true },
)

const avatarStyle = computed(() => {
  return getAvatarStyle(playerStore.avatarIndex, playerStore.avatarSpriteSheet)
})
const nameEffectClass = computed(() =>
  playerStore.playerNameEffect === "none"
    ? undefined
    : `name-effect-${playerStore.playerNameEffect}`,
)

const hostGame = async () => {
  if (!(await configStore.ensureUgcReady())) return;
  channelStore.setMode("party")
  soundStore.playSound("click")

  const playerId = playerStore.controllerId

  channelStore.playerId = playerId
  channelStore.isLoading = true

  prepareGame(configStore.revealTime)

  channelStore.loadingText = "CREATING PARTY..."

  channelStore.hostSession({
    playerId,
    username: playerStore.playerName,
    avatarIndex: playerStore.avatarIndex,
    avatarSpriteSheet: playerStore.avatarSpriteSheet,
    isHost: true,
    rounds: configStore.maxRounds,
    revealTime: configStore.revealTime,
  })
}

const joinGame = () => {
  if (!joinRoomId.value) return

  channelStore.setMode("party")
  soundStore.playSound("click")

  const playerId = playerStore.controllerId

  channelStore.playerId = playerId
  channelStore.isLoading = true
  channelStore.loadingText = "JOINING..."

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
  )
}
</script>

<style scoped>
.scale-wrapper {
  transform-origin: center center;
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

h2 {
  margin-top: 0;
  margin-bottom: 32px;
  text-align: center;
}

.start-btn {
  margin-top: 32px;
}

.card-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
}

.host-settings {
  margin: 32px 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.screen-warning {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 2px solid #e8b339;
  border-radius: 4px;
  background: rgba(232, 179, 57, 0.1);
  color: #e8b339;
  font-size: 13px;
  line-height: 1.4;
}

.screen-warning svg {
  flex-shrink: 0;
  font-size: 20px;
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

.panel {
  min-width: 0;
}

.terminal-btn {
  background: var(--primary);
  color: #000;
  border: none;
  border-radius: 4px;
  padding: 12px 20px;
  margin-top: 16px;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 900;
  animation: pulse 3s infinite;
  min-height: 52px;
  width: 100%;
}

.terminal-btn:disabled {
  background: #333;
  color: #666;
  cursor: not-allowed;
  animation: none;
}

.terminal-btn:not(:disabled):hover {
  background: #fff;
  box-shadow: -5px 0 15px var(--primary);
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


/* =========================================================
   HOST / JOIN TOGGLE
   ========================================================= */

.role-toggle {
  position: relative;
  display: flex;

  background: #111;
  border: 2px solid var(--border-color);
  border-radius: 4px;

  margin-bottom: 16px;
  padding: 3px;
  gap: 3px;

  overflow: hidden;
}

/*
 * Sliding selection indicator.
 *
 * The indicator stays dark and neutral so the toggle doesn't
 * compete with the primary CTA.
 */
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

/*
 * Move the indicator to JOIN.
 */
.role-toggle.role-join::before {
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

.back-btn-wrapper {
  width: 100%;
  max-width: 1000px;
}

/* =========================================================
   HEADLINE (Stil der SEO-Landingpages)
   ========================================================= */

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  line-height: 1.5;
  letter-spacing: 0.12em;
  text-align: left;
}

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

.headline > span {
  color: var(--primary);
}

.party-image {
  width: 100%;
  border-radius: 8px;
  margin-bottom: 16px;
}
</style>