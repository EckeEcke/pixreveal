<template>
  <ModalWrapper @close="emit('close')">
    <button
      class="close-btn"
      type="button"
      aria-label="Close player profile"
      data-sfx="back"
      @click="emit('close')"
    >
      <Icon icon="pixel:window-close-solid" />
    </button>

    <header class="profile-header">
      <p class="eyebrow">YOUR PLAYER</p>
      <h2 class="profile-title">Player <span>Profile</span></h2>
    </header>

    <div class="profile-identity">
      <span class="avatar-image" :class="playerStore.playerAvatarEffect" :style="avatarStyle" aria-hidden="true" />
      <strong class="player-name" :class="nameEffectClass">{{ playerStore.playerName || "MYSTERY PLAYER" }}</strong>
      <button
        class="edit-btn"
        type="button"
        data-sfx="click"
        aria-label="Edit player"
        @click="emit('edit')"
      >
        <Icon icon="pixel:edit-solid" aria-hidden="true" />
        <span>EDIT</span>
      </button>
    </div>

    <button
      v-if="achievementsStore.isLoaded"
      class="unlock-progress"
      :class="{ 'unlock-progress--complete': !nextReward }"
      type="button"
      data-sfx="click"
      aria-label="View achievements and unlock progress"
      @click="emit('achievements')"
    >
      <span class="progress-heading">
        <span>{{ nextReward ? 'NEXT UNLOCK' : 'ALL REWARDS UNLOCKED' }}</span>
        <strong>{{ rewardProgress }} / {{ rewardTarget }}</strong>
      </span>
      <span class="reward-row">
        <span class="reward-preview" aria-hidden="true">
          <strong v-if="nextReward?.kind === 'name'" :class="`name-effect-${nextReward.effect}`">
            {{ playerStore.playerName || 'PLAYER' }}
          </strong>
          <span
            v-else-if="nextReward"
            class="reward-avatar"
            :class="nextReward.kind === 'avatar' ? nextReward.effect : undefined"
            :style="nextReward.kind === 'avatars' ? getAvatarStyle(0, 'unlockables') : avatarStyle"
          />
          <Icon v-else icon="pixel:trophy-solid" />
        </span>
        <span class="reward-copy">
          <strong>{{ nextReward?.title || 'Collection complete' }}</strong>
          <span v-if="nextReward">
            {{ remainingAchievements }} {{ remainingAchievements === 1 ? 'achievement' : 'achievements' }} to go
          </span>
          <span v-else>Enjoy your avatars and effects</span>
        </span>
        <Icon icon="pixel:chevron-right" class="row-chevron" aria-hidden="true" />
      </span>
      <span
        class="progress-track"
        role="progressbar"
        :aria-label="nextReward ? `Progress towards ${nextReward.title}` : 'All rewards unlocked'"
        :aria-valuenow="rewardProgress"
        :aria-valuemin="0"
        :aria-valuemax="rewardTarget"
        :aria-valuetext="`${rewardProgress} of ${rewardTarget} achievements`"
      >
        <span class="progress-fill" :style="{ width: `${rewardProgress / rewardTarget * 100}%` }" />
      </span>
    </button>

    <div class="profile-actions">
      <button
        class="action-row"
        type="button"
        data-sfx="click"
        @click="emit('achievements')"
      >
        <Icon icon="pixel:trophy-solid" class="action-icon action-icon--achievements" aria-hidden="true" />
        <span>ACHIEVEMENTS</span>
        <strong>{{ achievementsStore.unlockedCount }} / {{ ACHIEVEMENTS.length }}</strong>
        <Icon icon="pixel:chevron-right" class="row-chevron" aria-hidden="true" />
      </button>
      <button
        class="action-row"
        type="button"
        data-sfx="click"
        @click="emit('stats')"
      >
        <Icon icon="pixel:chart-up" class="action-icon action-icon--stats" aria-hidden="true" />
        <span>STATS</span>
        <Icon icon="pixel:chevron-right" class="row-chevron" aria-hidden="true" />
      </button>
      <button
        class="action-row"
        type="button"
        data-sfx="click"
        @click="emit('unlockables')"
      >
        <Icon icon="pixel:lock-alt-solid" class="action-icon action-icon--unlockables" aria-hidden="true" />
        <span>UNLOCKABLES</span>
        <Icon icon="pixel:chevron-right" class="row-chevron" aria-hidden="true" />
      </button>
    </div>
  </ModalWrapper>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { Icon } from "@iconify/vue";
import ModalWrapper from "@/components/modals/ModalWrapper.vue";
import { usePlayerStore } from "@/stores/player";
import { useAchievementsStore } from "@/stores/achievements";
import { ACHIEVEMENTS } from "@/data/achievements";
import { AVATAR_EFFECTS, NAME_EFFECTS, BONUS_AVATAR_ACHIEVEMENT_THRESHOLD } from "@/data/unlockables";
import { getAvatarStyle } from "@/utils/avatar";

const emit = defineEmits<{
  close: [];
  edit: [];
  achievements: [];
  unlockables: [];
  stats: [];
}>();

const playerStore = usePlayerStore();
const achievementsStore = useAchievementsStore();

