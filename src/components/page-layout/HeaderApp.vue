<template>
  <header v-show="!configStore.showManual">
    <div>
      <router-link to="/" class="logo-link">
        <div class="logo">
          Pix<span>Reveal</span>
          <span class="hook">{{ subTitle ? subTitle : 'Guess the pixel art' }}</span>
        </div>
      </router-link>
    </div>
    <div class="header-actions">
      <a
        v-if="twitchLive"
        class="live-badge"
        href="https://www.twitch.tv/eckeeckeecke"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Watch the live Twitch stream"
      >
        <span class="live-dot"></span>
        <Icon icon="pixel:twitch" class="twitch-icon" />
        <span class="live-text">LIVE</span>
      </a>
      <div class="settings-pill">
        <HeaderSettings />
        <button
          class="avatar-btn"
          type="button"
          aria-label="Open player profile"
          title="Player profile"
          data-sfx="click"
          @click="showPlayerProfileModal = true"
        >
          <span class="avatar-image" :class="playerStore.playerAvatarEffect" :style="avatarStyle"></span>
        </button>
      </div> 
    </div>
  </header>
  <div class="back-btn-wrapper">
    <button
      v-if="showBackBtn"
      class="back-btn"
      @click="$router.back()"
      data-sfx="back"
    >
      <Icon icon="pixel:angle-left-solid" />
    </button>
  </div>

  <PlayerProfileModal
    v-if="showPlayerProfileModal"
    @close="showPlayerProfileModal = false"
    @edit="openPlayerEditor"
    @achievements="openAchievements"
    @unlockables="openUnlockables"
    @stats="openStats"
  />
  <AchievementsModal
    v-if="showAchievementsModal"
    @close="showAchievementsModal = false"
  />
  <UnlockablesModal
    v-if="showUnlockablesModal"
    @close="showUnlockablesModal = false"
  />
  <StatsModal
    v-if="showStatsModal"
    @close="showStatsModal = false"
  />
  <PlayerEditModal
    v-if="showPlayerEditModal"
    title="EDIT PLAYER"
    btn-text="DONE"
    @btn-click="showPlayerEditModal = false"
    @close="showPlayerEditModal = false"
  />
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useConfigStore } from "@/stores/config";
import { usePlayerStore } from "@/stores/player";
import HeaderSettings from "@/components/page-ui/HeaderSettings.vue";
import PlayerEditModal from "@/components/modals/PlayerEditModal.vue";
import PlayerProfileModal from "@/components/modals/PlayerProfileModal.vue";
import AchievementsModal from "@/components/modals/AchievementsModal.vue";
import UnlockablesModal from "@/components/modals/UnlockablesModal.vue";
import StatsModal from "@/components/modals/StatsModal.vue";
import { Icon } from "@iconify/vue";
import { getAvatarStyle } from "@/utils/avatar";

defineProps<{
  showBackBtn?: Boolean;
  twitchLive?: boolean;
  subTitle?: string;
}>();

const configStore = useConfigStore();
const playerStore = usePlayerStore();
const showPlayerProfileModal = ref(false);
const showAchievementsModal = ref(false);
const showUnlockablesModal = ref(false);
const showStatsModal = ref(false);
const showPlayerEditModal = ref(false);

const openPlayerEditor = () => {
  showPlayerProfileModal.value = false;
  showPlayerEditModal.value = true;
};

const openAchievements = () => {
  showPlayerProfileModal.value = false;
  showAchievementsModal.value = true;
};

const openUnlockables = () => {
  showPlayerProfileModal.value = false;
  showUnlockablesModal.value = true;
};

const openStats = () => {
  showPlayerProfileModal.value = false;
  showStatsModal.value = true;
};

const avatarStyle = computed(() => {
  return getAvatarStyle(playerStore.avatarIndex, playerStore.avatarSpriteSheet);
});
</script>

