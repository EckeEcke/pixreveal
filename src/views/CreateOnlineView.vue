<template>
  <PlayPageLayout eyebrow="CREATE A GAME" title="Online Multiplayer">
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
            {{ playerStore.playerName || "SET PLAYER NAME" }}
          </span>
          <span class="info-text">CLICK TO EDIT YOUR AVATAR</span>
        </div>
      </div>
    </div>

    <div class="host-settings">
      <GameSettingsPanel
        :online-game-mode="onlineStore.gameMode"
        @online-game-mode-change="setGameMode"
      />
    </div>

    <ButtonPrimary class="primary-btn" data-sfx="click" @click="hostGame">
      CREATE ROOM
    </ButtonPrimary>

    <PlaySwitchLink
      text="Already got a code?"
      to="/play-online/join"
      link-text="Join here"
    />

    <template #aside>
      <OnlineModeInfo class="online-info" />
    </template>
  </PlayPageLayout>

  <Teleport to="body">
    <PlayerEditModal
      v-if="showAvatarModal"
      @btn-click="showAvatarModal = false"
      @close="showAvatarModal = false"
    />
  </Teleport>
</template>

<script setup>
import { computed, onMounted, ref } from "vue"
import { Icon } from "@iconify/vue"
import { usePlayerStore } from "@/stores/player"
import { useSoundStore } from "@/stores/sound"
import { useGameStore } from "@/stores/game"
import { useConfigStore } from "@/stores/config"
import { useChannelStore } from "@/stores/channel"
import { useOnlineStore } from "@/stores/online"
import { getAvatarStyle } from "@/utils/avatar"
import PlayerEditModal from "@/components/modals/PlayerEditModal.vue"
import PlayPageLayout from "@/components/page-ui/PlayPageLayout.vue"
import PlaySwitchLink from "@/components/page-ui/PlaySwitchLink.vue"
import OnlineModeInfo from "@/components/page-ui/OnlineModeInfo.vue"
import GameSettingsPanel from "@/components/page-ui/GameSettingsPanel.vue"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"

const playerStore = usePlayerStore()
const configStore = useConfigStore()
const soundStore = useSoundStore()
const channelStore = useChannelStore()
const onlineStore = useOnlineStore()
const { prepareGame } = useGameStore()

const showAvatarModal = ref(false)

const avatarStyle = computed(() =>
  getAvatarStyle(playerStore.avatarIndex, playerStore.avatarSpriteSheet),
)

const nameEffectClass = computed(() =>
  playerStore.playerNameEffect === "none"
    ? undefined
    : `name-effect-${playerStore.playerNameEffect}`,
)

const setGameMode = (mode) => {
  onlineStore.gameMode = mode
}

onMounted(() => {
  channelStore.setMode("regular")
  channelStore.isHost = true
})

const hostGame = async () => {
  if (!(await configStore.ensureUgcReady())) return
  channelStore.setMode("regular")
  soundStore.playSound("click")

  const playerId = playerStore.controllerId

  channelStore.playerId = playerId
  channelStore.isLoading = true

  channelStore.loadingText = "CREATING ONLINE GAME..."

  prepareGame(configStore.revealTime)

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
  })
}
</script>

<style scoped>
.setup-section {
  margin: 0 0 24px;
}

.setup-section h3 {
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

.host-settings {
  margin: 0 0 20px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.primary-btn {
  margin-top: 0;
  height: 64px;
  width: 100%;
  font-size: 18px;
}
</style>
