<template>
<div class="lobby-page">
  <div class="lobby-wrapper">
    <div class="lobby-card" :class="{ 'party-lobby': isParty, 'is-guest': !channelStore.isHost }">
      <div class="back-corner">
        <BackLink />
      </div>
      <header class="lobby-header">
        <p class="eyebrow">WAITING ROOM</p>
        <h1 class="lobby-title">
          {{ isParty ? "Party" : "Online" }} <span>Lobby</span>
        </h1>
        <ul class="lobby-chips" aria-label="Game settings">
          <li>{{ isParty ? partyRevealStyleLabel : onlineGameModeLabel }}</li>
          <li>{{ configStore.maxRounds }} rounds</li>
          <li>{{ configStore.revealTime }}s per round</li>
        </ul>
      </header>

      <div class="lobby-layout">
        <section class="lobby-left-column lobby-invite" aria-labelledby="lobby-invite-heading">
          <h2 id="lobby-invite-heading" class="section-label">Invite players</h2>
          <div class="lobby-room-id">
            <span>ROOM ID</span>
            <button
              type="button"
              class="lobby-room-code"
              :aria-label="`Copy room ID ${channelStore.currentRoomId}`"
              data-sfx="click"
              @click="copyToClipboard"
            >
              {{ channelStore.currentRoomId }}
              <Icon icon="pixel:copy" aria-hidden="true" />
            </button>
          </div>
          <div class="share-room-buttons">
            <button class="lobby-btn lobby-btn--primary" type="button" data-sfx="click" @click="copyLinkToClipboard">
              <Icon icon="pixel:link-solid" aria-hidden="true" />
              COPY INVITE LINK
            </button>
            <ButtonSecondary
              v-if="canNativeShare"
              class="lobby-btn"
              type="button"
              data-sfx="click"
              @clicked="shareNative"
            >
              <Icon icon="pixel:share" aria-hidden="true" />
              SHARE
            </ButtonSecondary>
          </div>
          <details class="lobby-qr" :class="{ 'party-qr': isParty }" :open="isDesktopLobby">
            <summary>
              QR CODE
              <Icon icon="pixel:angle-down-solid" aria-hidden="true" />
            </summary>
            <div class="qr-code">
              <qrcode-vue :value="inviteLink" :size="150" render-as="svg" />
            </div>
          </details>
        </section>

        <!-- Players -->
        <div class="lobby-right-column">
          <section class="lobby-players" aria-labelledby="lobby-players-heading">
            <div class="section-head">
              <h2 id="lobby-players-heading" class="section-label">Players</h2>
              <span class="player-count">{{ players.length }} / {{ MAX_LOBBY_PLAYERS }}</span>
            </div>
            <div class="players-grid" :class="{ 'players-grid--two': players.length > 5 }">
              <div
                v-for="player in players"
                :key="player.playerId"
                :class="{
                  'lobby-player-row': isParty,
                  'has-remove': isParty && channelStore.isHost && isBot(player.playerId),
                }"
              >
                <PlayerDisplay
                  :size="players.length > 5 ? 'compact' : 'small'"
                  :name="player.username"
                  :avatar-index="player.avatarIndex"
                  :avatar-sprite-sheet="player.avatarSpriteSheet"
                  :name-effect="player.nameEffect"
                  :avatar-effect="player.avatarEffect"
                  :class="{ 'editable-player': isMe(player.playerId) }"
                  :is-host="player.isHost"
                  :show-you-indicator="isMe(player.playerId)"
                  :is-own-player="isMe(player.playerId)"
                  :is-bot="isBot(player.playerId)"
                  role-icons
                  @click="isMe(player.playerId) && (showPlayerEditModal = true)"
                />
                <button
                  v-if="isParty && channelStore.isHost && isBot(player.playerId)"
                  type="button"
                  class="remove-bot-btn"
                  :aria-label="`Remove ${player.username}`"
                  :title="`Remove ${player.username}`"
                  :disabled="isStarting"
                  data-sfx="click"
                  @click="partyStore.removeBot(player.playerId)"
                ><Icon icon="pixel:window-close-solid" aria-hidden="true" /></button>
              </div>
              <div v-for="n in emptySlots" :key="`slot-${n}`" class="player-slot" aria-hidden="true">
                Waiting for player…
              </div>
            </div>
            <p v-if="players.length === 0" class="lobby-empty-state">
              {{ emptyRosterMessage }}
            </p>
            <button
              v-if="isParty && channelStore.isHost"
              type="button"
              class="lobby-btn add-bot-btn"
              :disabled="!canAddBot || isStarting"
              data-sfx="click"
              @click="partyStore.addBot()"
            ><Icon icon="pixel:plus" aria-hidden="true" /> ADD BOT</button>
          </section>
        </div>

      </div>

      <div class="lobby-bottom">
      <div
        class="lobby-start-area"
        :class="{ 'waiting-for-host': !channelStore.isHost }"
        :aria-busy="isStarting"
      >
        <div class="lobby-start-copy">
          <p class="lobby-status" :class="{ ready: channelStore.isHost && canStart, starting: isStarting }" role="status">
            {{ lobbyStatus }}
          </p>
          <p v-if="channelStore.isHost && !canStart && !isStarting" class="invite-hint">
            Share the invite link or let players scan the QR code.
          </p>
        </div>
        <div v-if="channelStore.isHost" class="lobby-start-action">
          <ButtonPrimary
            class="start-btn"
            :class="{ 'pulse-btn': canStart && !isStarting }"
            :disabled="!canStart || isStarting"
            data-sfx="click"
            @clicked="startGame"
          >
            {{ isParty ? "START PARTY" : "START GAME" }}
          </ButtonPrimary>
        </div>
      </div>
      <ChatBar v-if="!isParty" />
      </div>
    </div>
    <PlayerEditModal
      v-if="showPlayerEditModal"
      @btn-click="confirmPlayerEdit"
      @close="showPlayerEditModal = false"
    />
  </div>
