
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

    <span v-if="isNew" class="new-badge">NEW</span>

    <div class="btn-content">
      <slot name="visual">
        <Icon :icon="iconName || ''" class="btn-icon" />
      </slot>
      <div class="content-column">
        <div class="text-wrapper">
          <span class="btn-text">{{ btnText }}</span>
          <span class="sub-title">{{ subTitle }}</span>
        </div>

        <div v-if="featureBadges && featureBadges.length" class="feature-badges">
          <span v-for="(badge, index) in featureBadges" :key="index" class="feature-badge">
            {{ badge }}
          </span>
        </div>
      </div>
    </div>

    <div v-if="maxPlayers || highScore || highscorePossible" class="top-badges">
      <span v-if="highScore" class="player-info"
        ><Icon icon="fa6-solid:crown" /> {{ highScore }}</span
      >
      <span
        v-if="highscorePossible && !highScore"
        class="player-info tooltip-badge"
        tabindex="0"
        data-tooltip="Set your own highscore"
      >
        <Icon icon="fa6-solid:crown" />
      </span>
      <span v-if="maxPlayers && maxPlayers > 1" class="player-info"
        ><Icon icon="heroicons:user-group-solid" /> 2-10</span
      >
      <span v-if="maxPlayers && maxPlayers === 1" class="player-info"
        ><Icon icon="heroicons:user-16-solid" /> 1</span
      >
    </div>

    <span v-if="cornerText" class="corner-info"><Icon icon="pixel:clock" /> Ends in {{ cornerText }}</span>
    <div v-if="loading" class="loading-overlay">
      <LoadingAnimation size="small" />
    </div>
  </button>
</template>

<script setup lang="ts">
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
  isNew?: boolean;
  cornerText?: string;
  size?: "default" | "lg";
  featureBadges?: string[];
}>();

const soundStore = useSoundStore();

const handleClick = (event: MouseEvent) => {
  props.btnFunction?.(event);
};
</script>

<style scoped>
.neon-btn {
  --left-block-width: 12px;
  position: relative;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(12px);
  border-radius: 8px;
  border: none;
  padding: 24px 16px;
  padding-left: calc(16px + var(--left-block-width));
  min-height: 136px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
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

  @media (min-width: 575px) {
    min-height: 160px;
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

.btn-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 18px;
  width: 100%;
}

.btn-icon {
  background: linear-gradient(
    135deg,
    rgb(from var(--btn-color) r g b / 0.5) 0%,
    rgba(0, 40, 40, 0.1) 40%,
    rgba(0, 0, 0, 0.5) 100%
  );
  box-shadow:
    inset 0 0 10px rgba(0, 255, 255, 0.2);
  flex: 0 0 auto;
  font-size: 40px;
  color: var(--btn-color);
  padding: 8px;
  border: 1px solid var(--btn-color);
  border-radius: 8px;
  transition: all 0.3s ease;
  opacity: 0.7;
}

.content-column {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  flex: 1 1 auto;
}

.text-wrapper {
  display: flex;
  flex-direction: column;
  gap: 4px;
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

.top-badges {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
  line-height: 1;
}

.player-info {
  color: var(--color-secondary);
  background: rgba(0, 0, 0, 0.3);
  padding: 4px 8px;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 4px;
  min-width: 36px;
  box-shadow: none;
}

.tooltip-badge {
  position: relative;
  cursor: help;
}

.tooltip-badge::after {
  content: attr(data-tooltip);
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  background: rgba(0, 0, 0, 0.9);
  color: #fff;
  font-family: var(--font-display);
  font-size: 11px;
  line-height: 1.3;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  white-space: nowrap;
  opacity: 0;
  transform: translateY(-4px);
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.2s ease;
  z-index: 5;
}

.tooltip-badge:hover::after,
.tooltip-badge:focus-visible::after {
  opacity: 1;
  transform: translateY(0);
}

.new-badge {
  position: absolute;
  top: 10px;
  left: calc(var(--left-block-width) + 8px);
  z-index: 2;
  font-family: var(--font-display);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1px;
  color: #000;
  background: var(--neon-yellow);
  padding: 2px 6px;
  border-radius: 4px;
  box-shadow: 0 0 8px var(--yellow-glow);
  animation: new-pulse 1.6s ease-in-out infinite;
}

@keyframes new-pulse {
  0%,
  100% {
    transform: scale(1);
    box-shadow: 0 0 8px rgba(255, 210, 63, 0.6);
  }
  50% {
    transform: scale(1.08);
    box-shadow: 0 0 14px rgba(255, 210, 63, 0.9);
  }
}

.corner-info {
  display: flex;
  align-items: center;
  gap: 4px;
  position: absolute;
  bottom: 12px;
  right: 12px;
  z-index: 2;
  min-width: 70px;
  text-align: left;
  color: var(--color-secondary);
  background: rgba(0, 0, 0, 0.3);
  padding: 4px 8px;
  border-radius: 8px;
  font-family: var(--font-display);
  font-size: 12px;
  box-shadow: none;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
}

.feature-badges {
  display: none;
  position: relative;
  z-index: 2;
  flex-wrap: wrap;
  gap: 8px;

  @media (min-width: 1024px) {
    display: flex;
  }
}

.feature-badge {
  font-family: var(--font-display);
  font-size: 11px;
  line-height: 1;
  color: #ffffffaa;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.15);
  padding: 5px 9px;
  border-radius: 6px;
  white-space: nowrap;
}

@media (min-width: 1024px) {
  .neon-btn--lg {
    min-height: 220px;
    padding: 32px 24px;
    padding-left: calc(24px + var(--left-block-width));
  }

  .neon-btn--lg .btn-icon {
    font-size: 54px;
    padding: 12px;
  }

  .neon-btn--lg .btn-text {
    font-size: 24px;
  }

  .neon-btn--lg .sub-title {
    font-size: 16px;
  }

  .neon-btn--lg .background-icon {
    font-size: 160px;
  }

  .neon-btn--lg .top-badges {
    top: 16px;
    right: 16px;
    gap: 4px;
  }

  .neon-btn--lg .player-info {
    font-size: 14px;
    padding: 6px 10px;
  }

  .neon-btn--lg .corner-info {
    font-size: 14px;
    padding: 6px 10px;
    bottom: 16px;
    right: 16px;
  }

  .neon-btn--lg .new-badge {
    font-size: 12px;
    padding: 3px 8px;
  }

  .neon-btn--lg .content-column {
    gap: 16px;
  }

  .neon-btn--lg .feature-badge {
    font-size: 13px;
    padding: 6px 12px;
  }
}
</style>
