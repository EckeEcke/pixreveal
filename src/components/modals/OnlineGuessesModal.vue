<template>
  <ModalWrapper size="wide" @close="emit('close')">
    <button
      class="close-btn"
      type="button"
      aria-label="Close all guesses"
      data-sfx="back"
      @click="emit('close')"
    >
      <Icon icon="pixel:window-close-solid" />
    </button>

    <header class="guesses-header">
      <p class="eyebrow">THIS GAME</p>
      <h2 class="guesses-title">All <span>guesses</span></h2>
    </header>

    <OnlineGuessesGallery :players="players" :rounds="rounds" :game-mode="gameMode" />
  </ModalWrapper>
</template>

<script setup lang="ts">
import { Icon } from "@iconify/vue";
import ModalWrapper from "@/components/modals/ModalWrapper.vue";
import OnlineGuessesGallery from "@/components/game-ui/OnlineGuessesGallery.vue";
import type { Player } from "@/types/player";
import type { Round } from "@/types/game";

defineProps<{
  players: Player[];
  rounds: Round[];
  gameMode?: "classic" | "gravity" | "inspect";
}>();

const emit = defineEmits<{ close: [] }>();
</script>

<style scoped>
.guesses-header { margin-bottom: 18px; }
.eyebrow { margin: 0 0 6px; color: var(--primary); font-size: 11px; font-weight: 800; letter-spacing: 0.08em; }
.guesses-title { margin: 0; color: #fff; font-size: clamp(24px, 6vw, 30px); font-weight: 900; line-height: 1.1; text-shadow: none; text-transform: none; }
.guesses-title span { color: var(--primary); }
</style>