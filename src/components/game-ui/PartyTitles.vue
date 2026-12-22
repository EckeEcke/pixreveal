<template>
  <div v-if="currentSlide" class="party-titles">
    <RobotModerator />
    <Transition name="fade" mode="out-in">
      <div
        :key="currentSlide.key"
        class="title-pill"
        :class="{ 'snapshot-title-pill': currentSlide.snapshot }"
        @click="handlePillClick"
      >
        <div v-if="!currentSlide.snapshot" class="title-line">
          <span class="emoji">{{ currentSlide.emoji }}</span>
          <span class="title">{{ currentSlide.title }}</span>
        </div>
        <div v-if="!currentSlide.snapshot" class="message">
          {{ currentSlide.message }}
        </div>
        <div v-if="!currentSlide.snapshot && currentSlide.players?.length" class="who">
          <div
            v-for="p in currentSlide.players"
            :key="p.playerId"
            class="player-pill"
          >
            <div
              class="mini-avatar"
              :class="p.avatarEffect"
              :style="avatarStyleFor(p.avatarIndex, p.avatarSpriteSheet)"
            />
            <span class="player-pill-name">{{ p.playerNameUpper }}</span>
          </div>
        </div>
        <div v-if="currentSlide.snapshot" class="snapshot-content">
          <div class="snapshot-image">
            <PixelCanvas
              :pixel-array="currentSlide.snapshot.pixels"
              :resolution="currentSlide.snapshot.pixels.length"
              :is-revealing="false"
              :is-status-icon="false"
              :timer-duration="0"
              :pause-reveal="false"
            />
          </div>
          <div class="snapshot-copy">
            <div
              class="answer-line"
              :class="currentSlide.snapshot.isCorrect ? 'answer-correct' : 'answer-wrong'"
            >
              <span>{{ currentSlide.snapshot.isCorrect ? "✅" : "❌" }}</span>
              <span>{{ currentSlide.snapshot.givenAnswer }}</span>
            </div>
            <div
              v-if="!currentSlide.snapshot.isCorrect"
              class="correct-answer-line"
            >
              Correct answer was
              <span class="correct-answer-value">{{ currentSlide.snapshot.correctAnswer }}</span>
            </div>
            <div class="message">{{ currentSlide.message }}</div>
            <div class="who">
              <div class="player-pill">
                <div
                  class="mini-avatar"
                  :class="currentSlide.snapshot.player.avatarEffect ?? 'none'"
                  :style="avatarStyleFor(currentSlide.snapshot.player.avatarIndex, currentSlide.snapshot.player.avatarSpriteSheet)"
                />
                <span class="player-pill-name">
                  {{ currentSlide.snapshot.player.username.toUpperCase() }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { toRef } from "vue"
import RobotModerator from "@/components/game-ui/RobotModerator.vue"
import PixelCanvas from "@/components/canvas/PixelCanvas.vue"
import { usePartyTitles } from "@/composables/usePartyTitles"
import { getAvatarStyle } from "@/utils/avatar"
import type { PartyPlayerStats } from "@/types/party"

const props = withDefaults(
  defineProps<{
    players: PartyPlayerStats[]
    waiting?: boolean
  }>(),
  { waiting: false },
)

const { currentSlide, handlePillClick } = usePartyTitles(
  toRef(props, "players"),
  toRef(props, "waiting"),
)

const avatarStyleFor = (
  avatarIndex: number,
  avatarSpriteSheet?: PartyPlayerStats["avatarSpriteSheet"],
) => {
  return getAvatarStyle(avatarIndex, avatarSpriteSheet)
}
</script>

<style scoped>
.party-titles {
  display: grid;
  grid-template-columns: 60px auto;
  align-items: start;
  gap: 16px;
  width: 100%;
  margin: 16px 0;
  @media (min-width: 576px) {
    grid-template-columns: 80px auto;
  }
}

.title-pill {
  cursor: pointer;
  min-height: 244px;
  box-sizing: border-box;
  padding: 16px;
  border-radius: 8px;
  text-align: left;
  font-weight: 900;
  font-size: 18px;
  letter-spacing: 1px;
  line-height: 1.5;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  border: 2px solid var(--primary);
  color: rgba(255, 255, 255, 0.92);
  @media (min-width: 576px) {
    font-size: 20px;
  }
}

.snapshot-title-pill {
  min-height: 244px;
}

.snapshot-content {
  display: grid;
  grid-template-columns: minmax(110px, 34%) 1fr;
  gap: 32px;
  height: 100%;
  align-items: start;
}

.snapshot-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
}

.snapshot-copy .who {
  margin-top: 12px;
}

.snapshot-image {
  position: relative;
  width: 100%;
  height: 100%;
  margin: 0 auto;
  aspect-ratio: 1;
  box-sizing: border-box;
}

.snapshot-image :deep(.canvas-wrapper),
.snapshot-image :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.snapshot-copy .player-pill {
  max-width: 100%;
  overflow: hidden;
}

.snapshot-copy .player-pill-name {
  overflow: hidden;
  text-overflow: ellipsis;
}

.answer-line {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  overflow-wrap: anywhere;
  font-weight: 900;
  text-transform: uppercase;
}

.answer-correct { color: var(--neon-success); }
.answer-wrong { color: var(--neon-error); }

.correct-answer-line {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 700;
  text-transform: none;
  color: rgba(255, 255, 255, 0.75);
}

.correct-answer-value {
  color: var(--neon-success);
  font-weight: 900;
  text-transform: uppercase;
}

.title-line {
  display: flex;
  align-items: center;
  gap: 10px;
  text-transform: uppercase;
  color: var(--neon-yellow);
}

.emoji {
  font-size: 22px;
  @media (min-width: 576px) {
    font-size: 26px;
  }
}

.title {
  font-size: 20px;
  letter-spacing: 1px;
  @media (min-width: 576px) {
    font-size: 22px;
    letter-spacing: 2px;
  }
}

.message {
  margin-top: 6px;
  white-space: pre-line;
}

.who {
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.player-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px 4px 4px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.3);
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.mini-avatar {
  width: 22px;
  height: 22px;
  border-radius: 4px;
  background-color: #2d3748;
  flex-shrink: 0;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
}

.player-pill-name {
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
}
</style>