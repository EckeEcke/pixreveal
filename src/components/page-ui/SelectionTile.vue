<template>
  <button
    class="neon-btn"
    :class="{ shiny: isShiny, 'neon-btn--lg': size === 'lg' }"
    :style="{ '--btn-color': btnColor }"
    @click="handleClick"
    @mouseenter="soundStore.handleHoverSound"
    :disabled="disabled || loading"
  >
    <Icon :icon="iconName || ''" class="background-icon" />

    <div class="tile-main">
      <div class="visual-wrap">
        <slot name="visual">
          <Icon :icon="iconName || ''" class="btn-icon" />
        </slot>
      </div>

      <div class="text-wrapper">
        <span class="btn-text">{{ btnText }}</span>
        <span class="sub-title">{{ subTitle }}</span>
      </div>
    </div>

    <div v-if="hasInfo" class="tile-info">
      <span v-if="highScore" class="info-chip info-chip--status">
        <Icon icon="fa6-solid:crown" /> {{ highScore }}
      </span>
      <span
        v-if="highscorePossible && !highScore"
        class="info-chip info-chip--status tooltip-badge"
        tabindex="0"
        data-tooltip="Set your own highscore"
      >
        <Icon icon="fa6-solid:crown" />
      </span>
      <span v-if="maxPlayers && maxPlayers > 1" class="info-chip info-chip--status">
        <Icon icon="heroicons:user-group-solid" /> 2-10
      </span>
      <span v-if="maxPlayers && maxPlayers === 1" class="info-chip info-chip--status">
        <Icon icon="heroicons:user-16-solid" /> 1
      </span>

      <span v-for="(badge, index) in featureBadges" :key="index" class="info-meta">
        {{ badge }}
      </span>

      <span v-if="cornerText" class="info-chip info-chip--status info-chip--end">
        <Icon icon="pixel:clock" /> Ends in {{ cornerText }}
      </span>
    </div>

    <div v-if="loading" class="loading-overlay">
      <LoadingAnimation size="small" />
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { useSoundStore } from "@/stores/sound"
import { Icon } from "@iconify/vue"
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue"

const props = defineProps<{
  iconName?: string
  btnFunction?: (event: MouseEvent) => void
  btnText?: string
  subTitle?: string
  btnColor?: string
  disabled?: boolean
  loading?: boolean
  isShiny?: boolean
  maxPlayers?: number
  highScore?: number
  highscorePossible?: boolean
  cornerText?: string
  size?: "default" | "lg"
  featureBadges?: string[]
}>()

const soundStore = useSoundStore()

const hasInfo = computed(
  () =>
    !!props.maxPlayers ||
    !!props.highScore ||
    !!props.highscorePossible ||
    !!props.cornerText ||
    !!props.featureBadges?.length,
)

const handleClick = (event: MouseEvent) => {
  props.btnFunction?.(event)
}
</script>

<style scoped>
.neon-btn {
  --visual-size: 56px;
  --icon-pad: 8px;
  position: relative;
  overflow: hidden;
  background: rgba(12, 8, 20, 0.72);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  padding: 0;
  height: 100%;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 8px 24px rgba(0, 0, 0, 0.32);
  transition:
    transform 0.14s ease,
    border-color 0.2s ease,
    box-shadow 0.14s ease,
    background-color 0.2s ease;
}

.neon-btn.shiny::after,
.neon-btn:hover::after {
  content: "";
  position: absolute;
  top: -50%;
  left: -60%;
  width: 30%;
  height: 300%;
  background: rgba(255, 255, 255, 0.2);
  transform: rotate(30deg);
  animation: shine 4s infinite;
  pointer-events: none;
  z-index: 4;
}

.neon-btn:hover {
  transform: translateY(-2px);
  background: rgba(18, 12, 28, 0.85);
  border-color: color-mix(in srgb, var(--btn-color) 45%, rgba(255, 255, 255, 0.18));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 10px 26px rgba(0, 0, 0, 0.38);
}

