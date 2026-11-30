<template>
  <div class="game-settings-panel">
    <div class="settings-inner">
      <!-- GAME MODE -->
      <section v-if="props.onlineGameMode" class="setting-group">
        <div class="setting-heading">
          <span class="selection-label">GAME MODE</span>
        </div>
        <div class="segment segment-3">
          <label
            v-for="option in onlineGameModes"
            :key="option.value"
            class="segment-item"
            :class="{ 'is-selected': props.onlineGameMode === option.value }"
          >
            <input
              type="radio"
              name="onlineGameMode"
              :value="option.value"
              :checked="props.onlineGameMode === option.value"
              @change="setOnlineGameMode(option.value)"
            />
            <span class="segment-label">{{ option.label }}</span>
          </label>
        </div>
      </section>

      <!-- DRAWING MIX -->
      <section class="setting-group">
        <div class="setting-heading">
          <span class="selection-label">DRAWING MIX</span>
          <span class="setting-hint hint-optional">CHOOSE YOUR VIBE</span>
        </div>
        <div class="segment segment-3">
          <label
            v-for="preset in presets"
            :key="preset.value"
            class="segment-item"
            :class="{
              'is-selected': configStore.activePreset === preset.value,
              'is-disabled': isPresetDisabled(preset.value)
            }"
          >
            <input
              type="radio"
              name="preset"
              :value="preset.value"
              :checked="configStore.activePreset === preset.value"
              :disabled="isPresetDisabled(preset.value)"
              @change="setPreset(preset.value)"
            />
            <span class="segment-label">{{ preset.label }}</span>
          </label>
        </div>
      </section>

      <!-- ROUNDS + ROUND TIME in einer Zeile -->
      <div class="pair">
        <section class="setting-group">
          <div class="setting-heading">
            <span class="selection-label">ROUNDS</span>
          </div>
          <SettingsSelect
            :model-value="configStore.maxRounds"
            :options="roundOptions"
            aria-label="Rounds"
            @update:model-value="setRounds"
          />
        </section>

        <section class="setting-group">
          <div class="setting-heading">
            <span class="selection-label">ROUND TIME</span>
          </div>
          <SettingsSelect
            :model-value="configStore.revealTime"
            :options="timeOptions"
            aria-label="Round time"
            @update:model-value="setRevealTime"
          />
        </section>
      </div>

      <!-- USER ART -->
      <div class="user-art-row">
        <label
          class="check"
          :class="{ 'is-disabled': configStore.ugcLoading && configStore.includeUgc }"
        >
          <input
            type="checkbox"
            :checked="configStore.includeUgc"
            :disabled="configStore.ugcLoading && configStore.includeUgc"
            @change="setUserArt($event.target.checked)"
          />
          <span class="check-box" aria-hidden="true"></span>
          <span class="check-text">INCLUDE USER ART</span>
        </label>
        <LoadingAnimation
          v-if="configStore.ugcLoading && configStore.includeUgc"
          size="small"
          aria-label="Loading user art"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue"
import { useConfigStore, PRESETS } from "@/stores/config"
import { useSoundStore } from "@/stores/sound"
import drawings from "@/data/drawings.json"
import LoadingAnimation from "@/components/page-layout/LoadingAnimation.vue"
import SettingsSelect from "./SettingsSelect.vue"

const props = defineProps({
  onlineGameMode: { type: String, default: null },
})
const emit = defineEmits(["online-game-mode-change"])
const configStore = useConfigStore()
const soundStore = useSoundStore()

const onlineGameModes = [
  { value: "classic", label: "CLASSIC" },
  { value: "gravity", label: "GRAVITY" },
  { value: "inspect", label: "INSPECT" },
]

const presets = [
  { label: "GENERAL", value: "general" },
  { label: "MIXED", value: "all" },
  { label: "NERDY", value: "nerdy" }
]

const roundOptions = computed(() =>
  [5, 10, 15, 20].map((amount) => ({
    value: amount,
    label: String(amount),
    disabled: configStore.filteredDrawings.length < amount * 4,
  }))
)

const timeOptions = [5, 10, 15, 20].map((d) => ({ value: d, label: `${d} SEC` }))

const setOnlineGameMode = (mode) => {
  soundStore.playSound("click")
  emit("online-game-mode-change", mode)
}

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

const setPreset = (presetKey) => {
  soundStore.playSound("click")
  configStore.setPreset(presetKey)
}

const setUserArt = (value) => {
  soundStore.playSound("click")
  void configStore.setIncludeUgc(value)
}

const setRounds = (amount) => {
  soundStore.playSound("click")
  configStore.maxRounds = amount
}

const setRevealTime = (duration) => {
  soundStore.playSound("click")
  configStore.revealTime = duration
}
</script>

<style scoped>
/* Ein einziges Kind: egal was der Parent auf .game-settings-panel
   (Grid, Spalten, Gap) macht, der Inhalt läuft über die volle Breite. */
.settings-inner {
  grid-column: 1 / -1;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.setting-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  min-height: 20px;
}

.selection-label {
  color: var(--primary);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}

.setting-hint {
  color: rgba(255, 255, 255, 0.35);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

/* --------------------------------
   LEISTE (Game Mode, Drawing Mix)
-------------------------------- */

.segment {
  display: grid;
  border: 2px solid rgba(255, 255, 255, 0.18);
  background: rgba(0, 0, 0, 0.25);
}

.segment-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.segment-item {
  position: relative;
  min-width: 0;
  cursor: pointer;
}

.segment-item + .segment-item {
  border-left: 2px solid rgba(255, 255, 255, 0.1);
}

.segment-item input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.segment-label {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

@media (hover: hover) {
  .segment-item:not(.is-disabled):not(.is-selected):hover .segment-label {
    background: rgba(255, 255, 255, 0.06);
    color: #fff;
  }
}

.segment-item.is-selected .segment-label {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

.segment-item.is-disabled {
  cursor: not-allowed;
}

.segment-item.is-disabled .segment-label {
  opacity: 0.25;
  text-decoration: line-through;
}

.segment-item input:focus-visible + .segment-label {
  outline: 2px solid var(--primary);
  outline-offset: -4px;
}

/* --------------------------------
   ROUNDS + ROUND TIME
-------------------------------- */

.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

/* --------------------------------
   USER ART / CHECKBOX
-------------------------------- */

.user-art-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 28px;
}

.check {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.check input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.check-box {
  position: relative;
  flex: none;
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  background: rgba(0, 0, 0, 0.25);
}

.check-box::after {
  content: "";
  position: absolute;
  inset: 3px;
  background: #fff;
  transform: scale(0);
}

.check input:checked + .check-box {
  border-color: #fff;
}

.check input:checked + .check-box::after {
  transform: scale(1);
}

.check input:focus-visible + .check-box {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.check-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

@media (hover: hover) {
  .check:not(.is-disabled):hover .check-box {
    border-color: #fff;
  }
  .check:not(.is-disabled):hover .check-text {
    color: #fff;
  }
}

.check.is-disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

@media (max-width: 480px) {
  .settings-inner {
    gap: 16px;
  }

  .hint-optional {
    display: none;
  }
}
</style>