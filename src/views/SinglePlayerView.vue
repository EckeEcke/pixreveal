<template>
  <div class="singleplayer-content-wrapper">
    <GameManual
      v-show="configStore.showManual"
      @close="configStore.closeManual"
    />
    <HeaderApp :show-back-btn="true" sub-title="SINGLEPLAYER MODES" />
    <main v-show="!configStore.showManual" class="singleplayer-container">
      <section class="setup-card">
        <details class="settings-disclosure">
          <summary class="settings-summary">
            <span class="settings-heading">
              <span class="settings-icon">
                <Icon icon="pixel:cog" aria-hidden="true" />
              </span>
              <span class="settings-copy">
                <span class="settings-title">Game setup</span>
                <span class="settings-subtitle">Customize your next game</span>
              </span>
            </span>
            <span class="settings-values">
              <span class="setting-chip">
                <span class="setting-chip-label">Mix</span>
                <span>{{ drawingMixLabel }}</span>
              </span>
              <span class="setting-chip">
                <span class="setting-chip-label">Rounds</span>
                <span>{{ configStore.maxRounds }}</span>
              </span>
              <span class="setting-chip">
                <span class="setting-chip-label">Time</span>
                <span>{{ configStore.revealTime }} sec</span>
              </span>
              <span
                class="setting-chip"
                :class="{ 'is-enabled': configStore.includeUgc }"
              >
                <span class="setting-chip-label">User art</span>
                <span>{{ configStore.includeUgc ? "On" : "Off" }}</span>
              </span>
            </span>
            <span class="settings-action">
              <span>Edit</span>
              <Icon
                icon="pixelarticons:chevron-down"
                class="settings-chevron"
                aria-hidden="true"
              />
            </span>
          </summary>
          <div class="settings-options">
            <GameSettingsPanel />
          </div>
        </details>
        <div class="content-wrapper">
          <div class="mode-section">
            <div class="mode-buttons">
              <SelectionTile
                size="lg"
                icon-name="pixelarticons:blocks"
                :btn-function="startGravity"
                :loading="isStarting && startingMode === 'gravity'"
                :disabled="isStarting"
                :aria-busy="isStarting && startingMode === 'gravity'"
                btn-text="GRAVITY"
                sub-title="Pixels dropping in from the top in Tetris style"
                btn-color="var(--neon-mint)"
                :feature-badges="['Bottom to Top', 'Left to Right']"
                :max-players="1"
              />
              <SelectionTile
                size="lg"
                icon-name="pixel:search"
                :btn-function="startInspect"
                :loading="isStarting && startingMode === 'inspect'"
                :disabled="isStarting"
                :aria-busy="isStarting && startingMode === 'inspect'"
                btn-text="INSPECT"
                sub-title="Use your lens to spot the art in the dark"
                btn-color="var(--neon-cyan)"
                :max-players="1"
                :feature-badges="['Control the Lens', 'Touch or Mouse']"
              />
              <SelectionTile
                size="lg"
                icon-name="pixel:hockey-mask-solid"
                :btn-function="startSurvival"
                :loading="isStarting && startingMode === 'survival'"
                :disabled="isStarting"
                :aria-busy="isStarting && startingMode === 'survival'"
                btn-text="SURVIVAL"
                sub-title="Answer correctly to gain more time"
                btn-color="var(--neon-error)"
                :max-players="1"
                :high-score="survivalStore.highscore"
                :highscore-possible="true"
                :feature-badges="['Local Highscore', 'Time based']"
              />
              <SelectionTile
                size="lg"
                icon-name="pixel:sparkles"
                :btn-function="startClassic"
                :loading="isStarting && startingMode === 'classic'"
                :disabled="isStarting"
                :aria-busy="isStarting && startingMode === 'classic'"
                btn-text="CLASSIC REVEAL"
                sub-title="Drawing gets revealed pixel by pixel"
                btn-color="var(--primary)"
                :feature-badges="['Random reveal', 'Default mode']"
                :max-players="1"
              />
            </div>
            <p v-if="isStarting" class="start-status" role="status">Starting game…</p>
            <p v-if="startError" class="start-error" role="alert">{{ startError }}</p>
          </div>
        </div>

        <div class="card-grid">
          <!-- SEO TEXT SECTION -->
          <article class="info-card seo-section">
            <h2>Free Singleplayer Pixel Art Guessing Game</h2>
            <p>
              Play <strong>PixReveal</strong>, a free pixel art guessing game, on your
              own in a desktop or mobile browser. Identify the hidden picture and
              choose from four possible answers before time runs out. No account,
              app or download is needed.
            </p>
            <p>
              Watch pixels appear in <strong>Classic Reveal</strong>, recognize
              falling blocks in <strong>Gravity</strong>, or search the dark canvas
              with a movable lens in <strong>Inspect</strong>. In
              <strong>Survival</strong>, correct answers add time as you try to beat
              your personal best. Choose a drawing mix with everyday objects,
              animals and food, or test your knowledge of movies, anime and gaming.
            </p>
          </article>
        </div>
      </section>
    </main>
    <FooterApp />
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useConfigStore } from "@/stores/config";
import FooterApp from "@/components/page-layout/FooterApp.vue";
import SelectionTile from "@/components/page-ui/SelectionTile.vue";
import GameManual from "@/components/modals/GameManual.vue";
import HeaderApp from "@/components/page-layout/HeaderApp.vue";
import GameSettingsPanel from "@/components/page-ui/GameSettingsPanel.vue";
import { useSurvivalStore } from "@/stores/survival";
import { useSingleplayerStart } from "@/composables/useSingleplayerStart";
import { Icon } from "@iconify/vue";

