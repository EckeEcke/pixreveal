<template>
  <div class="singleplayer-content-wrapper">
    <GameManual
      v-show="configStore.showManual"
      @close="configStore.closeManual"
    />
    <HeaderApp :show-back-btn="false" sub-title="SINGLEPLAYER MODES" />
    <main v-show="!configStore.showManual" class="singleplayer-container">
      <section class="setup-card">
        <section class="settings-bar" aria-label="Game setup">
          <div class="settings-heading">
            <span class="settings-icon" aria-hidden="true">
              <Icon icon="pixel:cog" />
            </span>
            <span class="settings-copy">
              <span class="settings-title">Game setup</span>
              <span class="settings-subtitle">Customize your next game</span>
            </span>
          </div>

          <div class="settings-controls">
            <div class="setting-field">
              <span class="setting-label">Mix</span>
              <SettingsSelect
                :model-value="configStore.activePreset"
                :options="presetOptions"
                aria-label="Drawing mix"
                @update:model-value="setPreset"
              />
            </div>

            <div class="setting-field">
              <span class="setting-label">Rounds</span>
              <SettingsSelect
                :model-value="configStore.maxRounds"
                :options="roundOptions"
                aria-label="Rounds"
                @update:model-value="setRounds"
              />
            </div>

            <div class="setting-field">
              <span class="setting-label">Time</span>
              <SettingsSelect
                :model-value="configStore.revealTime"
                :options="timeOptions"
                aria-label="Round time"
                @update:model-value="setRevealTime"
              />
            </div>

            <div class="setting-field">
              <span class="setting-label">User art</span>
              <div class="user-art-control">
                <SettingsSelect
                  :model-value="configStore.includeUgc"
                  :options="userArtOptions"
                  :disabled="configStore.ugcLoading && configStore.includeUgc"
                  aria-label="Include user art"
                  @update:model-value="setUserArt"
                />
                <LoadingAnimation
                  v-if="configStore.ugcLoading && configStore.includeUgc"
                  size="small"
                  aria-label="Loading user art"
                />
              </div>
            </div>
          </div>
        </section>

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
                :feature-badges="['Bottom to Top', 'Tetris style']"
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
                :feature-badges="['Local Highscore']"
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
          <article class="info-card seo-section">
            <h2>Free Singleplayer Pixel Art Guessing Game</h2>
            <p class="seo-subheadline">Guess the picture. Play at your own pace.</p>
            <div class="seo-columns">
              <p>
                Play <strong>PixReveal</strong>, a free pixel art guessing game, on
                your own in a desktop or mobile browser. Identify the hidden picture
                and choose from four possible answers before time runs out. No
                account, app or download is needed. The sooner you recognize the
                picture, the more points you can earn.
              </p>
              <p>
                Watch pixels appear in <strong>Classic Reveal</strong>, recognize
                falling blocks in <strong>Gravity</strong>, or search the dark canvas
                with a movable lens in <strong>Inspect</strong>. In
                <strong>Survival</strong>, correct answers add time as you try to beat
                your personal best. Choose a drawing mix with everyday objects,
                animals and food, or test your knowledge of movies, anime and gaming.
              </p>
            </div>
          </article>
        </div>
      </section>
    </main>
    <FooterApp />
  </div>
</template>

<script setup>
import { computed, ref } from "vue"
import { useConfigStore, PRESETS } from "@/stores/config"
import { useSoundStore } from "@/stores/sound"
import drawings from "@/data/drawings.json"
import FooterApp from "@/components/page-layout/FooterApp.vue"
import SelectionTile from "@/components/page-ui/SelectionTile.vue"
import GameManual from "@/components/modals/GameManual.vue"
import HeaderApp from "@/components/page-layout/HeaderApp.vue"
import SettingsSelect from "@/components/page-ui/SettingsSelect.vue"
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue"
import { useSurvivalStore } from "@/stores/survival"
import { useSingleplayerStart } from "@/composables/useSingleplayerStart"
import { Icon } from "@iconify/vue"

