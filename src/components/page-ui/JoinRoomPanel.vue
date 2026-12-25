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
          <span v-if="!isParty" class="info-text">CLICK TO EDIT YOUR AVATAR</span>
        </div>
      </div>
    </div>

    <div class="join-container">
      <h3>ROOM ID</h3>

      <RoomIdInput
        v-model="joinRoomId"
        :length="ROOM_ID_LENGTH"
        :error="!!joinError"
        :disabled="channelStore.isLoading"
        @submit="submitJoin"
      />

      <ButtonPrimary
        class="terminal-btn"
        :class="{ 'primary-btn': !isParty }"
        size="lg"
        :disabled="!joinRoomId || joinRoomId.length !== ROOM_ID_LENGTH"
        data-sfx="click"
        @clicked="joinGame"
      >
        JOIN ROOM
      </ButtonPrimary>
    </div>

    <PlaySwitchLink
      v-if="createLink"
      text="Want to create a room instead?"
      :to="createLink"
      link-text="Create one here"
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
import { computed, onMounted, ref, watch } from "vue"
import { useRoute } from "vue-router"
import { Icon } from "@iconify/vue"
import { usePlayerStore } from "@/stores/player"
import { useSoundStore } from "@/stores/sound"
import { useChannelStore } from "@/stores/channel"
import { getAvatarStyle } from "@/utils/avatar"
import { ROOM_ID_LENGTH } from "@/utils/crypto"
import PlayerEditModal from "@/components/modals/PlayerEditModal.vue"
import RoomIdInput from "@/components/page-ui/RoomIdInput.vue"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"
import PlaySwitchLink from "@/components/page-ui/PlaySwitchLink.vue"

const props = defineProps({
  createLink: { type: String, default: null },
})

const route = useRoute()
const playerStore = usePlayerStore()
const soundStore = useSoundStore()
const channelStore = useChannelStore()

const showAvatarModal = ref(false)
const joinRoomId = ref("")
const joinError = ref("")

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
  { immediate: true },
)

const avatarStyle = computed(() =>
  getAvatarStyle(playerStore.avatarIndex, playerStore.avatarSpriteSheet),
)
const nameEffectClass = computed(() =>
  playerStore.playerNameEffect === "none"
    ? undefined
    : `name-effect-${playerStore.playerNameEffect}`,
)

const joinGame = () => {
  if (!joinRoomId.value) return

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
      isHost: false,
    },
    joinRoomId.value.toUpperCase().trim(),
  )
}

const submitJoin = () => {
  if (joinRoomId.value.length === ROOM_ID_LENGTH) joinGame()
}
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

.terminal-btn {
  margin-top: 16px;
  transition: all 0.2s;
  animation: pulse 3s infinite;
  min-height: 52px;
  width: 100%;
}

.terminal-btn:disabled {
  animation: none;
}

.terminal-btn.primary-btn {
  height: 64px;
  font-size: 18px;
}
</style>