const configStore = useConfigStore();
const survivalStore = useSurvivalStore();
const { startSingleplayer, isStarting } = useSingleplayerStart();
const startingMode = ref("");
const startError = ref("");
const drawingMixLabel = computed(() => ({
  general: "General",
  all: "Mixed",
  nerdy: "Nerdy",
}[configStore.activePreset] || "Custom"));

const startMode = async (mode) => {
  if (isStarting.value) return;
  startingMode.value = mode;
  startError.value = "";
  try {
    if (await startSingleplayer(mode)) return;
  } catch {
    // Allow another attempt if game data or navigation could not be loaded.
  } finally {
    startingMode.value = "";
  }
  startError.value = "The game couldn't load. Please try again.";
};

const startClassic = () => startMode("classic");
const startGravity = () => startMode("gravity");
const startInspect = () => startMode("inspect");
const startSurvival = () => startMode("survival");
</script>

<style scoped>
h1 {
  margin-bottom: 0;
  font-size: 24px;
  @media (max-width: 360px) {
    font-size: 18px;
  }
}

h2 {
  margin: 0;
  text-transform: uppercase;
}

.singleplayer-content-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 95vh;
  width: 100%;
}

.singleplayer-container {
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 0 16px;
  @media (min-width: 575px) {
    margin-top: 16px;
  }
}

.setup-card {
  position: relative;
  width: 100%;
  max-width: 700px;
  @media (min-width: 1024px) {
    max-width: 1000px;
  }
  box-sizing: border-box;
}

.settings-disclosure {
  margin-top: 16px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  background:
    linear-gradient(115deg, rgba(30, 20, 35, 0.96), rgba(11, 14, 19, 0.96));
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
  overflow: hidden;
}

.settings-summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    "heading action"
    "values values";
  align-items: center;
  gap: 12px 16px;
  padding: 14px 16px;
  box-sizing: border-box;
  cursor: pointer;
  list-style: none;
  color: var(--white);
  transition: background 0.15s ease;
  border-radius: 9px;
}

.settings-summary::-webkit-details-marker {
  display: none;
}

.settings-summary:hover {
  background: rgba(255, 255, 255, 0.035);
}

.settings-disclosure[open] {
  position: relative;
  z-index: 10;
  overflow: visible;
}

.settings-disclosure[open] .settings-summary {
  border-radius: 9px 9px 0 0;
}

.settings-summary:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: -3px;
}

.settings-heading {
  grid-area: heading;
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.settings-icon {
  display: grid;
  flex: 0 0 36px;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--primary);
  font-size: 19px;
}