</div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import PlayerDisplay from "@/components/game-ui/PlayerDisplay.vue";
import ButtonPrimary from "@/components/page-ui/ButtonPrimary.vue";
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue";
import { useOnlineStore } from "@/stores/online";
import { useConfigStore } from "@/stores/config";
import { useChannelStore } from "@/stores/channel";
import { usePartyStore } from "@/stores/party";
import { usePlayerStore } from "@/stores/player";
import { useSoundStore } from "@/stores/sound";
import BackLink from "@/components/page-ui/BackLink.vue";
import ChatBar from "@/components/game-ui/ChatBar.vue";
import PlayerEditModal from "@/components/modals/PlayerEditModal.vue";
import { Icon } from "@iconify/vue";
import { toast } from "vue3-toastify";
import QrcodeVue from "qrcode.vue";

const channelStore = useChannelStore();
const onlineStore = useOnlineStore();
const configStore = useConfigStore();
const playerStore = usePlayerStore();
const soundStore = useSoundStore();
const partyStore = usePartyStore();

const isParty = computed(() => channelStore.mode === "party");
const onlineGameModeLabel = computed(() => ({
  classic: "Classic",
  gravity: "Gravity",
  inspect: "Inspect",
}[onlineStore.gameMode] || "Classic"));
const partyRevealStyleLabel = computed(() => ({
  classic: "Classic",
  gravity: "Gravity",
  "cell-split": "Cell Split",
}[partyStore.lobbyRevealStyle] || "Classic"));

const syncLobbyGameMode = () => {
  if (isParty.value || !channelStore.isHost || !channelStore.activeChannel || channelStore.onlineGameRunning) return;
  channelStore.activeChannel.trigger("client-online-game-mode", {
    gameMode: onlineStore.gameMode,
    playerId: channelStore.playerId,
  });
};

watch(
  [
    () => channelStore.playersOnline.map((player) => player.playerId).join(","),
    () => onlineStore.gameMode,
  ],
  syncLobbyGameMode,
  { immediate: true },
);

const canNativeShare = ref(false);
const shareModeParam = computed(() => (isParty.value ? "party" : "online"));
const inviteLink = computed(
  () =>
    `${window.location.origin}?id=${channelStore.currentRoomId}&mode=${shareModeParam.value}`,
);

const humanPlayers = computed(() =>
  channelStore.playersOnline.filter((p) => p.isOnline && (!isParty.value || !p.isHost)),
);
const players = computed(() => isParty.value
  ? [...humanPlayers.value, ...partyStore.lobbyBots]
  : humanPlayers.value,
);
const MAX_LOBBY_PLAYERS = 10;
const MIN_VISIBLE_SLOTS = 3;
const emptySlots = computed(() =>
  Math.max(0, Math.min(MAX_LOBBY_PLAYERS, MIN_VISIBLE_SLOTS) - players.value.length),
);
const isBot = (id) => partyStore.lobbyBots.some(bot => bot.playerId === id);
const canAddBot = computed(() => Math.max(1, humanPlayers.value.length) + partyStore.lobbyBots.length < MAX_LOBBY_PLAYERS);
const canStart = computed(() => players.value.length >= 2 && players.value.length <= MAX_LOBBY_PLAYERS &&
  (!isParty.value || humanPlayers.value.length >= 1));