const avatarStyle = computed(() =>
  getAvatarStyle(playerStore.avatarIndex, playerStore.avatarSpriteSheet),
);
const nameEffectClass = computed(() =>
  playerStore.playerNameEffect === "none"
    ? undefined
    : `name-effect-${playerStore.playerNameEffect}`,
);

const rewards = [
  { title: 'Bonus Avatars', unlockAt: BONUS_AVATAR_ACHIEVEMENT_THRESHOLD, kind: 'avatars', effect: '' },
  ...AVATAR_EFFECTS.map(effect => ({ ...effect, kind: 'avatar', effect: effect.id })),
  ...NAME_EFFECTS.map(effect => ({ ...effect, kind: 'name', effect: effect.id })),
].sort((a, b) => a.unlockAt - b.unlockAt);

const nextReward = computed(() =>
  rewards.find(reward => achievementsStore.cosmeticProgress < reward.unlockAt),
);
const rewardTarget = computed(() => nextReward.value?.unlockAt ?? rewards[rewards.length - 1]!.unlockAt);
const rewardProgress = computed(() => Math.min(achievementsStore.cosmeticProgress, rewardTarget.value));
const remainingAchievements = computed(() => rewardTarget.value - rewardProgress.value);

onMounted(() => {
  void achievementsStore.loadAchievements();
});
</script>

<style scoped>
.profile-header {
  margin-bottom: 18px;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.profile-title {
  margin: 0;
  color: #fff;
  font-size: clamp(24px, 6vw, 30px);
  font-weight: 900;
  line-height: 1.1;
  text-shadow: none;
  text-transform: none;
}

.profile-title span {
  color: var(--primary);
}

.profile-identity {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
}

.avatar-image {
  display: block;
  flex: 0 0 64px;
  width: 64px;
  height: 64px;
  border-radius: 6px;
  background-color: #20232b;
  background-repeat: no-repeat;
  image-rendering: pixelated;
}

.player-name {
  flex: 1 1 0;
  min-width: 0;
  overflow-wrap: anywhere;
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: 20px;
  text-transform: uppercase;
}

.edit-btn {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 12px;
  border: 2px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
  color: rgba(255, 255, 255, 0.85);
  font-family: var(--font-display), sans-serif;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}

.edit-btn:hover {
  border-color: rgba(255, 255, 255, 0.35);
  background: rgba(255, 255, 255, 0.08);
}

.edit-btn:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.unlock-progress {
  display: grid;
  width: 100%;
  gap: 14px;
  margin-top: 12px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  color: #fff;
  font-family: var(--font-display), sans-serif;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}

.unlock-progress:hover {
  border-color: rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.09);
}

.unlock-progress:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.progress-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: rgba(255, 255, 255, 0.55);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.progress-heading strong {
  flex-shrink: 0;
  color: #fff;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  letter-spacing: normal;
}

.reward-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.reward-preview {
  display: flex;
  flex: 0 0 80px;
  align-items: center;
  justify-content: center;
  height: 48px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.22);
}

.reward-preview strong {
  overflow: hidden;
  max-width: 100%;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reward-preview > svg {
  color: var(--neon-mint);
  font-size: 28px;
}

.reward-avatar {
  display: block;
  width: 40px;
  height: 40px;
  border-radius: 3px;
}

.reward-copy {
  display: grid;
  flex: 1;
  gap: 5px;
  min-width: 0;
}

.reward-copy strong {
  font-size: 14px;
  overflow-wrap: anywhere;
}

.reward-copy > span {
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  line-height: 1.4;
}

.row-chevron {
  flex-shrink: 0;
  color: rgba(255, 255, 255, 0.4);
  font-size: 18px;
}

.progress-track {
  display: block;
  overflow: hidden;
  height: 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.4);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.progress-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--primary);
  transition: width 0.6s ease;
}

.unlock-progress--complete {
  border-color: color-mix(in srgb, var(--neon-mint) 45%, transparent);
}

.unlock-progress--complete .progress-heading,
.unlock-progress--complete .progress-heading strong,
.unlock-progress--complete .reward-copy > span {
  color: var(--neon-mint);
}

.unlock-progress--complete .progress-fill {
  background: var(--neon-mint);
}

.profile-actions {
  display: grid;
  gap: 10px;
  margin-top: 12px;
}

.action-row {
  display: flex;
  align-items: center;
  min-height: 48px;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.04);
  font-family: var(--font-display), sans-serif;
  font-size: 13px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}

.action-row:hover {
  border-color: rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.09);
}

.action-row:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.action-icon {
  flex-shrink: 0;
  font-size: 20px;
}

.action-icon--achievements {
  color: var(--neon-yellow, #ffe34d);
}

.action-icon--unlockables {
  color: var(--neon-cyan);
}

.action-icon--stats {
  color: var(--neon-mint);
}

.action-row > span {
  flex: 1;
}

.action-row > strong {
  color: #fff;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 480px) {
  .avatar-image {
    flex-basis: 56px;
    width: 56px;
    height: 56px;
  }

  .player-name {
    font-size: 17px;
  }

  .edit-btn span {
    display: none;
  }

  .edit-btn {
    width: 40px;
    padding: 0;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .progress-fill {
    transition: none;
  }
}
</style>