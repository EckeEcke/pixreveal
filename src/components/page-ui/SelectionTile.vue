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
    <div class="glow-layer"></div>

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
      <span v-if="highScore" class="info-chip info-chip--status"
        ><Icon icon="fa6-solid:crown" /> {{ highScore }}</span
      >
      <span
        v-if="highscorePossible && !highScore"
        class="info-chip info-chip--status tooltip-badge"
        tabindex="0"
        data-tooltip="Set your own highscore"
      >
        <Icon icon="fa6-solid:crown" />
      </span>
      <span v-if="maxPlayers && maxPlayers > 1" class="info-chip info-chip--status"
        ><Icon icon="heroicons:user-group-solid" /> 2-10</span
      >
      <span v-if="maxPlayers && maxPlayers === 1" class="info-chip info-chip--status"
        ><Icon icon="heroicons:user-16-solid" /> 1</span
      >

      <span v-for="(badge, index) in featureBadges" :key="index" class="info-chip">
        {{ badge }}
      </span>

      <span v-if="cornerText" class="info-chip info-chip--status info-chip--end"
        ><Icon icon="pixel:clock" /> Ends in {{ cornerText }}</span
      >
    </div>

    <div v-if="loading" class="loading-overlay">
      <LoadingAnimation size="small" />
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useSoundStore } from "@/stores/sound";
import { Icon } from "@iconify/vue";
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue";

const props = defineProps<{
  iconName?: string;
  btnFunction?: (event: MouseEvent) => void;
  btnText?: string;
  subTitle?: string;
  btnColor?: string;
  disabled?: boolean;
  loading?: boolean;
  isShiny?: boolean;
  maxPlayers?: number;
  highScore?: number;
  highscorePossible?: boolean;
  cornerText?: string;
  size?: "default" | "lg";
  featureBadges?: string[];
}>();

const soundStore = useSoundStore();

const hasInfo = computed(
  () =>
    !!props.maxPlayers ||
    !!props.highScore ||
    !!props.highscorePossible ||
    !!props.cornerText ||
    !!props.featureBadges?.length,
);

const handleClick = (event: MouseEvent) => {
  props.btnFunction?.(event);
};
</script>

<style scoped>
.neon-btn {
  --left-block-width: 10px;
  /* Outer size of the icon box (also usable by slot content via var(--visual-size)) */
  --visual-size: 58px;
  --icon-pad: 8px;
  position: relative;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(12px);
  border-radius: 8px;
  border: none;
  padding: 0;
  /* fill the grid cell, so tiles in the same row get the same height */
  height: 100%;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.35),
    0 8px 24px rgba(0, 0, 0, 0.35);

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    width: var(--left-block-width);
    background-color: var(--btn-color);
    opacity: 0.7;
    transition: all 0.3s ease;
  }

  &:hover::before {
    opacity: 1;
  }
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
}

.neon-btn:hover .background-icon {
  opacity: 0.1;
}

.neon-btn:disabled {
  opacity: 0.3;
  box-shadow: none;
  pointer-events: none;
  color: red;
}

.glow-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(
    circle at center,
    var(--btn-color) 0%,
    transparent 70%
  );
  opacity: 0.1;
  transition: opacity 0.3s ease;
}

/* ---------- Top section: icon left, title + text right ---------- */
.tile-main {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 18px;
  padding: 18px 16px 16px calc(16px + var(--left-block-width));
  text-align: left;
}

.visual-wrap {
  position: relative;
  flex: 0 0 auto;
  display: flex;
}

.btn-icon {
  background: linear-gradient(
    135deg,
    rgb(from var(--btn-color) r g b / 0.5) 0%,
    rgba(0, 40, 40, 0.1) 40%,
    rgba(0, 0, 0, 0.5) 100%
  );
  box-shadow: inset 0 0 10px rgba(0, 255, 255, 0.2);
  flex: 0 0 auto;
  /* outer size = font-size + 2 * padding + 2 * 1px border = --visual-size */
  font-size: calc(var(--visual-size) - 2px - 2 * var(--icon-pad));
  color: var(--btn-color);
  padding: var(--icon-pad);
  border: 1px solid var(--btn-color);
  border-radius: 8px;
  transition: all 0.3s ease;
  opacity: 0.7;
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
  letter-spacing: 1px;
  text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.6);

  @media (min-width: 576px) {
    font-size: 18px;
  }
}

.sub-title {
  color: #ffffffb0;
  font-size: 14px;
  font-family: var(--font-display);
  line-height: 1.35;
}

.neon-btn:hover {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 0 20px color-mix(in srgb, var(--btn-color) 55%, transparent);
  animation: 0.3s light-float forwards ease-in-out;

  .btn-icon {
    opacity: 1;
  }
}

.neon-btn:hover .glow-layer {
  opacity: 0.3;
}

.neon-btn:active {
  transform: translateY(-2px);
  filter: brightness(1.2);
}

.background-icon {
  position: absolute;
  right: -24px;
  bottom: -24px;
  color: var(--btn-color);
  font-size: 120px;
  opacity: 0.05;
  transition: 0.3s all;
}

/* ---------- Bottom section: info row ---------- */
.tile-info {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-height: 44px;
  box-sizing: border-box;
  padding: 8px 16px 8px calc(16px + var(--left-block-width));
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  text-align: left;
}

/* One style for every badge: same background, same border */
.info-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--font-display);
  font-size: 12px;
  line-height: 1;
  color: #ffffffaa;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.15);
  padding: 6px 10px;
  border-radius: 6px;
  white-space: nowrap;
}

/* Status chips (players, highscore, timer) differ only by text color */
.info-chip--status {
  color: var(--color-secondary);
  font-weight: 700;
}

.info-chip--end {
  margin-left: auto;
  background: none;
  border: none;
  min-width: 112px;
  text-align: left;
}

.tooltip-badge {
  position: relative;
  cursor: help;
}

/* Tooltip opens upwards, because the chip now sits at the bottom edge of the tile */
.tooltip-badge::after {
  content: attr(data-tooltip);
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  background: rgba(0, 0, 0, 0.9);
  color: #fff;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 400;
  line-height: 1.3;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  white-space: nowrap;
  opacity: 0;
  transform: translateY(4px);
  pointer-events: none;
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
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
    /* wider color bar, so lg reads as the bigger tile */
    --left-block-width: 12px;
    --visual-size: 80px;
    --icon-pad: 12px;
    min-height: 210px;
  }

  .neon-btn--lg .tile-main {
    gap: 24px;
    padding: 32px 28px 28px calc(28px + var(--left-block-width));
  }

  .neon-btn--lg .btn-text {
    font-size: 28px;
  }

  .neon-btn--lg .sub-title {
    font-size: 16px;
  }

  .neon-btn--lg .background-icon {
    font-size: 200px;
    right: -32px;
    bottom: -32px;
  }

  .neon-btn--lg .tile-info {
    min-height: 56px;
    padding: 12px 28px 12px calc(28px + var(--left-block-width));
  }

  .neon-btn--lg .info-chip {
    font-size: 14px;
    padding: 8px 14px;
  }
}
</style>