const configStore = useConfigStore()
const soundStore = useSoundStore()
const survivalStore = useSurvivalStore()
const { startSingleplayer, isStarting } = useSingleplayerStart()
const startingMode = ref("")
const startError = ref("")

const isPresetDisabled = (presetKey) => {
  const categories = PRESETS[presetKey.toUpperCase()]

  if (!categories) return false

  const pool = configStore.includeUgc
    ? drawings.concat(configStore.ugcDrawings)
    : drawings

  const availableCount = pool.filter((drawing) =>
    categories.includes(drawing.category)
  ).length

  return availableCount < configStore.maxRounds * 4
}

const presetOptions = computed(() => [
  { label: "General", value: "general", disabled: isPresetDisabled("general") },
  { label: "Mixed", value: "all", disabled: isPresetDisabled("all") },
  { label: "Nerdy", value: "nerdy", disabled: isPresetDisabled("nerdy") },
])

const roundOptions = computed(() =>
  [5, 10, 15, 20].map((amount) => ({
    value: amount,
    label: String(amount),
    disabled: configStore.filteredDrawings.length < amount * 4,
  }))
)

const timeOptions = [5, 10, 15, 20].map((d) => ({ value: d, label: `${d} s` }))

const userArtOptions = [
  { value: false, label: "Off" },
  { value: true, label: "On" },
]

const setPreset = (presetKey) => {
  soundStore.playSound("click")
  configStore.setPreset(presetKey)
}

const setRounds = (amount) => {
  soundStore.playSound("click")
  configStore.maxRounds = amount
}

const setRevealTime = (duration) => {
  soundStore.playSound("click")
  configStore.revealTime = duration
}

const setUserArt = (value) => {
  soundStore.playSound("click")
  void configStore.setIncludeUgc(Boolean(value))
}

const startMode = async (mode) => {
  if (isStarting.value) return
  startingMode.value = mode
  startError.value = ""
  try {
    if (await startSingleplayer(mode)) return
  } catch {
  } finally {
    startingMode.value = ""
  }
  startError.value = "The game couldn't load. Please try again."
}

const startClassic = () => startMode("classic")
const startGravity = () => startMode("gravity")
const startInspect = () => startMode("inspect")
const startSurvival = () => startMode("survival")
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

.settings-bar {
  position: relative;
  z-index: 10;
  display: grid;
  gap: 14px;
  margin-top: 16px;
  padding: 14px 16px;
  box-sizing: border-box;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  background: radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.12), transparent 50%), linear-gradient(135deg, #20102ef2, #12091cfa);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
}

.settings-heading {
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
  color: var(--white);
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

.settings-controls {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  min-width: 0;
}

.setting-field {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.setting-label {
  color: rgba(255, 255, 255, 0.5);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}

.user-art-control {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.user-art-control > :first-child {
  flex: 1 1 auto;
  min-width: 0;
}

.user-art-control > :not(:first-child) {
  flex: 0 0 auto;
}

.user-art-control :deep(.loading-animation),
.user-art-control :deep(svg) {
  width: auto;
  max-width: none;
}

@media (min-width: 900px) {
  .settings-bar {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 32px;
    padding: 16px;
  }

  .settings-controls {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
  }
}

@media (max-width: 380px) {
  .settings-bar {
    gap: 12px;
    padding: 12px;
  }

  .settings-heading {
    gap: 8px;
  }

  .settings-subtitle {
    font-size: 10px;
  }
}

.content-wrapper {
  margin: 0;
  margin-bottom: 32px;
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
    margin-bottom: 6px;
  }

  .seo-subheadline {
    margin: 0 0 18px;
    color: var(--primary);
    font-size: 15px;
    font-weight: 700;
  }

  .seo-columns {
    display: grid;
    gap: 14px;

    @media (min-width: 700px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 28px;
    }
  }

  .seo-columns p {
    line-height: 1.6;
    font-size: 14px;
    margin: 0;
  }
}
</style>