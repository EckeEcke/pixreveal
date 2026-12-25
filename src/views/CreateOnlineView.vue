<template>
  <PlayPageLayout eyebrow="CREATE A GAME" title="Online Multiplayer">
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
</template>

<script setup>
import { onMounted } from "vue"
import { usePlayerStore } from "@/stores/player"
import { useSoundStore } from "@/stores/sound"
import { useGameStore } from "@/stores/game"
import { useConfigStore } from "@/stores/config"
import { useChannelStore } from "@/stores/channel"
import { useOnlineStore } from "@/stores/online"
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