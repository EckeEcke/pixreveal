<template>
  <div>
    <div class="setup-section">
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

        <div class="player-name" @click="showAvatarModal = true">
          <span :class="nameEffectClass">
            {{ playerStore.playerName || (isParty ? "SET YOUR NAME" : "SET PLAYER NAME") }}
          </span>
        </div>
      </div>
    </div>

    <div class="join-container">
      <h3>ROOM ID</h3>
      <p class="hint-text">Enter 5-character code from the host</p>

      <div ref="entryRef" class="entry" :class="{ 'is-party-egg': isPartyEasterEgg }">
        <RoomIdInput
          v-model="joinRoomId"
          :length="ROOM_ID_LENGTH"
          :error="!!joinError"
          :disabled="channelStore.isLoading"
          @submit="submitJoin"
        />

        <ButtonSecondary
          class="join-btn"
          :disabled="channelStore.isLoading || !joinRoomId || joinRoomId.length !== ROOM_ID_LENGTH"
          :primary-when-active="joinRoomId.length === ROOM_ID_LENGTH"
          data-sfx="click"
          @clicked="joinGame"
        >
          Join
        </ButtonSecondary>
      </div>
    </div>

    <PlaySwitchLink
      v-if="createLink"
      text="Want to create a room instead?"
      :to="createLink"
      link-text="Create one here"
      class="create-link"
    />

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
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { useRoute } from "vue-router"
import confetti from "canvas-confetti"
import { Icon } from "@iconify/vue"
import { usePlayerStore } from "@/stores/player"
import { useSoundStore } from "@/stores/sound"
import { useChannelStore } from "@/stores/channel"
import { useAchievementsStore } from "@/stores/achievements"
import { getAvatarStyle } from "@/utils/avatar"
import { ROOM_ID_LENGTH } from "@/utils/crypto"
import PlayerEditModal from "@/components/modals/PlayerEditModal.vue"
import RoomIdInput from "@/components/page-ui/RoomIdInput.vue"
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue"
import PlaySwitchLink from "@/components/page-ui/PlaySwitchLink.vue"

const props = defineProps({
  createLink: { type: String, default: null }
})

const route = useRoute()
const playerStore = usePlayerStore()
const achievementsStore = useAchievementsStore()
const soundStore = useSoundStore()
const channelStore = useChannelStore()

const showAvatarModal = ref(false)
const joinRoomId = ref("")
const joinError = ref("")
const entryRef = ref(null)

const normalizedRoomId = computed(() => joinRoomId.value.toUpperCase().trim())
const isPartyEasterEgg = computed(() => normalizedRoomId.value === "PARTY")

const isParty = computed(() => {
  const normalized = joinRoomId.value.toUpperCase().trim()
  return normalized.charAt(1) === "P"
})

const storeMode = computed(() => (isParty.value ? "party" : "regular"))

onMounted(() => {
  channelStore.setMode(storeMode.value)
  channelStore.isHost = false
})

watch(
  () => route.query.id,
  (value) => {
    if (typeof value === "string") {
      joinRoomId.value = value
    }
  },
  { immediate: true }
)

const avatarStyle = computed(() =>
  getAvatarStyle(playerStore.avatarIndex, playerStore.avatarSpriteSheet)
)
const nameEffectClass = computed(() =>
  playerStore.playerNameEffect === "none"
    ? undefined
    : `name-effect-${playerStore.playerNameEffect}`
)

const triggerPartyConfetti = () => {
  if (typeof window === "undefined") return
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

  const rect = entryRef.value?.getBoundingClientRect()
  const origin = rect
    ? {
        x: (rect.left + rect.width / 2) / window.innerWidth,
        y: (rect.top + rect.height / 2) / window.innerHeight
      }
    : { x: 0.5, y: 0.5 }

  confetti({
    particleCount: 36,
    spread: 65,
    startVelocity: 26,
    scalar: 0.85,
    ticks: 110,
    colors: ["#ff2a85", "#00f5d4", "#fee440", "#ffffff"],
    origin,
    disableForReducedMotion: true
  })
}

watch(isPartyEasterEgg, (active) => {
  if (!active) return
  void achievementsStore.unlock("easter-egg-hunter")
  soundStore.playSound("click")
  triggerPartyConfetti()
})

const joinGame = () => {
  if (!joinRoomId.value) return

  const normalized = joinRoomId.value.toUpperCase().trim()

  if (normalized === "PARTY") {
    void achievementsStore.unlock("easter-egg-hunter")
    soundStore.playSound("click")
    triggerPartyConfetti()
    return
  }

  channelStore.setMode(storeMode.value)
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
      isHost: false
    },
    normalized
  )
}

const submitJoin = () => {
  if (joinRoomId.value.length === ROOM_ID_LENGTH) joinGame()
}

onBeforeUnmount(() => {
  confetti.reset()
})
</script>

<style scoped>
.setup-section {
  margin: 0 0 24px;
}

.setup-section h3,
.join-container h3 {
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 1.4;
}

.join-container h3 {
  margin: 0 0 6px;
}

.hint-text {
  margin: 0 0 12px;
  font-size: 13px;
  opacity: 0.75;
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
}

.player-name .info-text {
  font-size: 14px;
  font-weight: 400;
  text-transform: none;
  opacity: 0.7;
}

.entry {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 8px;
  width: 100%;
  max-width: 400px;
}

.entry > :first-child {
  flex: 0 1 auto;
  min-width: 0;
}

.entry :deep(.boxes) {
  grid-template-columns: repeat(var(--len), minmax(0, 44px));
  gap: 6px;
}

.entry :deep(.box) {
  height: auto;
  aspect-ratio: 1 / 1;
  font-size: 20px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #fff;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.entry :deep(.box:focus-visible) {
  outline: none;
  background: rgba(255, 255, 255, 0.07);
  border-color: color-mix(in srgb, var(--primary) 75%, #fff);
}

.entry.is-party-egg :deep(.box) {
  border-color: #ff2a85;
  box-shadow: 0 0 0 2px rgba(255, 42, 133, 0.35), 0 0 18px rgba(0, 245, 212, 0.25);
  animation: party-pop 0.35s ease;
}

@keyframes party-pop {
  0% {
    transform: translateY(0);
  }
  35% {
    transform: translateY(-4px) rotate(-1.5deg);
  }
  70% {
    transform: translateY(1px) rotate(1.5deg);
  }
  100% {
    transform: translateY(0) rotate(0);
  }
}

.join-btn {
  flex: 0 0 auto;
  width: auto;
  min-width: 72px;
  height: 44px;
  padding: 0 16px;
  font-size: 14px;
}

.create-link {
  display: none;
  text-align: left;
  @media (min-width: 1400px) {
    display: block;
  }
}
</style>