const emptyRosterMessage = computed(() => {
  if (channelStore.isHost) return "No players have joined yet. Share the invite to get started.";
  return "Players will appear here when they join.";
});
const lobbyStatus = computed(() => {
  if (isStarting.value) return "STARTING GAME";
  if (!channelStore.isHost) return "WAITING FOR HOST";
  if (canStart.value) return "READY TO START";
  if (isParty.value && partyStore.lobbyBots.length && !humanPlayers.value.length) return "JOIN ON YOUR PHONE TO PLAY";
  return players.value.length === 1
    ? "INVITE ONE MORE PLAYER TO START"
    : "INVITE AT LEAST 2 PLAYERS TO START";
});
const lobbyBreakpoint = window.matchMedia("(min-width: 769px)");
const isDesktopLobby = ref(lobbyBreakpoint.matches);
const updateLobbyBreakpoint = () => { isDesktopLobby.value = lobbyBreakpoint.matches; };
const isMe = (id) => id === channelStore.playerId;
const showPlayerEditModal = ref(false);

const confirmPlayerEdit = () => {
  channelStore.updatePlayerProfile();
  showPlayerEditModal.value = false;
};

const isStarting = ref(false);

onMounted(() => {
  canNativeShare.value = !!navigator.share;
  lobbyBreakpoint.addEventListener('change', updateLobbyBreakpoint);
});

onUnmounted(() => {
  lobbyBreakpoint.removeEventListener('change', updateLobbyBreakpoint);
});

const startGame = () => {
  if (isStarting.value || !channelStore.isHost || !canStart.value) return;
  isStarting.value = true;
  soundStore.playSound("click");
  if (isParty.value) {
    partyStore.startGame();
  } else {
    onlineStore.triggerGameStart();
  }
};

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(channelStore.currentRoomId);
    toast.success("Room ID copied to clipboard");
  } catch {}
};

const copyLinkToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(inviteLink.value);
    toast.success("Invite link copied to clipboard");
  } catch {}
};

const shareNative = async () => {
  try {
    await navigator.share({
      title: "PixReveal",
      text: `${playerStore.playerName} invites you to play!`,
      url: inviteLink.value,
    });
  } catch {}
};
</script>

<style scoped>
.lobby-page {
  width: 960px;
  max-width: 100%;
}

.lobby-wrapper {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  /* Mobil: Platz für den fixierten Back-Link */
  padding-top: 44px;
}

/* Back-Link oben links, wie in PlayPageLayout */
.back-corner {
  position: fixed;
  top: 0;
  left: 8px;
  z-index: 100;
}

.back-corner :deep(.back-link) {
  min-height: 40px;
}

.lobby-card {
  --pad-x: 32px;
  box-sizing: border-box;
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  position: relative;
}

/* Header */
.lobby-header {
  margin-bottom: 28px;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.lobby-title {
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

.lobby-title span {
  color: var(--primary);
}

.lobby-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

.lobby-chips li {
  padding: 6px 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.75);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
}

/* Layout */
.lobby-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-areas: "invite players";
  grid-template-rows: auto;
  gap: 24px 48px;
  align-items: stretch;
  width: 100%;
  padding-top: 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.lobby-left-column {
  grid-area: invite;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 16px;
  width: 100%;
  min-width: 0;
}

.lobby-right-column {
  grid-area: players;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  min-width: 0;
}

.section-label {
  margin: 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  line-height: 1.4;
  text-align: left;
  text-shadow: none;
  text-transform: uppercase;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.player-count {
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

/* Invite */
.lobby-room-id {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  width: 100%;
}

.lobby-room-id > span {
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.lobby-room-code {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0;
  color: #fff;
  font: inherit;
  font-size: 28px;
  font-weight: 800;
  letter-spacing: 3px;
  cursor: pointer;
}

.lobby-room-code svg {
  color: rgba(255, 255, 255, 0.5);
  font-size: 18px;
  transition: color 0.2s;
}

.lobby-room-code:hover svg {
  color: #fff;
}

.share-room-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  width: 100%;
}

.share-room-buttons .lobby-btn {
  flex: 1 1 auto;
}

.lobby-invite .share-room-buttons {
  order: 3;
}

.lobby-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border: 2px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  font: inherit;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}

.lobby-btn:hover:not(:disabled) {
  border-color: rgba(255, 255, 255, 0.35);
  background: rgba(255, 255, 255, 0.08);
}

.lobby-btn--primary {
  border-color: var(--primary);
  background: var(--primary);
}

.lobby-btn--primary:hover:not(:disabled) {
  border-color: var(--primary);
  background: var(--primary);
  filter: brightness(1.1);
}

.lobby-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.lobby-qr {
  width: 100%;
}

.lobby-qr summary {
  display: none;
}

.qr-code {
  display: flex;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  margin: 0;
  padding: 16px;
  border-radius: 8px;
  background: rgba(15, 12, 29, 0.75);
}

/* Players */
.players-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 6px;
  width: 100%;
}

.editable-player {
  cursor: pointer;
}

.editable-player:hover {
  filter: brightness(1.15);
}

.player-slot {
  display: flex;
  align-items: center;
  min-height: 46px;
  padding: 0 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.02);
  color: rgba(255, 255, 255, 0.35);
  font-size: 13px;
}