.neon-btn:active {
  transform: translateY(1px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 4px 14px rgba(0, 0, 0, 0.35);
}

.neon-btn:disabled {
  opacity: 0.3;
  box-shadow: none;
  pointer-events: none;
}

.background-icon {
  position: absolute;
  right: -12px;
  bottom: -16px;
  color: var(--btn-color);
  font-size: 108px;
  opacity: 0.04;
  transition: opacity 0.25s ease, transform 0.25s ease;
  pointer-events: none;
  z-index: 0;
}

.neon-btn:hover .background-icon {
  opacity: 0.08;
}

.tile-main {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 16px;
  padding: 18px 18px 16px;
  text-align: left;
}

.visual-wrap {
  position: relative;
  flex: 0 0 auto;
  display: flex;
}

.btn-icon {
  background: color-mix(in srgb, var(--btn-color) 12%, rgba(0, 0, 0, 0.45));
  flex: 0 0 auto;
  font-size: calc(var(--visual-size) - 2px - 2 * var(--icon-pad));
  color: var(--btn-color);
  padding: var(--icon-pad);
  border: 1px solid color-mix(in srgb, var(--btn-color) 40%, rgba(255, 255, 255, 0.1));
  border-radius: 8px;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.neon-btn:hover .btn-icon {
  background: color-mix(in srgb, var(--btn-color) 20%, rgba(0, 0, 0, 0.45));
  border-color: var(--btn-color);
}

.text-wrapper {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1 1 auto;
  text-align: left;
}

.btn-text {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.8px;

  @media (min-width: 576px) {
    font-size: 18px;
  }
}

.sub-title {
  color: rgba(255, 255, 255, 0.65);
  font-size: 14px;
  font-family: var(--font-display);
  line-height: 1.35;
}

.tile-info {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  box-sizing: border-box;
  padding: 9px 18px;
  background: rgba(0, 0, 0, 0.14);
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  text-align: left;
}

.info-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--font-display);
  font-size: 12px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  padding: 5px 9px;
  border-radius: 6px;
  white-space: nowrap;
}

.info-chip--status {
  color: var(--btn-color);
  font-weight: 700;
}

.info-meta {
  display: inline-flex;
  align-items: center;
  font-family: var(--font-display);
  font-size: 12px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.58);
  white-space: nowrap;
}

.info-chip + .info-meta {
  margin-left: 6px;
}

.info-meta + .info-meta::before {
  content: "·";
  margin-right: 12px;
  color: rgba(255, 255, 255, 0.25);
}

.info-chip--end {
  margin-left: auto;
  background: none;
  border: none;
  color: var(--color-secondary);
  min-width: 112px;
  text-align: left;
  padding-right: 0;
}

.tooltip-badge {
  position: relative;
  cursor: help;
}

.tooltip-badge::after {
  content: attr(data-tooltip);
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  background: rgba(0, 0, 0, 0.92);
  color: #fff;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 400;
  line-height: 1.3;
  padding: 6px 8px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  white-space: nowrap;
  opacity: 0;
  transform: translateY(4px);
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.2s ease;
  z-index: 5;
}

.tooltip-badge:hover::after,
.tooltip-badge:focus-visible::after {
  opacity: 1;
  transform: translateY(0);
}

.loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (min-width: 1024px) {
  .neon-btn--lg {
    --visual-size: 76px;
    --icon-pad: 12px;
    min-height: 204px;
  }

  .neon-btn--lg .tile-main {
    gap: 22px;
    padding: 28px 26px 24px;
  }

  .neon-btn--lg .btn-text {
    font-size: clamp(20px, 2vw, 26px);
    white-space: nowrap;
  }

  .neon-btn--lg .sub-title {
    font-size: 15px;
  }

  .neon-btn--lg .background-icon {
    font-size: 168px;
    right: -20px;
    bottom: -24px;
  }

  .neon-btn--lg .tile-info {
    min-height: 52px;
    padding: 11px 26px;
  }

  .neon-btn--lg .info-chip,
  .neon-btn--lg .info-meta {
    font-size: 13px;
  }

  .neon-btn--lg .info-chip {
    padding: 7px 12px;
  }
}
</style>