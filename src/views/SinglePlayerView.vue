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
          <div class="settings-summary">
            <div class="settings-lead">
              <button
                type="button"
                class="settings-gear-btn"
                aria-label="Open game setup"
                aria-haspopup="dialog"
                :aria-expanded="isSetupModalOpen"
                data-sfx="click"
                @click="openSetupModal"
              >
                <Icon icon="pixel:cog" />
              </button>
              <span class="settings-label">Game setup</span>
            </div>

            <div class="settings-values" role="list">
              <button
                type="button"
                class="settings-meta-btn"
                role="listitem"
                @click="openSetupModal"
              >
                <span class="meta-item"><span class="meta-key">Mix</span> <strong>{{ activePresetLabel }}</strong></span>
                <span class="meta-sep" aria-hidden="true">·</span>
                <span class="meta-item"><span class="meta-key">Rounds</span> <strong>{{ configStore.maxRounds }}</strong></span>
                <span class="meta-sep" aria-hidden="true">·</span>
                <span class="meta-item"><span class="meta-key">Time</span> <strong>{{ configStore.revealTime }} s</strong></span>
                <span class="meta-sep" aria-hidden="true">·</span>
                <span class="meta-item">
                  <span class="meta-key">User art </span>
                  <strong>{{ configStore.includeUgc ? "On" : "Off" }}</strong>
                  <LoadingAnimation
                    v-if="configStore.ugcLoading && configStore.includeUgc"
                    size="small"
                    aria-label="Loading user art"
                  />
                </span>
              </button>
            </div>
          </div>
        </section>

        <GameSetupModal
          :open="isSetupModalOpen"
          :preset-options="presetOptions"
          :round-options="roundOptions"
          :time-options="timeOptions"
          :user-art-options="userArtOptions"
          @close="isSetupModalOpen = false"
        />

        <div class="content-wrapper">
          <div class="mode-section">
            <div class="mode-buttons">
            <SelectionTile
                size="lg"
                icon-name="pixelarticons:grid-2x2-2"
                :btn-function="startCellSplit"
                :loading="isStarting && startingMode === 'cell-split'"
                :disabled="isStarting"
                :aria-busy="isStarting && startingMode === 'cell-split'"
                btn-text="CELL SPLIT"
                sub-title="Blocks split until the picture appears"
                btn-color="var(--neon-yellow)"
                :max-players="1"
                :feature-badges="['Blocky to sharp']"
              />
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
            <p class="eyebrow">Free Singleplayer Pixel Art Guessing Game</p>
            <h2>Guess the picture. Play at your own pace</h2>
            <div class="seo-columns">
              <p>
                Play <strong>PixReveal</strong>, a free pixel art guessing game, on
                your own in a desktop or mobile browser. Identify the hidden picture
                and choose from four possible answers before time runs out. No
                account, app or download is needed. The sooner you recognize the
                picture, the more stars you can earn. Earned stars are added to your country's total in the
                <RouterLink to="/country-rankings" class="rankings-link">global rankings</RouterLink>.
              </p>
              <p>
                Watch pixels appear in <strong>Classic Reveal</strong>, recognize
                falling blocks in <strong>Gravity</strong>, or search the dark canvas
                with a movable lens in <strong>Inspect</strong>. In
                <strong>Cell Split</strong>, name the picture while big color blocks
                divide into finer detail. Choose a drawing mix with everyday objects,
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
import GameSetupModal from "@/components/modals/GameSetupModal.vue"
import HeaderApp from "@/components/page-layout/HeaderApp.vue"
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue"
import { RouterLink } from "vue-router"
import { useSingleplayerStart } from "@/composables/useSingleplayerStart"
import { Icon } from "@iconify/vue"

const configStore = useConfigStore()
const soundStore = useSoundStore()
const { startSingleplayer, isStarting } = useSingleplayerStart()
const startingMode = ref("")
const startError = ref("")
const isSetupModalOpen = ref(false)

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

const activePresetLabel = computed(
  () =>
    presetOptions.value.find((opt) => opt.value === configStore.activePreset)
      ?.label ?? configStore.activePreset
)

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

const openSetupModal = () => {
  soundStore.playSound("click")
  isSetupModalOpen.value = true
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
const startCellSplit = () => startMode("cell-split")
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
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(20px, 2vw, 24px);
  font-weight: 900;
  line-height: 1.1;
  text-align: left;
  text-shadow: none;
  text-transform: none;
  margin-bottom: 16px;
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0 24px;
  margin-bottom: 24px;
  box-sizing: border-box;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
}

.settings-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 14px;
  min-width: 0;
}

.settings-lead {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.settings-label {
  color: var(--white);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}

.settings-values {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.settings-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  font: inherit;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
}

.settings-chip:hover,
.settings-chip:focus-visible {
  outline: none;
  border-color: rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.1);
}

.chip-key {
  color: rgba(255, 255, 255, 0.52);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.chip-value {
  color: var(--white);
  font-weight: 700;
}

.settings-gear-btn {
  display: grid;
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.72);
  font-size: 17px;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
}

.settings-gear-btn:hover,
.settings-gear-btn:focus-visible {
  outline: none;
  color: var(--white);
  border-color: rgba(255, 255, 255, 0.32);
  background: rgba(255, 255, 255, 0.05);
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
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  padding: 24px 0;
  color: #cccccc;
}

.seo-section {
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

  .eyebrow {
    margin: 0 0 6px;
    color: var(--primary);
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.08em;
  }
}

.rankings-link {
  color: var(--primary);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.rankings-link:hover,
.rankings-link:focus-visible {
  color: #fff;
}

.settings-meta-btn {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 4px 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(255, 255, 255, 0.78);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.settings-meta-btn:hover,
.settings-meta-btn:focus-visible {
  outline: none;
  color: var(--white);
  background: rgba(255, 255, 255, 0.05);
}

.meta-key {
  color: rgba(255, 255, 255, 0.48);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.meta-sep {
  color: rgba(255, 255, 255, 0.28);
}
</style>