.lobby-player-row {
  position: relative;
  min-width: 0;
}

.lobby-player-row :deep(.player-hud) {
  min-width: 0;
}

/* Platz für den Entfernen-Button innerhalb der Zeile */
.lobby-player-row.has-remove :deep(.player-hud) {
  padding-right: 56px;
}

.remove-bot-btn {
  position: absolute;
  top: 50%;
  right: 8px;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.45);
  font-size: 20px;
  cursor: pointer;
  transition: color 0.15s ease;
}

.remove-bot-btn:hover:not(:disabled),
.remove-bot-btn:focus-visible {
  color: var(--neon-error);
}

.remove-bot-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.add-bot-btn {
  align-self: flex-start;
  margin-top: 12px;
}

.lobby-empty-state {
  margin: 0;
  padding: 12px 0;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  line-height: 1.5;
}

/* Desktop */

@media (min-width: 576px) {
  .lobby-wrapper {
    padding-top: 0;
  }

  .back-corner {
    position: absolute;
  }

  .lobby-card {
    /* oben Platz für die Zeile mit dem Back-Link */
    padding: 56px 32px 0;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    background: linear-gradient(135deg, rgba(32, 16, 46, 0.92), rgba(18, 9, 28, 0.96));
    box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);
  }
}

@media (min-width: 769px) {
  .players-grid--two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Start area */
/* Always visible, even when many players push the content down.
   Holds the start area and the slim chat bar underneath it. */
.lobby-bottom {
  position: sticky;
  bottom: 0;
  z-index: 2;
  /* Full card width so the text lines up with the content above */
  box-sizing: border-box;
  width: calc(100% + 2 * var(--pad-x));
  margin: 24px calc(-1 * var(--pad-x)) 0;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0 0 8px 8px;
  background: rgba(22, 11, 33, 0.8);
  backdrop-filter: blur(12px);
}

.lobby-start-area {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(220px, 280px);
  align-items: center;
  column-gap: 24px;
  box-sizing: border-box;
  padding: 16px var(--pad-x) 24px;
}

.lobby-start-copy {
  min-width: 0;
}



.lobby-start-action {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
  width: 100%;
}

.lobby-status {
  margin: 0;
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  line-height: 1.5;
  letter-spacing: 1px;
  text-align: left;
}

/* Animated dots while the game starts. Only the width of the dots changes, so nothing around them moves. */
.lobby-status.starting::after {
  content: "...";
  display: inline-block;
  width: 0;
  overflow: hidden;
  vertical-align: bottom;
  animation: lobby-dots 1.2s steps(4, end) infinite;
}

@keyframes lobby-dots {
  to { width: 3ch; }
}

@media (prefers-reduced-motion: reduce) {
  .lobby-status.starting::after { width: 3ch; animation: none; }
}

.lobby-status.ready {
  color: var(--neon-success);
}

.invite-hint {
  margin: 4px 0 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 13px;
  line-height: 1.5;
  text-align: left;
}

.lobby-card .start-btn {
  margin-top: 0;
  width: 100%;
  height: 56px;
  font-size: 18px;
}
.lobby-card :is(button, summary):focus-visible {
  outline: 2px solid #fff;
  outline-offset: 4px;
}

@media (max-width: 768px) {
  .lobby-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "invite" "players";
    grid-template-rows: auto;
    gap: 24px;
  }

  .lobby-players {
    grid-area: players;
  }

  /* Guests see the player list first, invite info last */
  .lobby-card.is-guest .lobby-layout {
    grid-template-areas: "players" "invite";
  }

  .lobby-card.is-guest .lobby-invite {
    padding-top: 24px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }

  .lobby-header {
    margin-bottom: 20px;
  }

  .lobby-layout {
    padding-top: 20px;
  }

  .lobby-start-area {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 12px;
    padding: 16px var(--pad-x) 20px;
  }

  .lobby-start-copy {
    text-align: center;
  }

  .lobby-start-area.waiting-for-host {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    box-sizing: border-box;
  }

  .lobby-status,
  .invite-hint {
    text-align: center;
  }

  .lobby-card:not(.party-lobby) .lobby-invite .share-room-buttons {
    order: 0;
  }

  .lobby-qr[open] summary svg {
    transform: rotate(180deg);
  }

  .lobby-qr summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    color: rgba(255, 255, 255, 0.55);
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.08em;
    list-style: none;
    cursor: pointer;
  }

  .lobby-qr summary::-webkit-details-marker {
    display: none;
  }

  .lobby-qr .qr-code {
    margin-top: 8px;
  }
}
</style>