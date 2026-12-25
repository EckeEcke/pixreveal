<template>
  <PlayPageLayout
    :eyebrow="startedOnSmallScreen ? 'JOIN A GAME' : 'CREATE A GAME'"
    title="Party Multiplayer"
    scale
  >
    <!-- Handys können keine Party hosten: /play-party zeigt dort die Join-Ansicht
         (bewusst ohne Weiterleitung, damit die SEO-Seite für Crawler gleich bleibt) -->
    <JoinRoomPanel v-if="startedOnSmallScreen" mode="party" />

    <template v-else>
      <div class="host-settings">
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

      <ButtonPrimary
        :disabled="isScreenTooSmallForHost"
        class="start-btn"
        data-sfx="click"
        @click="hostGame"
      >
        CREATE ROOM
      </ButtonPrimary>

      <PlaySwitchLink
        text="Already got a code?"
        to="/play-party/join"
        link-text="Join here"
      />
    </template>

    <template #aside>
      <PartyModeInfo />
    </template>
  </PlayPageLayout>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue"
import { Icon } from "@iconify/vue"
import { usePlayerStore } from "@/stores/player"
import { useSoundStore } from "@/stores/sound"
import { useGameStore } from "@/stores/game"
import { useConfigStore } from "@/stores/config"
import { useChannelStore } from "@/stores/channel"
import { PARTY_HOST_MIN_WIDTH, canHostParty } from "@/utils/partyHost"
import PlayPageLayout from "@/components/page-ui/PlayPageLayout.vue"
import JoinRoomPanel from "@/components/page-ui/JoinRoomPanel.vue"
import PlaySwitchLink from "@/components/page-ui/PlaySwitchLink.vue"
import PartyModeInfo from "@/components/page-ui/PartyModeInfo.vue"
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue"
import GameSettingsPanel from "@/components/page-ui/GameSettingsPanel.vue"

const playerStore = usePlayerStore()
const configStore = useConfigStore()
const soundStore = useSoundStore()
const channelStore = useChannelStore()
const { prepareGame } = useGameStore()

const startedOnSmallScreen = !canHostParty()
const viewportWidth = ref(window.innerWidth)

// Warnung, falls das Fenster nach dem Laden verkleinert wird
const isScreenTooSmallForHost = computed(
  () => viewportWidth.value < PARTY_HOST_MIN_WIDTH,
)

const updateViewportWidth = () => {
  viewportWidth.value = window.innerWidth
}

onMounted(() => {
  channelStore.setMode("party")
  // Auf kleinen Bildschirmen setzt das JoinRoomPanel isHost selbst
  channelStore.isHost = !startedOnSmallScreen
  window.addEventListener("resize", updateViewportWidth)
})

onUnmounted(() => {
  window.removeEventListener("resize", updateViewportWidth)
})

const hostGame = async () => {
  if (!(await configStore.ensureUgcReady())) return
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
</script>

<style scoped>
.host-settings {
  margin: 0 0 32px;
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
</style>