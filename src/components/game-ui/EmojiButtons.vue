<template>
  <div class="emoji-btns" :class="{ 'emoji-btns--above-freeze': aboveFreezeOverlay }">
    <span class="emoji-label">React</span>

    <button
      v-for="emoji in (emojiOptions ?? (reduced ? emojisReduced : emojis))"
      :key="emoji"
      type="button"
      class="emoji-btn"
      data-sfx="pop"
      :disabled="emojiCooldown || connectionStale"
      @click="sendEmoji(emoji)"
    >
      <span class="emoji-face">{{ emoji }}</span>
      <span
        v-for="flight in flights.filter((f) => f.emoji === emoji)"
        :key="flight.id"
        class="emoji-flight"
        aria-hidden="true"
        @animationend="removeFlight(flight.id)"
      >
        {{ emoji }}
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

defineProps<{
  emojiCooldown: boolean;
  connectionStale: boolean;
  reduced: boolean;
  aboveFreezeOverlay?: boolean;
  emojiOptions?: string[];
}>();

const emit = defineEmits<{
  clicked: [emoji: string];
}>();

const emojis = [
  "🤔",
  "😠",
  "😆",
  "😭",
  "👏🏻",
  "😯",
  "☠️",
  "♥️",
  "💩",
  "⏱️",
  "😇",
  "😈",
];

const emojisReduced = [
  "👏",
  "😭",
  "😎",
  "💩",
];

const flights = ref<{ id: number; emoji: string }[]>([]);
let nextFlightId = 0;

const sendEmoji = (emoji: string) => {
  flights.value.push({ id: nextFlightId++, emoji });
  emit("clicked", emoji);
};

const removeFlight = (id: number) => {
  flights.value = flights.value.filter((f) => f.id !== id);
};
</script>

<style scoped>
.emoji-btns {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  width: 95%;
  margin: 0 auto 64px;
  box-sizing: border-box;
}

.emoji-btns--above-freeze {
  position: relative;
  z-index: 2;
}

.emoji-label {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.55);
}

.emoji-label::before,
.emoji-label::after {
  content: "";
  flex: 1;
  height: 2px;
  background: rgba(168, 85, 247, 0.25);
}

.emoji-btn {
  position: relative;
  height: 56px;
  padding: 0;
  font-size: 30px;
  line-height: 1;
  cursor: pointer;
  background: linear-gradient(180deg, #34204c, #27163a);
  border: 2px solid #4a3365;
  border-bottom-width: 6px;
  border-radius: 6px;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition: transform 0.1s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}

.emoji-face {
  display: inline-block;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

@media (hover: hover) {
  .emoji-btn:hover:not(:disabled) {
    transform: translateY(-3px);
    border-color: var(--neon-pink);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
  }

  .emoji-btn:hover:not(:disabled) .emoji-face {
    transform: scale(1.2) rotate(-6deg);
  }
}

.emoji-btn:focus-visible {
  outline: 2px solid var(--neon-pink);
  outline-offset: 2px;
}

.emoji-btn:active:not(:disabled) {
  transform: translateY(3px);
  border-bottom-width: 2px;
}

.emoji-btn:disabled {
  cursor: default;
}

.emoji-btn:disabled .emoji-face {
  opacity: 0.45;
}

.emoji-flight {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 3;
  animation: emoji-fly 0.9s ease-out forwards;
}

@keyframes emoji-fly {
  to {
    transform: translateY(-90px) scale(1.5);
    opacity: 0;
  }
}

@keyframes emoji-fade {
  to {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .emoji-flight {
    animation-name: emoji-fade;
  }
}
</style>