.settings-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.settings-title {
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1.2;
  text-transform: uppercase;
}

.settings-subtitle {
  color: rgba(255, 255, 255, 0.5);
  font-size: 11px;
  line-height: 1.3;
}

.settings-values {
  grid-area: values;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.setting-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 28px;
  padding: 0 9px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.22);
  color: rgba(255, 255, 255, 0.9);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.setting-chip-label {
  color: rgba(255, 255, 255, 0.45);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.setting-chip.is-enabled {
  border-color: rgba(77, 255, 179, 0.22);
}

.setting-chip.is-enabled > span:last-child {
  color: var(--neon-mint);
}

.settings-action {
  grid-area: action;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 34px;
  padding: 0 10px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.85);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.settings-chevron {
  flex: 0 0 auto;
  color: var(--primary);
  transition: transform 0.18s ease;
}

.settings-disclosure[open] .settings-action {
  border-color: rgba(255, 77, 0, 0.35);
  color: #fff;
}

.settings-disclosure[open] .settings-chevron {
  transform: rotate(180deg);
}

.settings-options {
  padding: 18px 16px 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.settings-options :deep(.check-box) {
  border-color: rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.45);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.45);
  transition: border-color 0.15s ease, background 0.15s ease;
}

.settings-options :deep(.check-box::after) {
  inset: 3px;
  background: var(--primary);
  clip-path: polygon(14% 46%, 0 61%, 38% 100%, 100% 18%, 84% 4%, 37% 66%);
}

.settings-options :deep(.check input:checked + .check-box) {
  border-color: var(--primary);
  background: rgba(255, 77, 0, 0.12);
}

.settings-options :deep(.check input:checked + .check-box::after) {
  transform: scale(1);
}

@media (min-width: 700px) {
  .settings-summary {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: "heading values action";
    gap: 20px;
  }

  .settings-options :deep(.game-settings-panel) {
    display: block;
  }

  .settings-options :deep(.settings-inner) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px 24px;
  }

  .settings-options :deep(.pair) {
    display: contents;
  }

  .settings-options :deep(.user-art-row) {
    align-self: end;
    height: 40px;
    min-height: 40px;
    box-sizing: border-box;
  }
}

@media (max-width: 380px) {
  .settings-summary {
    gap: 10px 8px;
    padding: 12px;
  }

  .settings-heading {
    gap: 8px;
  }

  .settings-subtitle {
    font-size: 10px;
  }

  .settings-values {
    gap: 6px;
  }

  .setting-chip {
    gap: 5px;
    padding: 0 7px;
    font-size: 10px;
  }
}

.content-wrapper {
  margin: 0;
  margin-bottom: 24px;
  display: grid;
  grid-template-columns: 1fr;
}

.mode-section {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  padding-top: 16px;
}

.mode-buttons {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
  @media (min-width: 576px) {
    gap: 16px;
    grid-template-columns: 1fr 1fr;
  }
}

.mode-buttons :deep(.neon-btn[aria-busy="true"]) {
  opacity: 1;
}

.mode-buttons :deep(.neon-btn[aria-busy="true"] .btn-content),
.mode-buttons :deep(.neon-btn[aria-busy="true"] .top-badges) {
  opacity: 0.25;
}

.start-status {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.start-error {
  margin: 0;
  color: var(--neon-error);
  font-size: 14px;
}

.card-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

.info-card {
  background: radial-gradient(
    circle at 50% 50%,
    rgba(168, 85, 247, 0.12),
    transparent 50%
  ),
  linear-gradient(
    135deg,
    rgba(32, 16, 46, 0.95),
    rgba(18, 9, 28, 0.98)
  );
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 
    inset 0 1px 1px rgba(255, 255, 255, 0.15),
    0 8px 32px rgba(0, 0, 0, 0.4);
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 24px;
  color: #cccccc;
}

.seo-section {
  h2 {
    color: var(--white);
    font-size: 18px;
    margin-bottom: 16px;
  }

  p {
    line-height: 1.6;
    font-size: 14px;
    margin: 0;
  }

  p + p {
    margin-top: 16px;
  }
}
</style>