<style scoped>
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding-bottom: 16px;
  margin: 0 auto;
  width: 100%;
  max-width: 700px;
  box-sizing: border-box;
  /* Hintergrundband: nach links, rechts und oben bis zum Rand, unten bleibt es an der Header-Kante */
  background: var(--header-band, #130a20);
  box-shadow: 0 0 0 100vmax var(--header-band, #130a20);
  clip-path: inset(-100vmax -100vmax 0 -100vmax);
  @media (min-width: 1024px) {
    max-width: 1000px;
  }
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
  @media (max-width: 375px) {
    gap: 8px;
  }
}

.avatar-btn {
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 10px;
  filter: drop-shadow(4px 4px 0 rgba(0, 0, 0, 0.7));
  transition:
    transform 0.15s ease,
    filter 0.15s ease;
}

.live-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 18px 10px;
  border: 2px solid var(--neon-error);
  border-radius: 6px;
  color: #fff;
  background: rgba(255, 0, 60, 0.2);
  font-family: var(--font-display), sans-serif;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 1px;
  text-decoration: none;
  filter: drop-shadow(2px 2px 0 rgba(0, 0, 0, 0.7));
  transition: transform 0.15s ease, background 0.15s ease, filter 0.15s ease;
}

@media (max-width: 499px) {
  .live-badge {
    display: none;
    padding: 6px 10px;
  }
}

.live-badge:hover {
  transform: translateY(-1px);
  filter: drop-shadow(3px 3px 0 rgba(0, 0, 0, 0.7));
  background: rgba(255, 0, 60, 0.35);
}

.live-dot {
  width: 6px;
  height: 6px;
  margin-right: 4px;
  border-radius: 50%;
  background: var(--neon-error);
  box-shadow: 0 0 6px var(--neon-error);
  animation: live-pulse 1.2s ease-in-out infinite;
}

.twitch-icon {
  font-size: 14px;
  color: var(--neon-social);
  filter: drop-shadow(1px 0 0 #fff) 
          drop-shadow(-1px 0 0 #fff) 
          drop-shadow(0 1px 0 #fff) 
          drop-shadow(0 -1px 0 #fff);
}

.live-text {
  line-height: 1;
}

@keyframes live-pulse {
  50% {
    opacity: 0.35;
  }
}

.avatar-btn:hover {
  transform: translateY(-2px);
  filter: drop-shadow(5px 5px 0 rgba(0, 0, 0, 0.7));
}

.avatar-btn:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 4px;
}

.avatar-image {
  display: block;
  width: 34px;
  height: 34px;
  border-radius: 4px;
  background-repeat: no-repeat;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.15);
  @media (min-width: 1024px) {
    width: 44px;
    height: 44px;
  }
}

.hook {
  display: block;
  font-family: var(--font-display), sans-serif;
  font-size: 16px;
  letter-spacing: 3px;
  margin-top: 2px;
  color: var(--white);
  text-shadow: 2px 2px 0 rgba(0, 0, 0, 0.6);
  @media (max-width: 575px) {
    font-size: 13px;
  }
  @media (min-width: 1024px) {
    font-size: 20px;
  }
}

.logo {
  margin: 0;
  text-align: start;
  @media (max-width: 575px) {
    font-size: 18px;
  }
}

h2 {
  margin: 0;
}

.back-btn-wrapper {
  width: 100%;
  max-width: 700px;
  margin: 0 auto;
  @media (min-width: 1024px) {
    max-width: 1000px;
  }
}

.logo-link {
  text-decoration: none;
}

.settings-pill {
  display: flex;
  align-items: center;
  gap: 12px;
}

@media (min-width: 500px) {
  .settings-pill {
    padding: 12px 16px 12px 12px;
    background: #ffffff08;
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
    border-radius: 8px;
    backdrop-filter: blur(12px);
    width: fit-content;
    filter: drop-shadow(2px 2px 0 rgba(0, 0, 0, 0.7));
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 -1px 0 rgba(0, 0, 0, 0.35), 0 8px 24px rgba(0, 0, 0, 0.35);
  }
}
</style>